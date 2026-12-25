/**
 * 替換靜態檔案映射陣列條目的目標
 *
 * 此模組提供替換條目中目標檔案路徑的函數。
 *
 * @module replaceTargetOfStaticFilesMapArrayEntry
 */
import { IStaticFilesMapArrayEntry } from './types';

/**
 * 替換靜態檔案映射條目中的目標檔案路徑
 *
 * 創建一個具有相同來源檔案但不同目標檔案路徑的新條目。
 *
 * @template K - 新目標檔案路徑類型
 *
 * @param entry - 原始條目
 * @param targetFile - 新目標檔案路徑
 *
 * @returns 替換目標檔案路徑後的新條目
 *
 * @example
 * ```typescript
 * import { replaceTargetOfStaticFilesMapArrayEntry } from '@yarn-tool/static-file';
 *
 * // 替換目標檔案路徑
 * const original = ['tsconfig.json.tpl', 'file/tsconfig.json.tpl', 'tsconfig.json'];
 * const newEntry = replaceTargetOfStaticFilesMapArrayEntry(original, 'tsconfig.json');
 * // 返回：['tsconfig.json', 'file/tsconfig.json.tpl', 'tsconfig.json']
 * ```
 */
export function replaceTargetOfStaticFilesMapArrayEntry<K extends string>(entry: IStaticFilesMapArrayEntry<string>, targetFile: K)
{
	return [targetFile, ...entry.slice(1)] as IStaticFilesMapArrayEntry<K>
}
