/**
 * 獲取靜態檔案條目
 *
 * 此模組提供獲取靜態檔案條目的便利函數。
 *
 * @module getStaticFile
 */
import { ICopyStaticFilesOptions, IStaticFilesMapArray } from './types';
import { parseStaticMap } from './parseStaticMap';
import { defaultCopyStaticFiles } from './const';
import { getRowOfStaticFilesMapArray } from './getRowOfStaticFilesMapArray';

/**
 * 根據檔案 ID 獲取靜態檔案條目
 *
 * 從檔案映射中根據給定的檔案 ID 檢索靜態檔案條目。
 *
 * @template K - 檔案 ID 類型
 *
 * @param file_id - 要查找的檔案 ID
 * @param options - 可選配置
 * @param options.file_map - 自訂檔案映射（預設為 defaultCopyStaticFiles）
 *
 * @returns 靜態檔案條目，如果未找到則返回 undefined
 *
 * @example
 * ```typescript
 * import { getStaticFile } from '@yarn-tool/static-file';
 *
 * // 從預設檔案映射獲取 .gitignore 條目
 * const entry = getStaticFile('.gitignore');
 * // 返回：['.gitignore', 'file/gitignore']
 *
 * // 從自訂檔案映射獲取條目
 * const customEntry = getStaticFile('README.md', {
 *   file_map: [
 *     ['README.md', 'file/README.md'],
 *     ['.gitignore', 'file/gitignore']
 *   ]
 * });
 * ```
 */
export function getStaticFile<K extends string>(file_id: K,
	options?: Pick<ICopyStaticFilesOptions<K>, 'file_map'>,
)
{
	return getRowOfStaticFilesMapArray(options?.file_map || defaultCopyStaticFiles, file_id)
}
