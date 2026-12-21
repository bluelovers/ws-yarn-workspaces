import { existsSync } from 'node:fs';
import { findRootLazy } from '@yarn-tool/find-root';
import { globStream, Entry } from 'fast-glob';
import { wsPkgListable } from 'ws-pkg-list/lib/listable';
import { ITSRecordWithNullFrom } from 'ts-type';
import { IListableRow } from 'ws-pkg-list/lib/types';

/**
 * 以 objectMode 串流取得 glob 命中 (Entry) 的迭代器 (Iterator)，
 * 呼叫端可以 next() 逐筆推進並在達取樣上限時中止迭代。
 */
function globAsyncIterator(...argv: Parameters<typeof globStream>): AsyncIterator<Entry>
{
	const stream = globStream(argv[0], {
		...argv[1],
		objectMode: true,
		unique: true,
	}) as any;

	return stream[Symbol.asyncIterator]();
}

export async function arrayfromAsync<T>(asyncIterable: AsyncIterable<T>): Promise<T[]>
{
	const result: T[] = [];
	for await (const element of asyncIterable) {
		result.push(element);
	}
	return result;
}

/**
 * 測試檔名 pattern 慣例的有限集合 (Enum)，同時是 glob 比對式與分類判定的單一來源 (SSoT)；宣告順序即為結果陣列的排列序。
 */
export enum EnumTestFilePattern
{
	/** a.test.ts */
	test = 'test',
	/** a.spec.ts */
	spec = 'spec',
	/** a.node-test.ts */
	nodeTest = 'node-test',
	/** a.node-spec.ts */
	nodeSpec = 'node-spec',
	/** a.test-d.ts */
	testD = 'test-d',
}

/**
 * 單一 pkg 單次取樣的檔案數量上限（測試檔與原始碼共用）；
 * 樣本過大只會增加 I/O 與雜訊，20 筆已足夠判定命名慣例。
 */
export const WS_PKG_FILE_SEARCH_LIMIT = 20;

/**
 * 取樣搜尋條件預期的副檔名 (Extension) 集合 (Enum)；
 * 宣告序即為候選副檔名的裁決序（.ts 最優先），
 * 宣告檔 (Declaration) 形式列於末尾、歸入其餘段取樣而不參與裁決。
 */
export enum EnumFileExt
{
	ts = '.ts',
	mts = '.mts',
	cts = '.cts',
	tsx = '.tsx',
	js = '.js',
	mjs = '.mjs',
	cjs = '.cjs',
	/**
	 * 宣告檔形式；同 basename 存在語言副檔名原始檔時即為編譯產物
	 */
	dTs = '.d.ts',
}

/**
 * 副檔名 (Extension) 優先序：出現次數相同時的裁決序，未知副檔名排最後；
 * 取自 EnumFileExt 宣告序，宣告檔形式不列入候選。
 */
const WS_PKG_FILE_EXT_PRIORITY: readonly string[] = Object.values(EnumFileExt)
	.filter(ext => ext !== EnumFileExt.dTs);

/**
 * 其餘段列舉的副檔名：EnumFileExt 扣除純 .ts，宣告檔 .d.ts 隨之納入其餘段。
 */
const WS_PKG_FILE_EXT_OTHER: readonly string[] = Object.values(EnumFileExt)
	.filter(ext => ext !== EnumFileExt.ts);

/**
 * 第一階段 .ts 優先取樣的筆數上限；先取得足夠的 .ts 樣本再交棒其餘段。
 */
const WS_PKG_FILE_TS_FIRST_LIMIT = 5;

/**
 * 兩類取樣皆排除 node_modules，避免相依套件的檔案污染該 pkg 的判定。
 */
const WS_PKG_FILE_IGNORE_NODE_MODULES = ['**/node_modules/**'];

/**
 * 原始碼取樣排除的路徑：測試目錄、設定檔與建置產物，使取樣只反映套件自有原始碼。
 * 宣告檔不在 glob 階段排除，交由 isCompiledArtifact 判定。
 */
const WS_PKG_SOURCE_FILE_IGNORE = [
	'**/__root*',
	'**/__root*/**',
	'**/test/**',
	'**/__test__/**',
	'**/tests/**',
	'**/__tests__/**',
	'**/*.config.*',
	'**/*rc.*',
	'**/dist/**',
	'**/out/**',
	'**/output/**',
	'**/coverage/**',
];

