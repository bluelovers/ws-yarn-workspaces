/**
 * 由 test/fixtures/file-source/pnpm-workspace.yaml 產出兩份檔案：
 * 1. 原樣複製到 file/ws-root/pnpm-workspace.yaml
 * 2. 將 `packages:` 區段改為註解後複製到 file/pnpm-workspace.yaml
 *
 * 執行：tsx packages/@yarn-tool/static-file/test/scripts/build-file/pnpm-workspace.ts
 */
import { copySync, ensureDirSync, readFileSync, writeFileSync } from 'fs-extra';
import { dirname, join } from 'path';
import { __ROOT, __TEST_FIXTURES } from '../../__root';

const TARGET_FILE_NAME = 'pnpm-workspace.yaml';

/**
 * 來源與兩個輸出目標（相對於套件根目錄 file/）
 */
const SOURCE = join(__TEST_FIXTURES, 'file-source', TARGET_FILE_NAME);
const TARGET_WS_ROOT = join(__ROOT, 'file', 'ws-root', TARGET_FILE_NAME);
const TARGET_FILE = join(__ROOT, 'file', TARGET_FILE_NAME);

/**
 * `packages:` 區段的行首樣式：區段鍵本身與其縮排子行
 */
const PACKAGES_SECTION = /^(?:packages:|[ \t]+\S)/;

/**
 * 將 `packages:` 區段逐行加 `# ` 註解（區段外的行原樣保留）
 */
function commentPackagesSection(content: string): string
{
	const eol = content.includes('\r\n') ? '\r\n' : '\n';
	const lines = content.split(/\r?\n/);
	let inSection = false;

	return lines.map(line =>
	{
		if (PACKAGES_SECTION.test(line))
		{
			inSection = true;
			return `# ${line}`;
		}

		if (inSection && line.trim() !== '')
		{
			inSection = false;
		}

		return line;
	}).join(eol);
}

function main(): void
{
	/**
	 * 1. 原樣複製到 ws-root
	 */
	ensureDirSync(dirname(TARGET_WS_ROOT));
	copySync(SOURCE, TARGET_WS_ROOT);

	/**
	 * 2. 註解 packages 區段後複製到 file/
	 */
	const content = readFileSync(SOURCE, 'utf8');

	ensureDirSync(dirname(TARGET_FILE));
	writeFileSync(TARGET_FILE, commentPackagesSection(content), 'utf8');

	console.log(`written: ${TARGET_WS_ROOT}`);
	console.log(`written: ${TARGET_FILE}`);
}

main();