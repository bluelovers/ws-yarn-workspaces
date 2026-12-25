import progressEstimator from 'progress-estimator';
/**
 * 建立進度估計器
 *
 * 快取路徑放在套件自己的 node_modules 快取目錄下，避免污染專案原始碼；
 * 目錄可能不存在，故先以 ensureDirSync 建立
 *
 * @param root - 專案根目錄，用於推導快取路徑
 * @returns 已設定儲存位置的 progress-estimator 實例
 */
export declare function createProgressEstimator(root: string): progressEstimator.ProgressEstimator;