/**
 * 副檔名 (Extension)：搜尋條件預期者收斂為 EnumFileExt 以保留自動完成提示，
 * 未知副檔名則維持任意 string。
 */
type IFileExt = EnumFileExt | (string & {});

/**
 * 檔名解析結果的共同組成。
 */
interface IFileNameParts
{
	/**
	 * 副檔名（含前導點，如 .ts；宣告檔為 .d.ts）
	 */
	ext: IFileExt;
}

/**
 * 單筆取樣：glob 命中 (Entry) 與其解析結果。
 */
interface IFileSample<T>
{
	entry: Entry;
	value: T;
}

/**
 * 自取樣串流拉取單筆的結果。
 */
interface IPullSampleResult<T>
{
	/**
	 * 有效樣本；串流已耗盡，或 stop() 命中而無樣本時為 null
	 */
	sample: IFileSample<T> | null;
	/**
	 * 串流是否已耗盡
	 */
	done: boolean;
}

/**
 * 單一測試檔拆解出的命名組成。
 */
interface ITestFileNaming extends IFileNameParts
{
	/**
	 * 檔名中綴 (Infix) 對應的 pattern 慣例
	 */
	pattern: EnumTestFilePattern;
}

export interface IWsPkgSourceFileDetectResult extends ITSRecordWithNullFrom<IFileNameParts>
{
	/**
	 * 是否存在原始檔
	 */
	exists: boolean;
	/**
	 * 命中的原始檔相對路徑（相對於該次取樣根目錄，最多 WS_PKG_FILE_SEARCH_LIMIT 筆）
	 */
	files: string[];
}

export interface IWsPkgTestFileDetectResult extends IWsPkgSourceFileDetectResult
{
	/**
	 * 取樣中偵測到的檔名 pattern 慣例（依 EnumTestFilePattern 宣告序去重排列），無測試檔時為空陣列
	 */
	patterns: EnumTestFilePattern[];
}

export interface IWsPkgTestFileDetectPkgResult
{
	/**
	 * 該次取樣所屬的套件根目錄 (Package Root)
	 */
	pkgRoot: string;
	/**
	 * 該 pkg 的 package.json name，由套件清單 (Package List) 提供；
	 * 未判定到子套件而走單一目錄取樣時為 null
	 */
	name: string | null;
	/**
	 * 該 pkg 的 package.json 路徑 (Manifest Location)，由套件清單 (Package List) 提供；
	 * 未判定到子套件而走單一目錄取樣時為 null
	 */
	manifestLocation: string | null;
	/**
	 * 測試檔偵測結果
	 */
	test: IWsPkgTestFileDetectResult;
	/**
	 * 原始碼偵測結果
	 */
	source: IWsPkgSourceFileDetectResult;
}

/**
 * 取樣用 glob 式組 (Glob Pattern Set)：純 .ts 段與其餘段分開宣告，
 * 使取樣得以先掃純 .ts、之後才掃其餘；宣告檔 (.d.ts) 屬其餘段。
 */
export interface IFileGlobPatterns
{
	/**
	 * 僅命中純 .ts 的式；取樣優先段與接力段使用，
	 * 命中的宣告檔由呼叫端跳過
	 */
	ts: string;
	/**
	 * 其餘段式：涵蓋完整式扣除純 .ts 後的所有命中，宣告檔 .d.ts 在內
	 */
	other: string[];
}

/**
 * 組出以大括號展開副檔名的 glob 式（如 `{ts,js}` 展開），比對值與後綴由呼叫端給定。
 */
function buildBraceGlobPattern(values: readonly string[], suffix: string): string
{
	return `**/*.{${values.join(',')}}${suffix}`;
}

/**
 * 組出同時涵蓋所有 pattern 慣例的單一 glob 式，比對值一律取自 EnumTestFilePattern。
 */
export function buildTestFileGlobPattern(): string
{
	return buildBraceGlobPattern(Object.values(EnumTestFilePattern), '.*');
}

/**
 * 組出涵蓋所有候選副檔名的原始碼 glob 式，候選集合取自 WS_PKG_FILE_EXT_PRIORITY（單一來源）。
 */
