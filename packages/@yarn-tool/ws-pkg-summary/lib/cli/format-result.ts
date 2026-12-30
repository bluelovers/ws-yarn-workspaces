import { pathIsSame } from 'path-is-same';
import path from 'upath2';
import { parseTestFileNameByName, splitFileName } from '../parse-file-name';
import {
	IWsPkgSourceFileDetectResult,
	IWsPkgTestFileDetectPkgResult,
	IWsPkgSummaryDetectResult,
	ILangFileDetectResult,
	ITestFileNaming,
} from '../types';
import { readPkgCliEntry } from './read-pkg-entry';

/**
 * CLI 報告每段最多列出的檔案數；超出部分以摘要行帶過，
 * 避免大套件的清單淹沒整份報告。
 */
const WS_PKG_CLI_FILE_DISPLAY_LIMIT = 5;

/**
 * 報告頂部的取樣聲明：偵測為快速取樣，所列檔案不代表套件的完整內容。
 */
const WS_PKG_CLI_SAMPLE_NOTE = 'Note: files are a quick detection sample, not the complete contents.';

/**
 * 排出任一偵測段落的摘要：不存在時回傳 none found，
 * 存在時列出檔案數與副檔名，test 段再附加命名慣例。
 */
function formatSection(section: IWsPkgSourceFileDetectResult,
	patterns?: readonly ITestFileNaming['pattern'][],
): string
{
	if (!section.exists)
	{
		return 'none found';
	}

	const summary = [
		`${section.files.length} ${section.files.length === 1 ? 'file' : 'files'}`,
		`ext ${section.ext ?? 'unknown'}`,
	];

	if (patterns?.length)
	{
		summary.push(`patterns: ${patterns.join(', ')}`);
	}

	return summary.join(', ');
}

/**
 * 將檔案清單排為縮排項目，超出顯示上限者以摘要行收尾並附上其分類標籤；
 * 段落不存在時清單本就為空，不輸出任何行。
 */
function formatFiles(files: readonly string[], describeHidden: (file: string) => string): string[]
{
	const shown = files.slice(0, WS_PKG_CLI_FILE_DISPLAY_LIMIT);

	const lines = shown.map(file => `    - ${file}`);

	const hidden = files.slice(WS_PKG_CLI_FILE_DISPLAY_LIMIT);

	if (hidden.length)
	{
		const labels = [...new Set(hidden.map(describeHidden))].join(', ');

		lines.push(`    ... and ${hidden.length} more (${labels})`);
	}

	return lines;
}

/**
 * 將 scripts、bin 與 languages 排為鍵值清單；無可用項目時不輸出任何行。
 */
function formatPairs(key: string, pairs: readonly (readonly [string, string])[]): string[]
{
	if (!pairs.length)
	{
		return [];
	}

	return [
		`  ${key}:`,
		...pairs.map(([name, value]) => `    - ${name}: ${value}`),
	];
}

/**
 * 將各語言檔案輪流攤平為「副檔名: 檔案」對：
 * 不依語言成段排序，避免單一語言的檔案佔滿顯示上限而遮蔽其他語言。
 */
function interleaveLangFiles(languages: readonly ILangFileDetectResult[]): [string, string][]
{
	const queues = languages.map(({ ext, files }) =>
		files.map((file): [string, string] => [ext, file]),
	);

	const pairs: [string, string][] = [];

	while (queues.some(queue => queue.length > 0))
	{
		for (const queue of queues)
		{
			const pair = queue.shift();

			if (pair)
			{
				pairs.push(pair);
			}
		}
	}

	return pairs;
}

/**
 * 將語言檔案排為鍵值清單：全段共用檔案顯示上限（不按語言各自截斷），
 * 被隱藏者以摘要行收尾並附上其副檔名清單；無語言時回傳 none 行。
 */
function formatLangFiles(languages: readonly ILangFileDetectResult[]): string[]
{
	const pairs = interleaveLangFiles(languages);

	const lines = formatPairs('languages files', pairs.slice(0, WS_PKG_CLI_FILE_DISPLAY_LIMIT));

	const hidden = pairs.slice(WS_PKG_CLI_FILE_DISPLAY_LIMIT);

	if (hidden.length)
	{
		const exts = [...new Set(hidden.map(([ext]) => ext))].join(', ');

		lines.push(`    ... and ${hidden.length} more (${exts})`);
	}

	return lines;
}

