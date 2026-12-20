import { existsSync } from 'node:fs';
import { findRootLazy } from '@yarn-tool/find-root';
import { globStream, Entry } from 'fast-glob';
import { wsPkgListable } from 'ws-pkg-list/lib/listable';

/**
 * 以 objectMode 串流回傳 glob 命中 (Entry)，呼叫端可在達取樣上限時中止迭代。
 */
function globAsyncGenerator(...argv: Parameters<typeof globStream>): AsyncGenerator<Entry>
{
	return globStream(argv[0], {
		...argv[1],
		objectMode: true,
	}) as any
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
 * 最優先的副檔名；取樣中存在即直接採用，不受出現次數影響。
 */
const WS_PKG_FILE_EXT_TS = '.ts';

/**
 * 副檔名 (Extension) 優先序：出現次數相同時的裁決序，未知副檔名排最後。
 */
const WS_PKG_FILE_EXT_PRIORITY = [WS_PKG_FILE_EXT_TS, '.mts', '.cts', '.tsx', '.js', '.mjs', '.cjs'];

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
 * 單一測試檔拆解出的命名組成。
 */
interface ITestFileNaming
{
	/**
	 * 檔名中綴 (Infix) 對應的 pattern 慣例
	 */
	pattern: EnumTestFilePattern;
	/**
	 * 副檔名（含前導點，如 .ts）
	 */
	ext: string;
}

export interface IWsPkgTestFileDetectResult
{
	/**
	 * 是否存在測試檔
	 */
	exists: boolean;
	/**
	 * 取樣中偵測到的檔名 pattern 慣例（依 EnumTestFilePattern 宣告序去重排列），無測試檔時為空陣列
	 */
	patterns: EnumTestFilePattern[];
	/**
	 * 測試檔副檔名（含前導點，如 .ts），取樣中無測試檔時為 null
	 */
	ext: string | null;
	/**
	 * 命中的測試檔原始檔相對路徑（相對於該次取樣根目錄，最多 WS_PKG_FILE_SEARCH_LIMIT 筆）
	 */
	files: string[];
}

export interface IWsPkgSourceFileDetectResult
{
	/**
	 * 是否存在原始檔
	 */
	exists: boolean;
	/**
	 * 原始碼副檔名（含前導點，如 .ts；宣告檔為 .d.ts），取樣中無原始檔時為 null
	 */
	ext: string | null;
	/**
	 * 命中的原始檔相對路徑（相對於該次取樣根目錄，最多 WS_PKG_FILE_SEARCH_LIMIT 筆）
	 */
	files: string[];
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
	 * 測試檔偵測結果
	 */
	test: IWsPkgTestFileDetectResult;
	/**
	 * 原始碼偵測結果
	 */
	source: IWsPkgSourceFileDetectResult;
}

/**
 * 組出同時涵蓋所有 pattern 慣例的單一 glob 式，比對值一律取自 EnumTestFilePattern。
 */
function buildTestFileGlobPattern(): string
{
	return `**/*.{${Object.values(EnumTestFilePattern).join(',')}}.*`;
}

/**
 * 拆解檔名片段並取副檔名（含前導點），無延伸段時 ext 為 null；
 * 宣告檔的 .d 與語言副檔名合併為單一副檔名（如 index.d.ts → .d.ts）。
 */
function splitFileName(name: string): { segments: string[]; ext: string | null }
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
function parseTestFileName(entry: Entry): ITestFileNaming | null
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
 * 判斷是否為編譯產物 (Build Artifact)：
 * 宣告檔 (Declaration)（ext 形如 .d.ts）僅在同目錄存在同語言副檔名原始檔（index.ts）時排除；
 * 其餘檔案在同 basename 存在優先序更高的原始檔副檔名時排除
 * （如 options.spec.ts 存在時的 options.spec.js）。
 * 最高優先序（.ts）與未知副檔名永遠視為原始檔，不發起檔案系統檢查。
 */
function isCompiledArtifact(root: string, entry: Entry, ext: string): boolean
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
function resolveTestFilePatterns(parsed: readonly ITestFileNaming[]): EnumTestFilePattern[]
{
	const detected = new Set(parsed.map(({ pattern }) => pattern));

	return Object.values(EnumTestFilePattern).filter(pattern => detected.has(pattern));
}

/**
 * 取樣中若存在 .ts 一律優先採用；其餘候選依出現次數最多者判定，
 * 次數相同才依 WS_PKG_FILE_EXT_PRIORITY 序裁決，未知副檔名排最後。
 */
function resolveFileExt(exts: readonly string[]): string | null
{
	const counts = new Map<string, number>();

	for (const ext of exts)
	{
		counts.set(ext, (counts.get(ext) ?? 0) + 1);
	}

	/**
	 * .ts 為專案預設來源副檔名，短路回傳以跳過次數比較
	 */
	if (counts.has(WS_PKG_FILE_EXT_TS))
	{
		return WS_PKG_FILE_EXT_TS;
	}

	let resolved: string | null = null;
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
 * 於指定套件根目錄 (Package Root) 取樣並判定測試檔命名慣例與是否存在。
 */
async function detectTestFileAt(root: string, limit: number): Promise<IWsPkgTestFileDetectResult>
{
	const samples: { entry: Entry; naming: ITestFileNaming }[] = [];

	/**
	 * 以單一 glob 式涵蓋所有 pattern 慣例並套用共用忽略清單（排除 node_modules），
	 * 串流逐筆解析並在取滿 limit 筆命中時中止，避免掃描整個目錄樹。
	 */
	for await (const entry of globAsyncGenerator(buildTestFileGlobPattern(), {
		cwd: root,
		ignore: [...WS_PKG_FILE_IGNORE_NODE_MODULES],
	}))
	{
		const naming = parseTestFileName(entry);

		if (naming)
		{
			samples.push({ entry, naming });
		}

		if (samples.length >= limit)
		{
			break;
		}
	}

	const files: string[] = [];
	const parsed: ITestFileNaming[] = [];

	/**
	 * 取樣完成後才判定編譯產物，使次數與清單只反映原始檔
	 */
	for (const { entry, naming } of samples)
	{
		if (!isCompiledArtifact(root, entry, naming.ext))
		{
			parsed.push(naming);
			files.push(entry.path);
		}
	}

	return {
		exists: parsed.length > 0,
		patterns: resolveTestFilePatterns(parsed),
		ext: resolveFileExt(parsed.map(({ ext }) => ext)),
		files,
	};
}

/**
 * 組出涵蓋所有候選副檔名的原始碼 glob 式，候選集合取自 WS_PKG_FILE_EXT_PRIORITY（單一來源）。
 */
function buildSourceFileGlobPattern(): string
{
	return `**/*.{${WS_PKG_FILE_EXT_PRIORITY.map(ext => ext.slice(1)).join(',')}}`;
}

/**
 * 於指定套件根目錄 (Package Root) 取樣原始碼副檔名與檔案清單，判定邏輯與測試檔相同。
 */
async function detectSourceFileAt(root: string, limit: number): Promise<IWsPkgSourceFileDetectResult>
{
	const samples: { entry: Entry; ext: string }[] = [];

	/**
	 * 排除測試、設定與產物路徑，使取樣只反映套件自有原始碼；
	 * 串流取樣並在取滿 limit 筆命中時中止，避免掃描整個目錄樹。
	 */
	for await (const entry of globAsyncGenerator(buildSourceFileGlobPattern(), {
		cwd: root,
		ignore: [...WS_PKG_FILE_IGNORE_NODE_MODULES, ...WS_PKG_SOURCE_FILE_IGNORE],
	}))
	{
		const { ext } = splitFileName(entry.name);

		if (ext)
		{
			samples.push({ entry, ext });
		}

		if (samples.length >= limit)
		{
			break;
		}
	}

	const files: string[] = [];
	const exts: string[] = [];

	/**
	 * 取樣完成後才判定編譯產物，使次數與清單只反映原始檔
	 */
	for (const { entry, ext } of samples)
	{
		if (!isCompiledArtifact(root, entry, ext))
		{
			exts.push(ext);
			files.push(entry.path);
		}
	}

	return {
		exists: exts.length > 0,
		ext: resolveFileExt(exts),
		files,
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
	 * 解析套件根目徑與 workspace 狀態，使輸入為子目錄時仍在正確邊界取樣。
	 */
	const { root, ws } = findRootLazy({ cwd });

	/**
	 * 僅 workspace 才列出子套件；非 workspace 視為無子套件，走單一路徑取樣。
	 */
	const rows = ws ? wsPkgListable(root) : [];

	if (!rows.length)
	{
		return [{
			pkgRoot: root,
			name: null,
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
			test: await detectTestFileAt(row.location, limit),
			source: await detectSourceFileAt(row.location, limit),
		});
	}

	return results;
}
