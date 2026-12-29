import type { IIgnoreFileHeaderDetector } from '../types';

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
		if (!line.startsWith('#'))
		{
			break;
		}

		_header.push(line);
	}

	return { header: _header, lines: lines.slice(_header.length) };
};