export function buildSourceFileGlobPattern(): string
{
	return buildBraceGlobPattern(WS_PKG_FILE_EXT_PRIORITY.map(ext => ext.slice(1)), '');
}

/**
 * 組出測試檔的取樣式組：純 .ts 段以 pattern 慣例搭配 .ts 後綴，
 * 其餘段沿用完整式並負向排除純 .ts；宣告檔 (.d.ts) 不匹配該負向式，
 * 因此保留於其餘段。
 */
function buildTestFileGlobPatterns(): IFileGlobPatterns
{
	const ts = buildBraceGlobPattern(
		Object.values(EnumTestFilePattern),
		`.${EnumFileExt.ts.slice(1)}`,
	);

	return {
		ts,
		other: [buildTestFileGlobPattern(), `!${ts}`],
	};
}

/**
 * 組出原始碼的取樣式組：其餘段直接列舉除純 .ts 外的已知副檔名（含宣告檔 .d.ts）；
 * 不以負向式切分是因為純 .ts 的式連宣告檔一併命中，
 * 負向排除會把宣告檔一併推出其餘段。
 */
function buildSourceFileGlobPatterns(): IFileGlobPatterns
{
	return {
		ts: `**/*${EnumFileExt.ts}`,
		other: [buildBraceGlobPattern(WS_PKG_FILE_EXT_OTHER.map(ext => ext.slice(1)), '')],
	};
}

/**
 * 拆解檔名片段並取副檔名（含前導點），無延伸段時 ext 為 null；
 * 宣告檔的 .d 與語言副檔名合併為單一副檔名（如 index.d.ts → .d.ts）。
 */
export function splitFileName(name: string): { segments: string[]; ext: IFileExt | null }
{
	const segments = name.split('.');

	if (segments.length > 2 && segments[segments.length - 2] === 'd')
	{
		return {
			segments,
			ext: `.${segments[segments.length - 2]}.${segments[segments.length - 1]}`,
		};
	}

	return {
		segments,
		ext: segments.length > 1 ? `.${segments[segments.length - 1]}` : null,
	};
}

/**
 * 拆解測試檔名為 pattern 慣例與副檔名；
 * 檔名須具備 名稱.中綴.副檔名 三段且中綴屬已知慣例，否則回傳 null。
 */
export function parseTestFileName(entry: Entry): ITestFileNaming | null
{
	const { segments, ext } = splitFileName(entry.name);

	if (segments.length < 3 || !ext)
	{
		return null;
	}

	const pattern = segments[segments.length - 2] as EnumTestFilePattern;

	if (!Object.values(EnumTestFilePattern).includes(pattern))
	{
		return null;
	}

	return {
		pattern,
		ext,
	};
}

/**
 * 解析原始檔名為副檔名組成，無延伸段時回傳 null。
 */
function parseSourceFileName(entry: Entry): IFileNameParts | null
{
	const { ext } = splitFileName(entry.name);

	return ext ? { ext } : null;
}

/**
 * 判定命中是否為宣告檔 (.d.ts)；宣告檔由其餘段串流取樣，
 * 純 .ts 段串流一律略過。
 */
function isDeclarationEntry(entry: Entry): boolean
{
	return splitFileName(entry.name).ext === EnumFileExt.dTs;
}

/**
 * 判斷是否為編譯產物 (Build Artifact)：
 * 宣告檔 (Declaration)（ext 形如 .d.ts）僅在同目錄存在同語言副檔名原始檔（index.ts）時排除；
 * 其餘檔案在同 basename 存在優先序更高的原始檔副檔名時排除
 * （如 options.spec.ts 存在時的 options.spec.js）。
 * 最高優先序（.ts）與未知副檔名永遠視為原始檔，不發起檔案系統檢查。
 */
export function isCompiledArtifact(root: string, entry: Entry, ext: IFileExt): boolean
{
	const base = entry.path.slice(0, entry.path.length - ext.length);

	/**
	 * 宣告檔的原始檔為同 basename 的語言副檔名檔案（.d.ts → .ts）
	 */
	if (ext.startsWith('.d.'))
	{
		return existsSync(`${root}/${base}${ext.slice(2)}`);
	}

	const rank = WS_PKG_FILE_EXT_PRIORITY.indexOf(ext);

	if (rank <= 0)
	{
		return false;
	}

	return WS_PKG_FILE_EXT_PRIORITY.slice(0, rank).some(candidate =>
		existsSync(`${root}/${base}${candidate}`),
	);
}

