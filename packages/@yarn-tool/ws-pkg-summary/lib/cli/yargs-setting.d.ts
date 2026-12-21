import { Argv } from 'yargs';
import { IYargsSync, IUnpackYargsSync } from '@yarn-tool/types';
import { ITSOmitIndexSignatures } from 'ts-type';
/**
 * 最終 argv 型別：由 setupToYargs 的回傳型別推導，
 * 選項定義即為型別的產生處，增減選項時此型別隨之變動
 */
export type IWsPkgSummaryArgv = ITSOmitIndexSignatures<IUnpackYargsSync<ReturnType<typeof setupToYargs>>>;
/**
 * 各選項皆可省略的參數形態，供偵測層接收 cli 參數時使用
 */
export type IWsPkgSummaryArgvPartial = Partial<IWsPkgSummaryArgv>;
/**
 * 建立本 cli 的 help 呈現：指令名稱 (Script Name)、用法 (Usage)、
 * 範例 (Example) 與結語 (Epilogue)。
 *
 * 這些欄位描述的是單一 cli 的外觀；若寫在選項定義內，
 * 串接 setupToYargs 的其他 cli 也會被套用同一組名稱與範例，
 * 故獨立成函數、由入口自行決定是否套用。
 */
export declare function setupWsPkgSummaryUsage<T>(yargs: Argv<T>): Argv<T>;
/**
 * 定義本 cli 的選項 (Option)，回傳可繼續串接的 yargs 實例。
 *
 * 只承載選項，不設定指令名稱與用法等外觀欄位，
 * 使呼叫端可將其嵌入由其他 setupToYargs 組合出的更大的 cli
 */
export declare function setupToYargs<T>(yargs: Argv<T>): IYargsSync<Argv<T & {
    cwd: string;
} & {
    json: boolean;
} & {
    workspaces: boolean;
} & {
    cwdFirst: boolean;
} & {
    deep: number;
} & {
    maxResults: number;
} & {
    startFrom: number;
}>>;
