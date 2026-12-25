/**
 * 重新映射靜態檔案映射陣列
 *
 * 此模組提供重新映射靜態檔案映射中目標檔案路徑的函數。
 *
 * @module reMapStaticFilesMapArray
 */
import { IStaticFiles, IStaticFilesKey, IStaticFilesMapArray, IStaticFilesMapArrayEntry } from './types';
import { parseStaticMap } from './parseStaticMap';
import { getRowOfStaticFilesMapArray } from './getRowOfStaticFilesMapArray';
import { replaceTargetOfStaticFilesMapArrayEntry } from './replaceTargetOfStaticFilesMapArrayEntry';
import { array_unique_overwrite } from 'array-hyper-unique';

/**
 * 使用新目標路徑重新映射靜態檔案映射陣列
 *
 * 根據提供的映射關係，通過替換目標檔案路徑來創建新的靜態檔案映射陣列。
 *
 * 當您想將同一個靜態檔案複製到不同的目標位置時，這非常有用。
 *
 * @template T - 來源靜態檔案映射類型
 * @template N - 新目標檔案路徑類型
 *
 * @param file_map - 來源靜態檔案映射
 * @param replaceMap - 將新路徑映射到舊路徑的記錄
 *
 * @returns 重新映射條目的新靜態檔案映射陣列
 *
 * @example
 * ```typescript
 * import { reMapStaticFilesMapArray } from '@yarn-tool/static-file';
 * import { defaultCopyStaticFiles } from '@yarn-tool/static-file/lib/const';
 *
 * // 將 tsconfig.json.tpl 重新映射為 tsconfig.json
 * const remapped = reMapStaticFilesMapArray(defaultCopyStaticFiles, {
 *   'tsconfig.json': 'tsconfig.json.tpl'
 * });
 * // 結果將包含 'tsconfig.json' 的條目，而不是 'tsconfig.json.tpl'
 * ```
 */
export function reMapStaticFilesMapArray<T extends IStaticFiles<string>, N extends string>(file_map: T,
	replaceMap: Record<N, IStaticFilesKey<T>>,
)
{
	/**
	 * 解析來源檔案映射
	 *
	 * 先正規化成陣列，之後才能依 key 查找並重複合成
	 */
	const ls = parseStaticMap(file_map);

	/**
	 * 逐筆處理替換映射：把「新路徑 → 舊路徑」轉成新的條目
	 */
	const arr = (Object.entries(replaceMap) as [N, IStaticFilesKey<T>][])
		.reduce((arr, [targetNew, targetOld]) =>
		{

			/**
			 * 查找原始條目
			 */
			let old = getRowOfStaticFilesMapArray(ls, targetOld)

			/**
			 * 原始條目不存在時略過（例如清單中沒有該檔案），避免產生無來源的條目
			 */
			if (old?.length)
			{
				arr.push(replaceTargetOfStaticFilesMapArrayEntry(old, targetNew))
			}

			return arr
		}, [] as IStaticFilesMapArray<N>)
	;

	/**
	 * 合併重新映射的條目與原始條目並移除重複項
	 *
	 * 重新映射的條目排在原始條目之前，去重結果決定同鍵條目的保留者
	 */
	return array_unique_overwrite(arr.concat(ls as any), {
		removeFromFirst: true,
		checker: (a, b) => a[0] === b[0],
	}) as IStaticFilesMapArray<IStaticFilesKey<T> | N>
}
