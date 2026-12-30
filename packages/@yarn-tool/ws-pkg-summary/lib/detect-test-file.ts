import { access } from 'fs/promises';
import { findRootLazy, type IFindRootReturnType } from '@yarn-tool/find-root';
import { pathInsideDirectory } from 'path-in-dir';
import { pathIsSame } from 'path-is-same';
import path from 'upath2';
import { wsPkgListable } from 'ws-pkg-list/lib/listable';
import { IListableRow } from 'ws-pkg-list/lib/types';
import type { IWsPkgSummaryArgvPartial } from './cli/yargs-setting';
import {
	EnumFileExt,
	EnumLangFileExt,
	EnumTestFilePattern,
	WS_PKG_FILE_IGNORE_NODE_MODULES,
	WS_PKG_FILE_SEARCH_LIMIT,
	WS_PKG_SOURCE_FILE_IGNORE,
} from './const';
import { collectFileSamples, collectFileSamplesByPattern, pickOriginalSamples } from './collect-file-samples';
import {
	buildLangFileGlobPatterns,
	buildSourceFileGlobPatterns,
	buildTestFileGlobPatterns,
} from './glob-pattern';
import { parseLangFileName, parseSourceFileName, parseTestFileName } from './parse-file-name';
import { readManifestName } from './read-manifest';
import { resolveFileExt, resolveTestFilePatterns } from './resolve-file';
import {
	IFileSamplingOptions,
	ILangFileDetectResult,
	IWsPkgSourceFileDetectResult,
	IWsPkgTestFileDetectPkgResult,
	IWsPkgTestFileDetectResult,
	IWsPkgSummaryDetectResult,
} from './types';

/**
 * 偵測 API：常數與 Enum 於 const、型別於 types、glob 式於 glob-pattern、
 * 檔名拆解於 parse-file-name、判定與裁決於 resolve-file、取樣串流於 collect-file-samples，
 * 此處只保留 detect*。
 */

/**
 * 於指定套件根目錄 (Package Root) 取樣並判定測試檔命名慣例與是否存在。
 */
