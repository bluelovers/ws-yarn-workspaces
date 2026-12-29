import type { IIgnoreFileHeaderDetector } from '../types';
import { lineIsBlank, lineIsComment } from '../line-token';

/**
 * 頂端連續註解區塊作為檔案抬頭 (file header) 的預設偵測器
 *
 * gitignore 類檔案慣例以頂端連續 `#` 註解作為抬頭：
 * 首個非註解行之前的內容抽出為 `header`、其餘行作為 `lines` 回傳；
 * 頂端沒有註解時回傳空 `header`，行陣列原樣保留。
 */
export const detectHeader: IIgnoreFileHeaderDetector = (lines) =>
{
	const _header: string[] = [];

	for (const line of lines)
	{
		if (!lineIsComment(line))
		{
			break;
		}

		_header.push(line);
	}

	return { header: _header, lines: lines.slice(_header.length) };
};

/**
 * 忽略開頭空行、且檔頭註解之後必須存在空行的進階檔案抬頭 (file header) 偵測器
 *
 * 與 {@link detectHeader} 的差異在兩條規則：
 * - 開頭的空行先行略過，抬頭可出現在前導空行之後，這些空行不留在回傳的 `lines`
 * - 註解區塊之後必須緊接空行才成立；緊接規則行或已到檔案結尾
 *   都視為不存在檔頭，回傳 `undefined`（行陣列原樣保留）
 *
 * 行分類沿用 {@link lineIsBlank} / {@link lineIsComment} 的單一判定來源。
 *
 * @param lines - 整份行陣列（偵測期間抬頭尚未抽出）
 * @returns 抬頭與修剪後的內文（自驗證空行起，含）；不回傳表示不存在檔頭
 */
export const detectHeaderAdvanced: IIgnoreFileHeaderDetector = (lines) =>
{
	let _index = 0;

	while (_index < lines.length && lineIsBlank(lines[_index]))
	{
		_index++;
	}

	const _header: string[] = [];

	while (_index < lines.length && lineIsComment(lines[_index]))
	{
		_header.push(lines[_index]);
		_index++;
	}

	if (!_header.length)
	{
		return;
	}

	if (_index >= lines.length || !lineIsBlank(lines[_index]))
	{
		return;
	}

	return { header: _header, lines: lines.slice(_index) };
};
