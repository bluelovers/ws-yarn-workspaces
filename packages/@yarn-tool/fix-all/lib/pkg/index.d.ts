/**
 * package.json 自動修復處理模組：處理 workspace 中每個套件的迭代與修復
 */
import { IOptionsPkgListable } from 'ws-pkg-list';
import { IFindRootReturnType } from '@yarn-tool/find-root';
import { AggregateErrorExtra } from 'lazy-aggregate-error';
import Bluebird from 'bluebird';
import { IFillPkgHostedInfoOptions } from '@yarn-tool/pkg-hosted-info';
import { ITSPickExtra } from 'ts-type/lib/type/record';
import { ICacheInput } from '@yarn-tool/fix-ws-versions';
import { INpmAutoFixAll } from '../../index';
/**
 * 處理套件列表項目的 handler 函數
 *
 * @param {string} cwd - 當前工作目錄
 * @param {Parameters<IOptionsPkgListable["handler"]>} argv - handler 參數
 * @returns {object} 處理後的項目物件
 */
export declare function _handler(cwd: string, ...argv: Parameters<IOptionsPkgListable["handler"]>): {
    pkg: import("@ts-type/package-dts").IPackageJson<unknown>;
    manifestLocation: string;
    name: string;
    version: string;
    private: boolean;
    location: string;
    prefix: string;
};
/** _handler 返回的項目類型 */
export type IEntry = ReturnType<typeof _handler>;
/**
 * 執行每個套件修復的選項
 *
 * 繼承自 IFillPkgHostedInfoOptions 和 INpmAutoFixAll 的必要屬性
 *
 * @extends {ITSRequiredPick<IFillPkgHostedInfoOptions & INpmAutoFixAll, ...>}
 */
export interface IOptionsRunEachPackages extends ITSPickExtra<IFillPkgHostedInfoOptions & INpmAutoFixAll, 'overwriteHostedGitInfo' | 'branch' | 'rootData' | 'hostedGitInfo' | 'resetStaticFiles' | 'addStaticFiles' | 'noStaticFiles' | 'noMergeIgnoreFiles' | 'mergeIgnoreFilesDirection' | 'noFillScripts'> {
}
/**
 * 執行單一套件修復的核心函數
 *
 * 此函數負責對單一套件執行完整的修復流程，包括：
 * 1. 重置靜態檔案（如啟用）
 * 2. 複製靜態檔案到套件目錄（依 addStaticFiles / noStaticFiles / resetStaticFiles 判定）
 * 3. 驗證套件匯出
 * 4. 填充託管 git 資訊
 * 5. 修復 tsdx 套件（如適用）
 * 6. 修復依賴版本
 * 7. 標準化依賴值
 * 8. 設定預設腳本
 * 9. 排序並寫入 package.json
 *
 * @param {IEntry} row - 套件項目資料
 * @param {IOptionsRunEachPackages} options - 修復操作的選項
 * @param {ICacheInput<IEntry>} cache - 依賴版本修復的快取
 * @param {AggregateErrorExtra} err - 錯誤聚合器
 */
export declare function _runFixPackagesCore(row: IEntry, options: IOptionsRunEachPackages, cache: ICacheInput<IEntry>, err: AggregateErrorExtra): void;
/**
 * 非同步執行每個套件的修復操作
 *
 * 對每個套件執行以下操作：
 * 1. 驗證套件匯出
 * 2. 填充託管 git 資訊
 * 3. 修復 tsdx 套件（如適用）
 * 4. 修復依賴版本
 * 5. 標準化依賴值
 * 6. 設定預設腳本
 * 7. 排序並寫入 package.json
 *
 * @param {IEntry[]} list - 套件項目列表
 * @param {IOptionsRunEachPackages} options - 修復操作的選項
 * @returns {Bluebird<void>} Promise 物件
 */
export declare function _runEachPackagesAsync(list: IEntry[], options: IOptionsRunEachPackages): Bluebird<void[]>;
/**
 * 從根資料初始化套件列表
 *
 * 根據 workspace 或單一套件模式返回要處理的套件列表
 *
 * @param {Pick<IFindRootReturnType, 'root' | 'hasWorkspace'>} rootData - 根資料物件
 * @returns {IEntry[]} 套件項目列表
 */
export declare function _initPkgListableByRootData(rootData: Pick<IFindRootReturnType, 'root' | 'hasWorkspace'>): {
    pkg: import("@ts-type/package-dts").IPackageJson<unknown>;
    manifestLocation: string;
    name: string;
    version: string;
    private: boolean;
    location: string;
    prefix: string;
}[];
