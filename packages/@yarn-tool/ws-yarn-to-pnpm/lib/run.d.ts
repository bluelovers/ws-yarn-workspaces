import { IConversionInput, IConversionPlan } from './types';
import { IConversionIO } from './io';
/**
 * 收集轉換目標的函式
 */
type IConversionCollector = (root: string, io: IConversionIO, hasWorkspace: boolean) => IConversionInput[];
/**
 * 轉換執行選項
 */
export interface IRunConversionOptions {
    /** 起始目錄，預設為目前目錄 */
    cwd?: string;
    /** 是否寫入安全改寫，預設只回報 */
    write?: boolean;
    /** 檔案系統存取，測試時可替換 */
    io?: IConversionIO;
    /** 目標收集方式，測試時可替換 */
    collect?: IConversionCollector;
}
/**
 * 轉換執行結果
 */
export interface IRunConversionResult {
    /** 轉換計畫 */
    plan: IConversionPlan;
    /** 寫入的檔案清單，未寫入時為空 */
    written: string[];
    /** workspace 根目錄 */
    root: string;
}
/**
 * 執行一次轉換：收集目標 → 建立計畫 → 依選項寫入
 *
 * @param options - 執行選項
 * @returns 執行結果
 */
export declare function runConversion(options?: IRunConversionOptions): IRunConversionResult;
export {};
