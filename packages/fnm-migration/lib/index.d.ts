#!/usr/bin/env node
import { IFnmMigrationArgv } from './cli/yargs-setting';
/**
 * fnm 套件遷移 CLI：詢問版本A → 版本B 與要遷移的套件，
 * 再逐套件安裝到目標版本，結束前查核存在性與版本編號；
 * --dry-run 只列印安裝指令、--no-prompt 不詢問（缺必要參數即拋錯）、
 * --all 整批安裝
 *
 * @param argv - CLI 參數，已提供者略過對應詢問
 * @returns 結束碼：全部成功或未選擇為 0，偵測失敗或有安裝失敗為 1
 */
export declare function runFnmMigrationCli(argv: IFnmMigrationArgv): Promise<number>;
/**
 * 解析 CLI 參數並執行遷移流程
 *
 * @returns 結束碼
 */
export declare function _mainFnmMigrationCli(): Promise<number>;
/**
 * 以進程結束碼回傳執行結果；發生例外時印出並以 1 結束，
 * 供入口檔與 bin 直接呼叫
 */
export declare function _runFnmMigrationCliMain(): void;
export default _runFnmMigrationCliMain;
