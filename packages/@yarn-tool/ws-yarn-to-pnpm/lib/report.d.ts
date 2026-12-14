import { IConversionPlan } from './types';
/**
 * 報告格式化選項
 */
export interface IFormatConversionOptions {
    /** 是否已寫入檔案 */
    applied: boolean;
    /** 寫入的檔案清單 */
    written: readonly string[];
    /** 是否逐筆列出自動改寫；預設只出模組統計與人工待辦 */
    verbose?: boolean;
}
/**
 * 產生文字報告：預設只出模組統計與人工待辦，`verbose` 才逐筆列出自動改寫
 *
 * @param plan - 轉換計畫
 * @param options - 報告格式化選項
 * @returns 報告文字
 */
export declare function formatConversionReport(plan: IConversionPlan, options: IFormatConversionOptions): string;
/**
 * 產生 JSON 報告，供腳本後續處理；不受 `verbose` 影響，一律完整輸出
 *
 * @param plan - 轉換計畫
 * @param options - 報告格式化選項
 * @returns JSON 文字
 */
export declare function formatConversionJson(plan: IConversionPlan, options: IFormatConversionOptions): string;
