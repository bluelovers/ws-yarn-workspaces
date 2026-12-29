/**
 * 腳本從 const.ts 提取 staticFile 值
 * 並將它們作為 !<file> 條目加入 .npmignore 和 .gitignore
 *
 * 讀取與保存皆透過 IgnoreFile（行陣列模型：支援陣列內容，EOF 換行自動還原）
 */
import * as path from 'path';
import { IgnoreFile } from '@yarn-tool/ignore/lib/IgnoreFile';
import { detectHeaderAdvanced } from '@yarn-tool/ignore/lib/preset/detect-header';
import { EnumIgnoreFileAddHeaderMode } from '@yarn-tool/ignore/lib/types';
import { __ROOT } from '../__root';
import {
	defaultCopyStaticFiles,
	defaultCopyStaticFilesPkgOnly,
	defaultCopyStaticFilesRootOnly,
	defaultCopyStaticFilesWsRootOnly,
} from '../../lib/const';
import { defaultCopyStaticFilesTsdx } from '../../lib/const-tsdx';

/**
 * 生成區段的起始標記，用於識別並替換上一次產生的內容
 */
const HEADER = '# Static files from const.ts';

/**
 * 生成區段的結束標記
 */
const FOOTER = '# END Static files from const.ts';

/**
 * 收集三份清單中所有不重複的 staticFile 來源路徑
 *
 * 以 includes 去重，確保 ignore 檔中同一來源只出現一次
 *
 * @returns 靜態樣板的來源路徑陣列
 */
function extractStaticFiles(): string[]
{
	const staticFiles: string[] = [];

	/**
	 * 三份清單的內容可能重疊（例如同一樣板被不同情境引用），
	 * 合併後再統一去重
	 */
	const allArrays = [
		...defaultCopyStaticFiles,
		...defaultCopyStaticFilesPkgOnly,
		...defaultCopyStaticFilesRootOnly,
		...defaultCopyStaticFilesWsRootOnly,
		...defaultCopyStaticFilesTsdx,
	];

	for (const entry of allArrays)
	{
		const staticFile = entry[1];

		/**
		 * 已存在則跳過，避免 ignore 檔重複列出
		 */
		if (!staticFiles.includes(staticFile))
		{
			staticFiles.push(staticFile);
		}
	}

	return staticFiles;
}

/**
 * 重寫 ignore 檔中的生成區段
 *
 * 先移除舊的 `!file/` 條目與標記區段，再重新寫入，
 * 使腳本可重複執行（Idempotent）而不會不斷累加
 *
 * @param filePath - .npmignore 或 .gitignore 的路徑
 * @param staticFiles - 要排除的靜態樣板路徑
 */
function updateIgnoreFile(filePath: string, staticFiles: string[]): void
{

	/**
	 * 以 IgnoreFile 讀取：內容統一為行陣列，結尾空白行已由建構處理，
	 * 抬頭 (file header) 以 detectHeaderAdvanced 偵測並置頂輸出
	 */
	const ignoreFile = IgnoreFile.from(filePath, {
		endCount: true,
		detectHeader: detectHeaderAdvanced,
	});

	const lines: string[] = [];

	lines.push('');
	lines.push(HEADER);
	lines.push(...staticFiles);
	lines.push(FOOTER);
	lines.push('');

	ignoreFile.addList(lines, { force: true, headerMode: EnumIgnoreFileAddHeaderMode.IF_MISSING });

	ignoreFile.outputFile(filePath);
}

/**
 * 腳本進入點：擷取清單並更新 .npmignore 與 .gitignore
 */
function main(): void
{
	console.log('Extracting static files from imported module...');

	const staticFiles = extractStaticFiles();

	staticFiles.push('test/fixtures/out/');
	staticFiles.push('test/fixtures/split/');
	staticFiles.push('test/fixtures/out/**');
	staticFiles.push('test/fixtures/split/**');

	staticFiles.push(
		'test/__root-core.cjs',
		'test/__root-core.d.cts',
		'test/__root-core.d.mts',
		'test/__root-core.d.ts',
		'test/__root-core.mjs',
	);

	console.log(`Found ${staticFiles.length} static files:`);

	const entries: string[] = [];

		[

		'file/playwright.config.d.ts',
		'file/playwright.config.js',
		'file/playwright.config.js.map',

		'file/ws-root/__root_ws.d.ts',
		'file/ws-root/__root_ws.js',
		'file/ws-root/__root_ws.js.map',

		'file/tsdx/index.cjs',
		'file/tsdx/index.cjs.map',

		'file/tsdx/index.d.cts',

		'file/tsdx/index.js',
		'file/tsdx/index.js.map',
		'file/tsdx/index.d.ts',

		'file/test/__root.d.ts',
		'file/test/__root.js',
		'file/test/__root.js.map',

		'file/test/temp.d.ts',
		'file/test/temp.js',
		'file/test/temp.js.map',

		'file/test/benchmark/benchmark-mitata.d.ts',
		'file/test/benchmark/benchmark-mitata.js',
		'file/test/benchmark/benchmark-mitata.js.map',

	].forEach(entry => {
		entries.push(entry);
	});

	staticFiles.sort().forEach(f => {
		const entry = `!${f}`
		console.log(`  ${entry}`)
		entries.push(entry)
	});

	const npmIgnore = path.join(__ROOT, '.npmignore');
	const gitIgnore = path.join(__ROOT, '.gitignore');

	/**
	 * 兩個檔案採用同一套生成規則，先 npmignore 再 gitignore
	 */
	updateIgnoreFile(npmIgnore, entries);
	console.log(`\nUpdated ${npmIgnore}`);

	updateIgnoreFile(gitIgnore, entries);
	console.log(`Updated ${gitIgnore}`);
}

main();