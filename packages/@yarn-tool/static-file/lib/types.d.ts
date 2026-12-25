import { defaultCopyStaticFiles, defaultCopyStaticFilesRootOnly } from './const';
import type { IgnoreFile } from '@yarn-tool/ignore/lib/IgnoreFile';
import type { ITSPickPartialAndRequiredOther } from 'ts-type';
/**
 * 既有 ignore 檔案的快照
 *
 * 以相對目標路徑（如 `.gitignore`）為鍵，保存 reset 前讀取到的內容。
 *
 * @see _readIgnoreFilesSnapshot
 * @see mergeIgnoreFiles
 */
export type IIgnoreFilesSnapshot = Map<string, IgnoreFile>;
/**
 * ignore 檔案的合併方向 (Merge Direction)
 *
 * 決定重複規則由哪一方勝出；ignore 規則以排在後方者優先（輸出前的去重對重複規則只保留最後一筆）。
 * 成員以「勝出方」命名——名稱即重複規則的優先來源，不以先後位置暗示優先權，
 * 避免 FIRST 被誤讀為優先（實際上排在前方者會被後方蓋掉）。
 *
 * @see mergeIgnoreFiles
 */
export declare enum EnumMergeIgnoreFilesDirection {
    /**
     * 重複規則以既有規則 (Snapshot) 為準（預設）
     *
     * 既有規則排在後方勝出，維持舊規則優先的行為。
     */
    PREFER_SNAPSHOT = "prefer-snapshot",
    /**
     * 重複規則以樣板規則 (Template) 為準
     *
     * 樣板規則排在後方勝出，重複規則由樣板覆寫。
     */
    PREFER_TEMPLATE = "prefer-template"
}
/**
 * 靜態檔案 ID 類型
 *
 * 從靜態檔案映射陣列中提取所有可能的檔案 ID 聯合類型。
 */
export type IStaticFilesID<T = typeof defaultCopyStaticFiles & typeof defaultCopyStaticFilesRootOnly> = T extends ({
    [n: number]: IStaticFilesMapArrayEntry<infer U>;
} | {
    readonly [n: number]: IStaticFilesMapArrayEntry<infer U>;
}) ? U : never;
/**
 * 靜態檔案映射陣列條目類型
 *
 * 表示靜態檔案映射陣列中的單個條目。
 *
 * @template K - 目標檔案路徑類型
 *
 * @param targetFile - 要複製到的目標檔案路徑
 * @param staticFile - 來源靜態檔案路徑
 * @param detectFile - 可選的檢測檔案路徑，用於判斷目標是否已存在
 */
export type IStaticFilesMapArrayEntry<K extends string> = [
    targetFile: K,
    staticFile: string,
    detectFile?: string
];
/**
 * 靜態檔案映射記錄類型
 *
 * 將目標檔案路徑映射到來源檔案路徑的記錄類型。
 *
 * @template K - 目標檔案路徑類型
 */
export type IStaticFilesMapRecord<K extends string> = {
    [P in K]: string;
};
/**
 * 靜態檔案映射陣列類型
 *
 * 靜態檔案映射條目的陣列。
 *
 * @template K - 目標檔案路徑類型
 */
export type IStaticFilesMapArray<K extends string> = IStaticFilesMapArrayEntry<K>[];
/**
 * 靜態檔案映射類型
 *
 * 可以是條目陣列或記錄映射。
 *
 * @template K - 目標檔案路徑類型
 */
export type IStaticFiles<K extends string> = IStaticFilesMapArray<K> | IStaticFilesMapRecord<K>;
/**
 * 複製靜態檔案的基本選項
 *
 * @template K - 目標檔案路徑類型
 *
 * @property cwd - 當前工作目錄
 * @property staticRoot - 靜態檔案的根目錄
 * @property overwrite - 是否覆蓋已存在的檔案
 */
