/**
 * pkg 的 scripts 與 bin 摘要：欄位取自 package.json，
 * 無效項目（dummy 指令、echo、空值）已排除。
 */
export interface IPkgCliEntry {
    /**
     * 通過白名單與成對優先序的 script 名稱與指令
     */
    scripts: [string, string][];
    /**
     * bin 名稱與路徑
     */
    bin: [string, string][];
}
/**
 * 讀取指定套件的 package.json（路徑取自 manifestLocation），取出 CLI 報告要用的 scripts 與 bin；
 * 未取得 manifest 路徑或檔案無法讀取時視為沒有該等欄位。
 */
export declare function readPkgCliEntry(manifestLocation: string | null): IPkgCliEntry;