/**
 * 收集取樣中出現過的 pattern 慣例並依 EnumTestFilePattern 宣告序去重排列；
 * 多種慣例並存時全部回傳，交由呼叫端自行裁決。
 */
export function resolveTestFilePatterns(parsed: readonly ITestFileNaming[]): EnumTestFilePattern[]
{
	const detected = new Set(parsed.map(({ pattern }) => pattern));

	return Object.values(EnumTestFilePattern).filter(pattern => detected.has(pattern));
}

/**
 * 取樣中若存在 .ts 一律優先採用；其餘候選依出現次數最多者判定，
 * 次數相同才依 WS_PKG_FILE_EXT_PRIORITY 序裁決，未知副檔名排最後。
 */
export function resolveFileExt(exts: readonly IFileExt[]): IFileExt | null
{
	const counts = new Map<string, number>();

	for (const ext of exts)
	{
		counts.set(ext, (counts.get(ext) ?? 0) + 1);
	}

	/**
	 * EnumFileExt.ts 為專案預設來源副檔名，短路回傳以跳過次數比較
	 */
	if (counts.has(EnumFileExt.ts))
	{
		return EnumFileExt.ts;
	}

	let resolved: IFileExt | null = null;
	let resolvedCount = 0;
	let resolvedRank = Number.POSITIVE_INFINITY;

	for (const [ext, count] of counts)
	{
		const rank = WS_PKG_FILE_EXT_PRIORITY.indexOf(ext);
		const normalizedRank = rank === -1 ? WS_PKG_FILE_EXT_PRIORITY.length : rank;

		if (count > resolvedCount || (count === resolvedCount && normalizedRank < resolvedRank))
		{
			resolved = ext;
			resolvedCount = count;
			resolvedRank = normalizedRank;
		}
	}

	return resolved;
}

/**
 * 串流取樣：依純 .ts 段與其餘段的式逐筆解析並收集前 limit 筆有效命中，取滿即中止串流，避免掃描整個目錄樹。
 *
 * 取樣依序推進三個階段：genTs 先取 WS_PKG_FILE_TS_FIRST_LIMIT 筆 .ts 樣本；
 * genOther 與 genTs 輪流各取一筆直到 stop()；最後由 genTs 接力至延伸上限。
 */
