import type { IWsPkgSummaryArgvPartial } from './cli/yargs-setting';
import { IFileSamplingOptions, ILangFileDetectResult, IWsPkgSourceFileDetectResult, IWsPkgTestFileDetectResult, IWsPkgSummaryDetectResult } from './types';
/**
 * 偵測 API：常數與 Enum 於 const、型別於 types、glob 式於 glob-pattern、
 * 檔名拆解於 parse-file-name、判定與裁決於 resolve-file、取樣串流於 collect-file-samples，
 * 此處只保留 detect*。
 */
/**
 * 於指定套件根目錄 (Package Root) 取樣並判定測試檔命名慣例與是否存在。
 */
export declare function detectTestFileAt(root: string, options: IFileSamplingOptions): Promise<IWsPkgTestFileDetectResult>;
/**
 * 於指定套件根目錄 (Package Root) 取樣原始碼副檔名與檔案清單，判定邏輯與測試檔相同。
 */
export declare function detectSourceFileAt(root: string, options: IFileSamplingOptions): Promise<IWsPkgSourceFileDetectResult>;
/**
 * 於指定套件根目錄 (Package Root) 取樣一般語言／腳本檔案與語言專案設定檔 (Project Config)，
 * 依 EnumLangFileExt 宣告序分組回傳各語言取樣到的檔案；無則回傳空陣列。
 */
export declare function detectLangFileAt(root: string, options: IFileSamplingOptions): Promise<ILangFileDetectResult[]>;
/**
 * 偵測指定路徑所屬套件群組的測試檔（pattern 慣例、是否存在、檔案清單）
 * 與原始碼（副檔名、是否存在、檔案清單），連同輸入路徑與根目錄解析結果一併回傳。
 *
 * --cwd-first 直接以 cwd 為取樣邊界；
 * --workspaces 啟動且處於 workspace 時，由套件清單列出子套件並逐 pkg 獨立取樣；
 * 未啟動時只以最近的 package root 為邊界做單一目錄取樣。
 */
export declare function detectWsPkgTestFile(cwd: string, options?: IWsPkgSummaryArgvPartial, limit?: number): Promise<IWsPkgSummaryDetectResult>;
