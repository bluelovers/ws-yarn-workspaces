import { IWsPkgTestFileDetectPkgResult } from '../detect-test-file';
/**
 * 將逐 pkg 偵測結果排為人可讀的 CLI 報告：
 * 頂部標註取樣聲明，各節之間以空行分隔。
 */
export declare function formatWsPkgTestFileResult(results: readonly IWsPkgTestFileDetectPkgResult[]): string;
