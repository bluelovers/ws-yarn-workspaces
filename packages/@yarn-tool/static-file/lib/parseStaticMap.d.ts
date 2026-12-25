/**
 * 解析靜態檔案映射
 *
 * 此模組提供將不同靜態檔案映射格式解析為統一陣列格式的函數。
 *
 * @module parseStaticMap
 */
import { IStaticFiles, IStaticFilesID, IStaticFilesMapArray, IStaticFilesMapRecord } from './types';
/**
 * 從陣列格式解析靜態檔案映射
 *
 * 將基於陣列的檔案映射轉換為標準化陣列格式。
 *
 * @template K - 目標檔案路徑類型
 * @param file_map - 基於陣列的檔案映射
 * @returns 標準化的檔案映射條目陣列
 */
export declare function parseStaticMap<K extends string>(file_map: IStaticFilesMapArray<K>): IStaticFilesMapArray<K | IStaticFilesID>;
/**
 * 從記錄格式解析靜態檔案映射
 *
 * 將基於記錄的檔案映射轉換為標準化陣列格式。
 *
 * @template K - 目標檔案路徑類型
 * @param file_map - 基於記錄的檔案映射
 * @returns 標準化的檔案映射條目陣列
 */
export declare function parseStaticMap<K extends string>(file_map: IStaticFilesMapRecord<K>): IStaticFilesMapArray<K | IStaticFilesID>;
/**
 * 從任何支援的格式解析靜態檔案映射
 *
 * 處理陣列和記錄格式的統一函數。
 *
 * @template K - 目標檔案路徑類型
 * @param file_map - 任何支援格式的檔案映射
 * @returns 標準化的檔案映射條目陣列
 */
export declare function parseStaticMap<K extends string>(file_map: IStaticFiles<K>): IStaticFilesMapArray<K | IStaticFilesID>;
