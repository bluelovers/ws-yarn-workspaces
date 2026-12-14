import { IConversionFinding, IConversionInput, IConversionPlan } from './types';
/**
 * 依輸入內容建立轉換計畫，純計算不碰檔案系統
 *
 * @param root - workspace 根目錄
 * @param inputs - 待轉換的檔案內容
 * @returns 轉換計畫
 */
export declare function buildConversionPlan(root: string, inputs: readonly IConversionInput[]): IConversionPlan;
/**
 * 攤平計畫中的所有發現
 *
 * @param plan - 轉換計畫
 * @returns 發現清單
 */
export declare function listConversionFindings(plan: IConversionPlan): IConversionFinding[];