export async function* collectFileSamplesGenerator<T extends IFileNameParts>(root: string,
	patterns: IFileGlobPatterns,
	ignore: readonly string[],
	limit: number,
	parse: (entry: Entry) => T | null,
)
{
	/**
	 * 取樣的兩道預算：samples 以有效樣本數計，取滿 limit 即停；
	 * processed 以已推進的命中數計（含解析失敗），樣本稀少時仍能收尾
	 */
	const samples: IFileSample<T>[] = [];
	let processed = 0;

	/**
	 * processed 的延伸上限；第三階段放寬至此，使 .ts 樣本不足時仍有掃描餘裕
	 */
	const maxProcessed = limit + 20;
	/**
	 * 同一路徑僅處理一次：patterns 由呼叫端給定，兩段式若有重疊命中，
	 * 不重複計入預算也不重複回傳樣本
	 */
	const seen = new Set<string>();

	/**
	 * 處理單筆命中：解析成功即收進 samples 並回傳樣本供 yield；
	 * 解析失敗仍計入 processed，作為預算消耗但不產生樣本
	 */
	const fn = (entry: Entry) => {
		if (seen.has(entry.path))
		{
			return;
		}

		seen.add(entry.path);

		const value = parse(entry);
		processed++;

		if (value)
		{
			const sample: IFileSample<T> = { entry, value };
			samples.push(sample);
			return sample
		}
	};

	/**
	 * 中止判定：樣本達 limit 即滿額；尚未滿額時改以 processed 達上限收尾；
	 * extend 只放寬 processed 的上限，樣本滿額條件不受影響
	 */
	const stop = (extend?: boolean) => {
		return samples.length >= limit || processed >= (extend ? maxProcessed : limit);
	};

	/**
	 * 以手動 next() 推進串流並回傳下一筆有效樣本；
	 * 不以 for-await 迭代是因為 break 會關閉串流，使 genTs 無法於後續階段接力。
	 *
	 * 迴圈逐筆跳過解析失敗的命中，直到串流耗盡、取得樣本或 stop() 命中才回傳；
	 * skip 判定為真的命中直接略過，不進入 fn 處理
	 */
	const pull = async (gen: AsyncIterator<Entry>,
		skip?: (entry: Entry) => boolean,
	): Promise<IPullSampleResult<T>> =>
	{
		for (;;)
		{
			const { value, done } = await gen.next();

			if (done)
			{
				return { sample: null, done: true };
			}

			/**
			 * 被略過的命中不入 seen、不計 processed，
			 * 仍可由另一段串流取到
			 */
			if (skip?.(value))
			{
				continue;
			}

			const sample = fn(value);

			if (sample)
			{
				return { sample, done: false };
			}

			if (stop())
			{
				return { sample: null, done: false };
			}
		}
	};

	/**
	 * .ts 段串流的推進：宣告檔 (.d.ts) 交由其餘段取樣，
	 * 於此略過且不入 seen、不計 processed
	 */
	const pullTs = (gen: AsyncIterator<Entry>) => pull(gen, isDeclarationEntry);

	/**
	 * .ts 段迭代器：三個階段共用同一實例與掃描進度，
	 * 第一、二階段中斷後才能於第三階段原地接力；
	 * 推進時略過宣告檔 (.d.ts)，交由 genOther 取樣
	 */
	const genTs = globAsyncIterator(patterns.ts, {
		cwd: root,
		ignore: ignore as string[],
	});

	let tsDone = false;

	/**
	 * 第一階段：genTs 優先取滿 WS_PKG_FILE_TS_FIRST_LIMIT 筆 .ts 樣本；
	 * 宣告檔 (.d.ts) 與解析失敗的命中皆不計入 taken，
	 * 串流提前耗盡則以 tsDone 收束
	 */
	for (let taken = 0; taken < WS_PKG_FILE_TS_FIRST_LIMIT && !tsDone;)
	{
		const { sample, done } = await pullTs(genTs);

		tsDone = done;

		if (sample)
		{
			yield sample;
			taken++;
		}

		if (stop())
		{
			break;
		}
	}

	/**
	 * 其餘段迭代器：於第二階段才建立，第一階段不啟動其餘段的掃描；
	 * 宣告檔 (.d.ts) 與其餘副檔名皆由此段取樣
	 */
	const genOther = globAsyncIterator(patterns.other, {
		cwd: root,
		ignore: ignore as string[],
	});

	let otherDone = false;

	/**
	 * 第二階段：每輪固定先取 genOther、再取 genTs，直到 stop()；
	 * 迴圈條件與各側守衛只在自身未耗盡時推進，
	 * 使單側先耗盡時由另一側承接，交替不因此中斷
	 */
	while (!otherDone || !tsDone)
	{
		if (!otherDone)
		{
			const { sample, done } = await pull(genOther);

			otherDone = done;

			if (sample)
			{
				yield sample;
			}

			if (stop())
			{
				break;
			}
		}

		if (!tsDone)
		{
			const { sample, done } = await pullTs(genTs);

			tsDone = done;

			if (sample)
			{
				yield sample;
			}

			if (stop())
			{
				break;
			}
		}
	}

	/**
	 * 第三階段：由 genTs 接力掃描至延伸上限 (Extended Limit)，補足 .ts 樣本；
	 * genTs 已於前兩階段耗盡時以 tsDone 直接跳過，
	 * stop(true) 放寬的預算只會推進 .ts 段的命中
	 */
	while (!tsDone)
	{
		const { sample, done } = await pullTs(genTs);

		tsDone = done;

		if (sample)
		{
			yield sample;
		}

		if (stop(true))
		{
			break;
		}
	}
}

/**
 * 串流取樣：依純 .ts 段與其餘段的式逐筆解析並收集前 limit 筆有效命中，取滿即中止串流，避免掃描整個目錄樹。
 */
