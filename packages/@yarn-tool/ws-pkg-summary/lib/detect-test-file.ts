import { findRootLazy } from '@yarn-tool/find-root';
import { wsPkgListable } from 'ws-pkg-list/lib/listable';
import { IListableRow } from 'ws-pkg-list/lib/types';
import type { IWsPkgSummaryArgvPartial } from './cli/yargs-setting';
import {
	WS_PKG_FILE_IGNORE_NODE_MODULES,
	WS_PKG_FILE_SEARCH_LIMIT,
	WS_PKG_SOURCE_FILE_IGNORE,
} from './const';
import { collectFileSamples, pickOriginalSamples } from './collect-file-samples';
import { buildSourceFileGlobPatterns, buildTestFileGlobPatterns } from './glob-pattern';
import { parseSourceFileName, parseTestFileName } from './parse-file-name';
import { resolveFileExt, resolveTestFilePatterns } from './resolve-file';
import {
	IWsPkgSourceFileDetectResult,
	IWsPkgTestFileDetectPkgResult,
	IWsPkgTestFileDetectResult,
} from './types';

/**
 * 偵測 API：常數與 Enum 於 const、型別於 types、glob 式於 glob-pattern、
 * 檔名拆解於 parse-file-name、判定與裁決於 resolve-file、取樣串流於 collect-file-samples，
 * 此處只保留 detect*。
 */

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
 * --workspaces 啟動且處於 workspace 時，由套件清單列出子套件並逐 pkg 獨立取樣；
 * 未啟動時只以最近的 package root 為邊界做單一目錄取樣，回傳單一元素陣列。
 */
export async function detectWsPkgTestFile(cwd: string,
	options?: IWsPkgSummaryArgvPartial,
	limit: number = WS_PKG_FILE_SEARCH_LIMIT,
): Promise<IWsPkgTestFileDetectPkgResult[]>
{
	/**
	 * 解析套件根目徑與 workspace 狀態，使輸入為子目錄時仍在正確邊界取樣；
	 * 向上找不到可辨識的 package root 時，退回以 cwd 本身作為取樣邊界，
	 * 與未判定到子套件的單一目錄分支同義（name 為 null）。
	 */
	const rootData = findRootLazy({ cwd });

	/**
	 * 取樣邊界依 --workspaces 分流：未啟動時以最近的 package root 只回報該 pkg，
	 * 啟用時以 workspace 根目錄為邊界，交由套件清單列出所有子套件
	 */
	const root = options?.workspaces
		? rootData?.root ?? cwd
		: rootData?.pkg ?? cwd;

	const ws = rootData?.ws;

	/**
	 * 僅 --workspaces 啟動且處於 workspace 時才列出子套件；
	 * 否則視為無子套件，走 root 的單一路徑取樣
	 */
	const rows: IListableRow[] = options?.workspaces && ws ? wsPkgListable(root) : [];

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