export interface ICopyStaticFilesOptionsBase<K extends string = string> {
    cwd: string;
    staticRoot?: string;
    overwrite?: boolean;
}
/**
 * 複製靜態檔案的選項
 *
 * 擴展基本選項，加入檔案映射配置。
 *
 * @template K - 目標檔案路徑類型
 *
 * @property file_map - 自訂檔案映射配置
 */
export interface ICopyStaticFilesOptions<K extends string = string> extends ICopyStaticFilesOptionsBase<K> {
    file_map?: IStaticFiles<K>;
    /**
     * reset 前建立的既有 ignore 檔快照
     *
     * 提供時會在複製完成後自動合併 ignore 檔案；未提供則不做任何合併。
     *
     * @see mergeIgnoreFiles
     */
    ignoreFilesSnapshot?: IIgnoreFilesSnapshot;
    /**
     * ignore 檔案的合併方向 (Merge Direction)
     *
     * 未提供時為 EnumMergeIgnoreFilesDirection.PREFER_SNAPSHOT（重複規則由既有規則勝出，預設）；
     * 設為 EnumMergeIgnoreFilesDirection.PREFER_TEMPLATE 則重複規則由樣板規則勝出。
     *
     * @see EnumMergeIgnoreFilesDirection
     * @see mergeIgnoreFiles
     */
    mergeIgnoreFilesDirection?: EnumMergeIgnoreFilesDirection;
}
export interface ICopyStaticFilesOptionsRuntime<K extends string = string> extends Omit<ITSPickPartialAndRequiredOther<ICopyStaticFilesOptions<K>, 'ignoreFilesSnapshot' | 'mergeIgnoreFilesDirection'>, 'file_map'> {
    file_map: IStaticFilesMapArray<K>;
}
/**
 * 單個靜態檔案條目的執行期複製資訊
 *
 * 由 _copyStaticFilesEntryCore 解析產生；條目被 detectFile 跳過時該函式回傳 undefined，不會產生此物件。
 *
 * @template K - 目標檔案路徑類型
 *
 * @see _copyStaticFilesEntryCore
 */
export interface IStaticFilesEntryRuntime<K extends string = string> {
    /** 目標檔案路徑（相對於 cwd） */
    readonly targetFile: K;
    /** 來源靜態檔案路徑（相對於 staticRoot） */
    readonly staticFile: string;
    /** 以 cwd 為基準解析出的目標檔案完整路徑 */
    readonly targetFileFull: string;
    /** 以 staticRoot 為基準解析出的來源檔案完整路徑 */
    readonly staticFileFull: string;
    /** 是否覆蓋已存在的檔案，未指定選項時為 false */
    readonly overwrite: boolean;
}
/**
 * 靜態檔案清單產生器的產出項目
 *
 * 包含條目、其執行期複製資訊，以及由呼叫端決定是否執行的複製動作。
 *
 * @template K - 目標檔案路徑類型
 *
 * @see _copyStaticFilesCoreListGenerator
 */
export interface IStaticFilesEntryGeneratorItem<K extends string = string> {
    /** 靜態檔案條目 */
    entry: IStaticFilesMapArrayEntry<K>;
    /** 執行期複製資訊 */
    runtime: IStaticFilesEntryRuntime<K>;
    /** 執行實際複製；不呼叫即不寫入任何檔案 */
    copy(): void;
}
/**
 * 從靜態檔案映射中提取鍵類型
 *
 * 工具類型，用於從各種靜態檔案映射格式中提取目標檔案路徑的聯合類型。
 *
 * @template T - 靜態檔案映射類型
 */
export type IStaticFilesKey<T extends IStaticFiles<string> | readonly any[]> = T extends IStaticFilesMapArray<infer K> ? K : T extends readonly IStaticFilesMapArrayEntry<infer K>[] ? K : T extends IStaticFilesMapRecord<infer K> ? K : _Key<T>;
/**
 * 內部鍵提取類型
 * @internal
 */
export type _Key<T> = T extends readonly (infer U)[] | (infer U)[] ? (U extends [infer K, string, string] | readonly [infer K, string, string] ? K : never) : never;
