import type { IFindRootReturnType } from '@yarn-tool/find-root';
import { Entry, type Options as IFastGlobOptions } from 'fast-glob';
import { ITSRecordWithNullFrom } from 'ts-type';
import { EnumFileExt, EnumLangFileExt, EnumTestFileConfig, EnumTestFilePattern } from './const';
import { IListableRow } from 'ws-pkg-list/lib/types';
/**
 * 副檔名 (Extension)：搜尋條件預期者收斂為 EnumFileExt 以保留自動完成提示，
 * 未知副檔名則維持任意 string。
 */
export type IFileExt = EnumFileExt | (string & {});
/**
 * 檔名解析結果的共同組成。
 */
export interface IFileNameParts {
    /**
     * 副檔名（含前導點，如 .ts；宣告檔為 .d.ts）
     */
    ext: IFileExt;
}
/**
 * 單筆取樣：glob 命中 (Entry) 與其解析結果。
 */
export interface IFileSample<T> {
    entry: Entry;
    value: T;
}
/**
 * 自取樣串流拉取單筆的結果。
 */
export interface IPullSampleResult<T> {
    /**
     * 有效樣本；串流已耗盡，或 stop() 命中而無樣本時為 null
     */
    sample: IFileSample<T> | null;
    /**
     * 串流是否已耗盡
     */
    done: boolean;
}
/**
 * 單一測試檔拆解出的命名組成。
 */
export interface ITestFileNaming extends IFileNameParts {
    /**
     * 命名慣例：中綴 (Infix) pattern 慣例，或測試設定檔 (Test Config) 的完整 basename
     */
    pattern: EnumTestFilePattern | EnumTestFileConfig;
}
export interface IWsPkgSourceFileDetectResult extends ITSRecordWithNullFrom<IFileNameParts> {
    /**
     * 是否存在原始檔
     */
    exists: boolean;
    /**
     * 命中的原始檔相對路徑（相對於該次取樣根目錄，最多 WS_PKG_FILE_SEARCH_LIMIT 筆）
     */
    files: string[];
}
export interface IWsPkgTestFileDetectResult extends IWsPkgSourceFileDetectResult {
    /**
     * 取樣中偵測到的命名慣例（中綴 pattern 慣例依 EnumTestFilePattern 宣告序、
     * 測試設定檔依 EnumTestFileConfig 宣告序去重排列），無測試檔時為空陣列
     */
    patterns: ITestFileNaming['pattern'][];
}
/**
 * 單一語言的偵測結果：副檔名與取樣到的該語言檔案。
 */
export interface ILangFileDetectResult {
    /**
     * 語言副檔名
     */
    ext: EnumLangFileExt;
    /**
     * 該語言在取樣內的檔案路徑
     */
    files: string[];
}
export interface IWsPkgTestFileDetectPkgResult extends ITSRecordWithNullFrom<Pick<IListableRow, 'name' | 'manifestLocation'>> {
    /**
     * 該結果的取樣根目錄：workspace 分組時為該 pkg 目錄，
     * 單一路徑取樣時為實際取樣邊界（--cwd-first 為 cwd、否則為最近套件或專案根目錄），
     * 故不保證為 pkg root；套件與專案根目錄見回傳頂層的 rootData
     */
    root: string;
    /**
     * 測試檔偵測結果
     */
    test: IWsPkgTestFileDetectResult;
    /**
     * 原始碼偵測結果
     */
    source: IWsPkgSourceFileDetectResult;
    /**
     * 取樣中偵測到的一般語言檔案，依 EnumLangFileExt 宣告序分組，無則為空陣列
     */
    languages: ILangFileDetectResult[];
}
/**
 * 偵測回傳：輸入路徑、根目錄解析結果與逐 pkg 偵測結果。
 */
export interface IWsPkgSummaryDetectResult {
    /**
     * 本次取樣的輸入路徑 (Cwd)，以 upath2 正規化為正斜線風格
     */
    cwd: string;
    /**
     * 取樣邊界：workspace 分組時為 workspace 根目錄，
     * 單一路徑取樣時為實際取樣邊界（--cwd-first 為 cwd、否則為最近套件或專案根目錄）
     */
    root: string;
    /**
     * findRootLazy 解析出的根目錄資料；向上找不到可辨識的根目錄時為 null
     */
    rootData: IFindRootReturnType | null;
    /**
     * 是否以 --workspaces 展開套件清單取樣
     */
    workspaces: boolean;
    /**
     * 套件清單視窗的起始序號 (Start From)，取自 --start-from
     */
    startFrom: number;
    /**
     * 視窗展開前的清單總筆數：workspace 分組為套件清單筆數，單一目錄取樣為 1 筆
     */
    total: number;
    /**
     * 本次實際回傳的筆數，即 results 的長度
     */
    count: number;
    /**
     * 是否有結果因視窗而未被回傳
     */
    truncated: boolean;
    /**
     * 逐 pkg 的偵測結果
     */
    results: IWsPkgTestFileDetectPkgResult[];
}
/**
 * 取樣用 glob 式組 (Glob Pattern Set)：純 .ts 段與其餘段分開宣告，
 * 使取樣得以先掃純 .ts、之後才掃其餘；宣告檔 (.d.ts) 屬其餘段。
 */
export interface IFileGlobPatterns {
    /**
     * 僅命中純 .ts 的式；取樣優先段與接力段使用，
     * 命中的宣告檔由呼叫端跳過
     */
    ts: string;
    /**
     * 其餘段式：涵蓋完整式扣除純 .ts 後的所有命中，宣告檔 .d.ts 在內
     */
    other: string[];
}
/**
 * 取樣旋鈕：樣本上限，以及須賦予 fast-glob Options 的欄位；
 * 後者以 Pick 自 fast-glob 的 Options 導出，使其語意與型別隨該套件同步；
 * 新增旋鈕時擴充此型別即可，不再增加位置參數。
 */
export interface IFileSamplingOptions extends Pick<IFastGlobOptions, 'deep'> {
    /**
     * 樣本數量上限
     */
    limit: number;
}
/**
 * 取樣呼叫的完整參數：取樣旋鈕加上取樣目標與解析策略。
 */
export interface ICollectFileSamplesOptions<T extends IFileNameParts> extends IFileSamplingOptions {
    /**
     * 取樣根目錄
     */
    root: string;
    /**
     * 取樣用 glob 式組
     */
    patterns: IFileGlobPatterns;
    /**
     * 排除的路徑
     */
    ignore: readonly string[];
    /**
     * 命中解析器；回傳 null 表示該筆不採計
     */
    parse: (entry: Entry) => T | null;
}
/**
 * 單一式取樣的參數：與分段取樣共用旋鈕與解析策略，
 * 差別在只需一組 glob 式（可為多式，如語言副檔名式加專案設定檔式），無分段優先序。
 */
export type ISinglePatternSampleOptions<T extends IFileNameParts> = Omit<ICollectFileSamplesOptions<T>, 'patterns'> & {
    pattern: string | string[];
};
