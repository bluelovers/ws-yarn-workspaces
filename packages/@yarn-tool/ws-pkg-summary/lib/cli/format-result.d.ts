import { IWsPkgSummaryDetectResult } from '../types';
/**
 * 將偵測回傳排為人可讀的 CLI 報告：
 * 頂部標註取樣聲明，輸入路徑與根目錄不同時加註 cwd，
 * 並列出已解析出的 workspace 根目錄與套件根目錄（不存在者略過），
 * 結尾標註回傳範圍，有結果因視窗未回傳時提示下一段的 --start-from
 * 與一次取得剩餘全部的 --max-results，未展開 workspace 時提示可用 --workspaces；
 * 各節之間以空行分隔。
 */
export declare function formatWsPkgTestFileResult(result: IWsPkgSummaryDetectResult): string;