export async function collectFileSamples<T extends IFileNameParts>(root: string,
	patterns: IFileGlobPatterns,
	ignore: readonly string[],
	limit: number,
	parse: (entry: Entry) => T | null,
)
{
	const gen = collectFileSamplesGenerator(root, patterns, ignore, limit, parse);
	return [...await arrayfromAsync(gen)].sort((a, b) => a.entry.path.localeCompare(b.entry.path));
}

/**
 * 取樣完成後過濾編譯產物，使次數與清單只反映原始檔。
 */
function pickOriginalSamples<T extends IFileNameParts>(root: string,
	samples: readonly IFileSample<T>[],
): IFileSample<T>[]
{
	return samples.filter(({ entry, value }) => !isCompiledArtifact(root, entry, value.ext));
}

/**
 * 於指定套件根目錄 (Package Root) 取樣並判定測試檔命名慣例與是否存在。
 */
export async function detectTestFileAt(root: string, limit: number): Promise<IWsPkgTestFileDetectResult>
{
	const samples = await collectFileSamples(
		root,
		buildTestFileGlobPatterns(),
		WS_PKG_FILE_IGNORE_NODE_MODULES,
		limit,
		parseTestFileName,
	);

	const originals = pickOriginalSamples(root, samples);

	return {
		exists: originals.length > 0,
		patterns: resolveTestFilePatterns(originals.map(({ value }) => value)),
		ext: resolveFileExt(originals.map(({ value }) => value.ext)),
		files: originals.map(({ entry }) => entry.path),
	};
}

/**
 * 於指定套件根目錄 (Package Root) 取樣原始碼副檔名與檔案清單，判定邏輯與測試檔相同。
 */
export async function detectSourceFileAt(root: string, limit: number): Promise<IWsPkgSourceFileDetectResult>
{
	const samples = await collectFileSamples(
		root,
		buildSourceFileGlobPatterns(),
		[...WS_PKG_FILE_IGNORE_NODE_MODULES, ...WS_PKG_SOURCE_FILE_IGNORE],
		limit,
		parseSourceFileName,
	);

	const originals = pickOriginalSamples(root, samples);

	return {
		exists: originals.length > 0,
		ext: resolveFileExt(originals.map(({ value }) => value.ext)),
		files: originals.map(({ entry }) => entry.path),
	};
}

/**
 * 偵測指定路徑所屬套件群組的測試檔（pattern 慣例、是否存在、檔案清單）
 * 與原始碼（副檔名、是否存在、檔案清單）。
 *
 * findRootLazy 與 wsPkgListable 判定出子套件時逐 pkg 獨立取樣並各回傳一筆結果；
 * 未判定到子套件時退回單一目錄取樣，不區分 pkg（回傳單一元素陣列）。
 */
export async function detectWsPkgTestFile(cwd: string,
	limit: number = WS_PKG_FILE_SEARCH_LIMIT,
): Promise<IWsPkgTestFileDetectPkgResult[]>
{
	/**
	 * 解析套件根目徑與 workspace 狀態，使輸入為子目錄時仍在正確邊界取樣；
	 * 向上找不到可辨識的 package root 時，退回以 cwd 本身作為取樣邊界，
	 * 與未判定到子套件的單一目錄分支同義（name 為 null）。
	 */
	const found = findRootLazy({ cwd });

	const root = found?.root ?? cwd;
	const ws = found?.ws;

	/**
	 * 僅 workspace 才列出子套件；非 workspace 視為無子套件，走單一路徑取樣。
	 */
	const rows: IListableRow[] = ws ? wsPkgListable(root) : [];

	if (!rows.length)
	{
		return [{
			pkgRoot: root,
			name: null,
			manifestLocation: null,
			test: await detectTestFileAt(root, limit),
			source: await detectSourceFileAt(root, limit),
		}];
	}

	const results: IWsPkgTestFileDetectPkgResult[] = [];

	/**
	 * 各子套件獨立取樣，避免跨 pkg 的測試檔混合判定；路徑與 name 一律取自套件清單欄位。
	 */
	for (const row of rows)
	{
		results.push({
			pkgRoot: row.location,
			name: row.name,
			manifestLocation: row.manifestLocation,
			test: await detectTestFileAt(row.location, limit),
			source: await detectSourceFileAt(row.location, limit),
		});
	}

	return results;
}