export async function detectTestFileAt(root: string,
	options: IFileSamplingOptions,
): Promise<IWsPkgTestFileDetectResult>
{
	const { limit, deep } = options;

	const samples = await collectFileSamples({
		root,
		patterns: buildTestFileGlobPatterns(),
		ignore: WS_PKG_FILE_IGNORE_NODE_MODULES,
		limit,
		parse: parseTestFileName,
		deep,
	});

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
export async function detectSourceFileAt(root: string,
	options: IFileSamplingOptions,
): Promise<IWsPkgSourceFileDetectResult>
{
	const { limit, deep } = options;

	const samples = await collectFileSamples({
		root,
		patterns: buildSourceFileGlobPatterns(),
		ignore: [...WS_PKG_FILE_IGNORE_NODE_MODULES, ...WS_PKG_SOURCE_FILE_IGNORE],
		limit,
		parse: parseSourceFileName,
		deep,
	});

	const originals = pickOriginalSamples(root, samples);

	return {
		exists: originals.length > 0,
		ext: resolveFileExt(originals.map(({ value }) => value.ext)),
		files: originals.map(({ entry }) => entry.path),
	};
}

/**
 * 判斷 target 與 dir 相同或位於其內；
 * pathInsideDirectory 只認嚴格位於內部（不含相同目錄），
 * 故需以 pathIsSame 補上兩者相同的情況（如未啟動選項時 root 即為 rootData.pkg）。
 */
function isLocatedIn(target: string, dir?: string): boolean
{
	return !!dir && (pathIsSame(target, dir) || pathInsideDirectory(target, dir));
}

/**
 * 推導 root 所屬的 manifest 路徑：root 與最近的套件目錄相同或位於其內時取自該套件，
 * 否則與專案根目錄相同或位於其內時取自專案根目錄；
 * 兩者皆不符合、或向上找不到根目錄資料時回傳 null。
 */
function resolveManifestLocation(root: string, rootData: IFindRootReturnType | null): string | null
{
	const base = isLocatedIn(root, rootData?.pkg)
		? rootData?.pkg
		: isLocatedIn(root, rootData?.root)
			? rootData?.root
			: null;

	return base ? `${base}/package.json` : null;
}

/**
 * 於 root 做單一目錄取樣，並依 root 的所屬位置補上 name 與 manifestLocation；
 * 兩者皆無法判定時維持 null，與未判定到子套件的語意一致。
 */
async function detectSingleDirAt(root: string,
	rootData: IFindRootReturnType | null,
	options: IFileSamplingOptions,
): Promise<IWsPkgTestFileDetectPkgResult>
{
	const manifestLocation = resolveManifestLocation(root, rootData);

	return {
		root,
		name: readManifestName(manifestLocation),
		manifestLocation,
		test: await detectTestFileAt(root, options),
		source: await detectSourceFileAt(root, options),
		languages: await detectLangFileAt(root, options),
		readme: await detectReadmeAt(root),
	};
}

/**
 * 於指定套件根目錄 (Package Root) 取樣一般語言／腳本檔案與語言專案設定檔 (Project Config)，
 * 依 EnumLangFileExt 宣告序分組回傳各語言取樣到的檔案；無則回傳空陣列。
 */
export async function detectLangFileAt(root: string,
	options: IFileSamplingOptions,
): Promise<ILangFileDetectResult[]>
{
	const { limit, deep } = options;

	const samples = await collectFileSamplesByPattern({
		root,
		pattern: buildLangFileGlobPatterns(),
		ignore: [...WS_PKG_FILE_IGNORE_NODE_MODULES, ...WS_PKG_SOURCE_FILE_IGNORE],
		limit,
		parse: parseLangFileName,
		deep,
	});

	const byExt = new Map<string, string[]>();

	for (const { entry, value } of samples)
	{
		const files = byExt.get(value.ext) ?? [];

		files.push(entry.path);
		byExt.set(value.ext, files);
	}

	/**
	 * 依 EnumLangFileExt 宣告序輸出；取樣到但不屬該集合的副檔名略過
	 */
	const results: ILangFileDetectResult[] = [];

	for (const ext of Object.values(EnumLangFileExt))
	{
		const files = byExt.get(ext);

		if (files)
		{
			results.push({ ext, files });
		}
	}

	return results;
}

/**
 * 頂層 README 檔名：偵測與回傳共用同一字面值，避免路徑與結果各自維護
 */
const WS_PKG_README_FILENAME = 'README.md';

/**
 * 偵測取樣根目錄頂層的 README.md：存在時回傳該檔名，否則 null。
 * 頂層檔案不深入子目錄，故不套用取樣的 limit/deep 旋鈕。
 */
export async function detectReadmeAt(root: string): Promise<string | null>
{
	/**
	 * 檔案不存在（或不可讀取）時視為未偵測到，回傳 null 而不向上拋錯，
	 * 使 README 缺席不影響其餘偵測段落
	 */
	try
	{
		await access(`${root}/${WS_PKG_README_FILENAME}`);

		return WS_PKG_README_FILENAME;
	}
	catch
	{
		return null;
	}
}

/**
 * 偵測指定路徑所屬套件群組的測試檔（pattern 慣例、是否存在、檔案清單）、
 * 原始碼（副檔名、是否存在、檔案清單）與頂層 README.md，
 * 連同輸入路徑與根目錄解析結果一併回傳。
 *
 * --cwd-first 直接以 cwd 為取樣邊界；
 * --workspaces 啟動且處於 workspace 時，由套件清單列出子套件並逐 pkg 獨立取樣；
 * 未啟動時只以最近的 package root 為邊界做單一目錄取樣。
 */
export async function detectWsPkgTestFile(cwd: string,
	options?: IWsPkgSummaryArgvPartial,
	limit: number = WS_PKG_FILE_SEARCH_LIMIT,
): Promise<IWsPkgSummaryDetectResult>
{
	/**
	 * 統一路徑風格：輸入可能為反斜線，先以 upath2 正規化再解析與回傳，
	 * 使回傳的 cwd、root 與 rootData 的路徑格式一致
	 */
	const normalizedCwd = path.normalize(cwd);

	/**
	 * 解析套件根目徑與 workspace 狀態，使輸入為子目錄時仍在正確邊界取樣；
	 * 向上找不到可辨識的 package root 時 rootData 為 null，各分支退回 cwd 本身。
	 */
	const rootData = findRootLazy({ cwd: normalizedCwd });

	/**
	 * 取樣邊界依選項分流：--cwd-first 直接以 cwd 為邊界；
	 * 否則 --workspaces 以 workspace 根目錄為邊界交由套件清單展開，
	 * 未啟動時以最近的 package root 只回報該 pkg
	 */
	const root = options?.cwdFirst
		? normalizedCwd
		: options?.workspaces
			? rootData?.root ?? normalizedCwd
			: rootData?.pkg ?? normalizedCwd;

	const ws = rootData?.ws;

	/**
	 * 套件清單視窗：--start-from 跳過前幾筆、--max-results 限制筆數（預設 10），
	 * 使大量 pkg 不必一次取樣與顯示
	 */
	const startFrom = options?.startFrom ?? 0;
	const maxResults = options?.maxResults ?? 10;

	/**
	 * 判斷清單序號是否落在視窗內
	 */
	const inWindow = (index: number) => index >= startFrom && index - startFrom < maxResults;

	/**
	 * 僅 --workspaces 啟動且處於 workspace 時才列出子套件；
	 * --cwd-first 要求直接取樣 cwd，不向套件清單展開，
	 * 其餘情形視為無子套件，走 root 的單一路徑取樣
	 */
	const rows: IListableRow[] = options?.workspaces && !options?.cwdFirst && ws
		? wsPkgListable(root)
		: [];

	/**
	 * 視窗展開前的清單總筆數：workspace 分組為套件清單筆數，
	 * 單一目錄取樣（rows 為空）時該分支恆產生 1 筆
	 */
	const total = rows.length || 1;

	/**
	 * 取樣旋鈕：樣本上限與 glob 深度，供各段取樣共用
	 */
	const sampleOptions: IFileSamplingOptions = {
		limit,
		deep: options?.deep,
	};

	let results: IWsPkgTestFileDetectPkgResult[] = [];

	if (!rows.length)
	{
		/**
		 * 單一目錄取樣視為清單的第 0 筆，視窗同樣適用
		 */
		if (inWindow(0))
		{
			results = [await detectSingleDirAt(root, rootData, sampleOptions)];
		}
	}
	else
	{
		/**
		 * 只取落在視窗內的列再取樣，區間外的 pkg 不耗費取樣成本；
		 * 各子套件獨立取樣，避免跨 pkg 的測試檔混合判定，
		 * 路徑與 name 一律取自套件清單欄位。
		 */
		for (const row of rows.filter((_, index) => inWindow(index)))
		{
			results.push({
				root: path.normalize(row.location),
				name: row.name,
				manifestLocation: row.manifestLocation,
				test: await detectTestFileAt(row.location, sampleOptions),
				source: await detectSourceFileAt(row.location, sampleOptions),
				languages: await detectLangFileAt(row.location, sampleOptions),
				readme: await detectReadmeAt(row.location),
			});
		}
	}

	return {
		cwd: normalizedCwd,
		root,
		rootData,
		workspaces: !!options?.workspaces,
		startFrom,
		total,
		count: results.length,
		truncated: results.length < total,
		results,
	};
}