/**
 * 將單一 pkg 的偵測結果與 entry 欄位排為 CLI 報告的一節；
 * 標題取 package name，無 name（單一目錄取樣）時改用取樣根目錄，
 * 故該情況不再重複列出 root 行。
 */
function formatPkgResult(result: IWsPkgTestFileDetectPkgResult): string
{
	const { root, name, manifestLocation, test, source, languages, readme } = result;

	const entry = readPkgCliEntry(manifestLocation);

	/**
	 * 隱藏檔案的分類標籤由檔名拆解得出，與取樣時的解析同一實作：
	 * test 標註所屬命名慣例（中綴 pattern 或測試設定檔 basename），source 標註副檔名
	 */
	const testHiddenLabel = (file: string) =>
		parseTestFileNameByName(path.basename(file))?.pattern ?? 'unknown';

	const sourceHiddenLabel = (file: string) =>
		splitFileName(path.basename(file)).ext ?? 'unknown';

	const lines = [name ?? root];

	if (name)
	{
		lines.push(`  root:   ${root}`);
	}

	lines.push(
		...formatPairs('bin', entry.bin),
		...formatPairs('pkg.scripts', entry.scripts),
		`  readme:   ${readme ?? 'none found'}`,
		`  test files:   ${formatSection(test, test.patterns)}`,
		...formatFiles(test.files, testHiddenLabel),
		`  source files: ${formatSection(source)}`,
		...formatFiles(source.files, sourceHiddenLabel),
		...formatLangFiles(languages),
	);

	return lines.join('\n');
}

/**
 * 將偵測回傳排為人可讀的 CLI 報告：
 * 頂部標註取樣聲明，輸入路徑與根目錄不同時加註 cwd，
 * 並列出已解析出的 workspace 根目錄與套件根目錄（不存在者略過），
 * 結尾標註回傳範圍，有結果因視窗未回傳時提示下一段的 --start-from
 * 與一次取得剩餘全部的 --max-results，未展開 workspace 時提示可用 --workspaces；
 * 各節之間以空行分隔。
 */
export function formatWsPkgTestFileResult(result: IWsPkgSummaryDetectResult): string
{
	/**
	 * 輸入路徑與根目錄不同時加註 cwd，避免把結果誤讀為 cwd 的直接內容；
	 * 根目錄解析結果列於其下，未解析出 workspace 根目錄或套件根目錄時該行略過
	 */
	const context: string[] = [];

	if (!pathIsSame(result.cwd, result.rootData?.root ?? result.cwd))
	{
		context.push(`cwd: ${result.cwd}`);
	}

	const rootData = result.rootData;

	if (rootData?.ws)
	{
		context.push(`ws:  ${rootData.ws}`);
	}

	if (rootData?.pkg)
	{
		context.push(`pkg: ${rootData.pkg}`);
	}

	const parts = [WS_PKG_CLI_SAMPLE_NOTE];

	if (context.length)
	{
		parts.push(context.join('\n'));
	}

	const sections = result.results.map(formatPkgResult).join('\n\n');

	if (sections)
	{
		parts.push(sections);
	}

	/**
	 * 回傳範圍置於報告結尾：區間、總數與視窗參數並列，
	 * 部分回傳與全量回傳皆可一眼看出涵蓋範圍；
	 * 區間起訖取 start-from 與 start-from + display
	 */
	const { startFrom, count, total } = result;
	const summary = `results: showing ( ${startFrom} to ${startFrom + count} ) of ${total}`
		+ ` ( start-from ${startFrom}, display ${count} )`;

	parts.push(summary);

	/**
	 * 視窗截斷 (truncated) 時，下一段的起始序號即本次已顯示的末位序號，
	 * 直接給出可貼上的 --start-from 值，使用者不必自行推算；
	 * 另給出涵蓋剩餘全部筆數的 --max-results 值，供一次取得剩餘所有結果
	 */
	if (result.truncated)
	{
		parts.push(`hint: use --start-from ${startFrom + count} to show the next segment`);
		parts.push(`hint: use --max-results ${total - startFrom} to show all remaining results at once`);
	}

	/**
	 * 處於 workspace 但未以 --workspaces 展開取樣時，提示可用該參數取得完整清單
	 */
	if (!result.workspaces && result.rootData?.ws)
	{
		parts.push('hint: use --workspaces to scan all packages of this workspace');
	}

	return parts.join('\n\n');
}
