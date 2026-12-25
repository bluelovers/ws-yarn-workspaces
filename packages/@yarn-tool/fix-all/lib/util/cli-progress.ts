/**
 * 進度顯示工具模組：建立 progress-estimator 實例，
 * 讓逐套件修復時能在終端顯示進度與預估時間
 */
import { ensureDirSync } from 'fs-extra';
import { join } from 'path';
// @ts-ignore
import progressEstimator from 'progress-estimator';
import { findPkgModuleCachePathCore, findPkgModulePathCore } from 'cache-path/lib/finder/findPkgModuleCachePath';

/**
 * 建立進度估計器
 *
 * 快取路徑放在套件自己的 node_modules 快取目錄下，避免污染專案原始碼；
 * 目錄可能不存在，故先以 ensureDirSync 建立
 *
 * @param root - 專案根目錄，用於推導快取路徑
 * @returns 已設定儲存位置的 progress-estimator 實例
 */
export function createProgressEstimator(root: string)
{
	const storagePath = join(findPkgModuleCachePathCore(root), '.progress-estimator');
	ensureDirSync(storagePath);
	return progressEstimator({
		/** All configuration keys are optional, but it's recommended to specify a storage location. */
		storagePath,
	});
}
