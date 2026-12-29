import { basename, join } from 'upath2';
import { IgnoreFile } from '../../lib/IgnoreFile';
import { __TEST_FIXTURES, __TEST_CACHE } from '../__root';
import * as _rootPathByPkgStaticFile from '../../../static-file/test/__root';

enum EnumMergeIgnoreFilesDirection
{
	/**
	 * 重複規則以既有規則 (Snapshot) 為準（預設）
	 *
	 * 既有規則排在後方勝出，維持舊規則優先的行為。
	 */
	PREFER_SNAPSHOT = 'prefer-snapshot',

	/**
	 * 重複規則以樣板規則 (Template) 為準
	 *
	 * 樣板規則排在後方勝出，重複規則由樣板覆寫。
	 */
	PREFER_TEMPLATE = 'prefer-template',
}

let mergeIgnoreFilesDirection: EnumMergeIgnoreFilesDirection;

// mergeIgnoreFilesDirection = EnumMergeIgnoreFilesDirection.PREFER_TEMPLATE;

let oldIgnoreFilePath = join(__TEST_FIXTURES, 'issues/merge/001-exists.gitignore');
let tplIgnoreFilePath = join(_rootPathByPkgStaticFile.__ROOT, 'file/gitignore');

let outIgnoreFilePath = join(__TEST_CACHE, 'issues-merge', 'out-001.gitignore');

/**
 * 抬頭偵測：行陣列頂端連續的註解區塊即為檔案抬頭
 */
const detectHeader = (lines: readonly string[]) =>
{
	const _header: string[] = [];

	for (const line of lines)
	{
		if (!line.startsWith('#'))
		{
			break;
		}

		_header.push(line);
	}

	return { header: _header, lines: lines.slice(_header.length) };
};

const oldIgnoreFile = IgnoreFile.from(oldIgnoreFilePath, {
	endCount: true,
	detectHeader,
});

const tplIgnoreFile = IgnoreFile.from(tplIgnoreFilePath, {
	endCount: true,
	detectHeader,
});

const mergedIgnoreFile = mergeIgnoreFilesDirection === EnumMergeIgnoreFilesDirection.PREFER_TEMPLATE
	? oldIgnoreFile.addList(tplIgnoreFile, true)
	: tplIgnoreFile.addList(oldIgnoreFile, true)
	;

/**
 * 寫回目標檔；靜態樣板本身不受影響
 */
mergedIgnoreFile.outputFile(outIgnoreFilePath);
