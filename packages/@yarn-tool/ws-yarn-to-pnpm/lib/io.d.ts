import { IConversionInput } from './types';
/**
 * 檔案系統存取介面，測試時可替換成記憶體實作
 */
export interface IConversionIO {
    /** 檔案是否存在 */
    exists(file: string): boolean;
    /** 讀取純文字檔案內容 */
    readFile(file: string): string;
    /** 寫入純文字檔案 */
    writeFile(file: string, content: string): void;
    /** 寫入 JSON 設定檔，縮排與檔尾換行交給 writePackageJSONSync */
    writeJson(file: string, data: unknown): void;
}
/**
 * 以 node:fs 與 writePackageJSONSync 實作的預設存取介面
 */
export declare const nodeConversionIO: IConversionIO;
/**
 * CI 工作流程的搜尋模式
 */
export declare const WORKFLOW_GLOB = ".github/workflows/**/*.{yml,yaml}";
/**
 * 收集 workspace 內的轉換目標：根目錄設定、workspace 成員與 CI 工作流程。
 * JSON 設定檔以 PackageJsonLoader 讀成資料，工作流程保留原始字串
 *
 * @param root - workspace 根目錄
 * @param io - 檔案系統存取
 * @param hasWorkspace - 根目錄是否為 workspace
 * @returns 待轉換的檔案內容
 */
export declare function collectConversionInputs(root: string, io: IConversionIO, hasWorkspace: boolean): IConversionInput[];
