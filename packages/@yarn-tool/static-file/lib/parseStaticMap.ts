/**
 * 解析靜態檔案映射
 *
 * 此模組提供將不同靜態檔案映射格式解析為統一陣列格式的函數。
 *
 * @module parseStaticMap
 */
import {
	IStaticFiles,
	IStaticFilesID,
	IStaticFilesMapArray,
	IStaticFilesMapRecord,
	IStaticFilesMapArrayEntry,
} from './types';

/**
 * 從陣列格式解析靜態檔案映射
 *
 * 將基於陣列的檔案映射轉換為標準化陣列格式。
 *
 * @template K - 目標檔案路徑類型
 * @param file_map - 基於陣列的檔案映射
 * @returns 標準化的檔案映射條目陣列
 */
export function parseStaticMap<K extends string>(file_map: IStaticFilesMapArray<K>): IStaticFilesMapArray<K | IStaticFilesID>

/**
 * 從記錄格式解析靜態檔案映射
 *
 * 將基於記錄的檔案映射轉換為標準化陣列格式。
 *
 * @template K - 目標檔案路徑類型
 * @param file_map - 基於記錄的檔案映射
 * @returns 標準化的檔案映射條目陣列
 */
export function parseStaticMap<K extends string>(file_map: IStaticFilesMapRecord<K>): IStaticFilesMapArray<K | IStaticFilesID>

/**
 * 從任何支援的格式解析靜態檔案映射
 *
 * 處理陣列和記錄格式的統一函數。
 *
 * @template K - 目標檔案路徑類型
 * @param file_map - 任何支援格式的檔案映射
 * @returns 標準化的檔案映射條目陣列
 */
export function parseStaticMap<K extends string>(file_map: IStaticFiles<K>): IStaticFilesMapArray<K | IStaticFilesID>

/**
 * parseStaticMap 的實現
 * @internal
 */
export function parseStaticMap<K extends string>(file_map: IStaticFiles<K>): IStaticFilesMapArray<K | IStaticFilesID>
{
	let ls: IStaticFilesMapArray<K>;

	/**
	 * 陣列格式直接取值即可（索引即為順序）
	 */
	if (Array.isArray(file_map))
	{
		ls = Object.values(file_map)
	}
	/**
	 * 記錄 (Record) 格式轉成 [key, value] 條目，
	 * 與陣列格式共用後續的過濾邏輯
	 */
	else
	{
		// @ts-ignore
		ls = Object.entries(file_map)
	}

	/**
	 * 過濾無效條目：缺值或長度不足的條目無法還原成 [target, source]，
	 * 若放行會在複製階段造成難以理解的錯誤
	 */
	return ls.filter(v => v && Array.isArray(v) && v.length > 1);
}
