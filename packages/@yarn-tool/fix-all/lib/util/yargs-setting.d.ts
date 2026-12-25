/**
 * yargs 選項設定模組：將 npmAutoFixAll 的選項註冊到 yargs，
 * 讓 CLI 與程式化 API 共用同一組選項名稱與別名
 */
import { Argv } from 'yargs';
import { IYargsSync } from '@yarn-tool/types';
import { EnumMergeIgnoreFilesDirection } from '@yarn-tool/static-file/lib/types';
/**
 * 註冊自動修復相關的 yargs 選項
 *
 * 選項定義與 INpmAutoFixAll 介面一一對應；
 * 別名（-O / -S）讓 CLI 操作更簡短，同時保留完整名稱以利閱讀指令歷程
 *
 * @param yargs - 要擴充的 yargs 實例
 * @returns 帶有選項定義的 yargs 實例（以 IYargsSync 型別回傳）
 */
export declare function setupToYargs<T>(yargs: Argv<T>): IYargsSync<Argv<T & {
    overwriteHostedGitInfo: boolean;
} & {
    branch: string;
} & {
    resetStaticFiles: boolean;
} & {
    addStaticFiles: boolean;
} & {
    noStaticFiles: boolean;
} & {
    noMergeIgnoreFiles: boolean;
} & {
    mergeIgnoreFilesDirection: EnumMergeIgnoreFilesDirection;
} & {
    noFillScripts: boolean;
}>>;
