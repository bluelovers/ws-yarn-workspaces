/**
 * package.json scripts 自動設定模組
 *
 * 依 rootData 表達的專案角色（根目錄 / workspace / 一般套件）套用對應的預設腳本與修復規則，
 * 作為各初始化與修復流程取得 scripts 預設值的統一入口
 */
import { IPackageJson } from '@ts-type/package-dts/package-json';
import { IFindRootReturnType } from '@yarn-tool/find-root';
import { EnumScriptsEntry } from './scripts';
/** 已初始化的 scripts 物件型別 */
type IScripts = NonNullable<IPackageJson['scripts']>;
/** 預設腳本補齊的選項 */
export interface IFillScriptsOptions {
    /** 跳過預設腳本補齊，僅確保 scripts 物件存在 */
    noFillScripts?: boolean;
}
/**
 * 移除「未指定測試」的佔位 test 腳本
 *
 * 佔位訊息代表測試尚未設定，留著會掩蓋後續補上的真實測試腳本
 *
 * @param scripts - package.json 的 scripts 欄位
 * @returns 原地修改後的 scripts
 */
export declare function removeNoTestSpecifiedScript(scripts: IPackageJson['scripts']): {
    [k: string]: string;
    lint?: string;
    prepublish?: string;
    prepare?: string;
    prepublishOnly?: string;
    prepack?: string;
    postpack?: string;
    publish?: string;
    postpublish?: import("@ts-type/package-dts/types/package.json").ScriptsPublishAfter;
    preinstall?: string;
    install?: import("@ts-type/package-dts/types/package.json").ScriptsInstallAfter;
    postinstall?: import("@ts-type/package-dts/types/package.json").ScriptsInstallAfter;
    preuninstall?: import("@ts-type/package-dts/types/package.json").ScriptsUninstallBefore;
    uninstall?: import("@ts-type/package-dts/types/package.json").ScriptsUninstallBefore;
    postuninstall?: string;
    preversion?: import("@ts-type/package-dts/types/package.json").ScriptsVersionBefore;
    version?: import("@ts-type/package-dts/types/package.json").ScriptsVersionBefore;
    postversion?: string;
    pretest?: import("@ts-type/package-dts/types/package.json").ScriptsTest;
    test?: import("@ts-type/package-dts/types/package.json").ScriptsTest;
    posttest?: import("@ts-type/package-dts/types/package.json").ScriptsTest;
    prestop?: import("@ts-type/package-dts/types/package.json").ScriptsStop;
    stop?: import("@ts-type/package-dts/types/package.json").ScriptsStop;
    poststop?: import("@ts-type/package-dts/types/package.json").ScriptsStop;
    prestart?: import("@ts-type/package-dts/types/package.json").ScriptsStart;
    start?: import("@ts-type/package-dts/types/package.json").ScriptsStart;
    poststart?: import("@ts-type/package-dts/types/package.json").ScriptsStart;
    prerestart?: import("@ts-type/package-dts/types/package.json").ScriptsRestart;
    restart?: import("@ts-type/package-dts/types/package.json").ScriptsRestart;
    postrestart?: import("@ts-type/package-dts/types/package.json").ScriptsRestart;
    serve?: string;
};
/**
 * 依 rootData 補齊一般套件的預設腳本並修復 preversion
 *
 * @param scripts - package.json 的 scripts 欄位
 * @param rootData - 根目錄資訊，用於判定是否為根套件
 * @param options - 補齊選項
 * @returns 補齊後的 scripts
 */
export declare function fixPkgScriptsAuto(scripts: IPackageJson['scripts'], rootData: IFindRootReturnType, options?: IFillScriptsOptions): IScripts;
/**
 * 補齊 workspace 根目錄的預設腳本
 *
 * 只填補尚不存在的腳本，不覆寫使用者自訂的同名腳本
 *
 * @param scripts - package.json 的 scripts 欄位
 * @param options - 補齊選項
 * @returns 補齊後的 scripts
 */
export declare function fixWsRootScriptsAuto(scripts: IPackageJson['scripts'], options?: IFillScriptsOptions): IScripts;
/**
 * 建立新 workspace 根目錄專用的預設 scripts
 *
 * 以 workspace 根目錄預設腳本為底，再補上 dummy 佔位的生命週期腳本，
 * 已存在的腳本不會被覆蓋
 *
 * @returns 可直接寫入 package.json 的 scripts
 */
export declare function createWorkspaceRootScripts(): {
    "prepublishOnly:root": string;
    "prepublishOnly:lockfile": string;
    "prepublishOnly:check-bin": EnumScriptsEntry;
    "prepare:fix-ws-links": string;
    "prepublishOnly:update": string;
    ncu: string;
    "ncu:root": EnumScriptsEntry;
    "ncu:ws": string;
    "sort-package-json": string;
    "sort-package-json:root": EnumScriptsEntry;
    "sort-package-json:ws": string;
    postpublishOnly: string;
    "postpublishOnly:ws-root-changelog": string;
    "tsc:showConfig": EnumScriptsEntry;
    preversion: EnumScriptsEntry;
    postversion: string;
    "lerna:publish": string;
    "build:all": string;
    "build:since": string;
    "test:snapshot:all": string;
    "test:snapshot:since": string;
    "test:all": string;
    "test:since": string;
    test: string;
    "ci:install": string;
    "ci:install:yarn": string;
    "ci:install:pnpm": string;
    "test:jest:clearCache": string;
    "install:resetLockfile": string;
    "install:frozenLockfile": string;
    "ws:fix-all": string;
    "ws:fix-all:addStaticFiles": string;
    "ws:fix-all:resetStaticFiles": string;
};
/**
 * 建立專案初始化流程共用的 scripts 模板
 *
 * 依 rootData 的角色補上對應腳本：
 *
 * - 單一專案根目錄：合併根目錄專用的發布與版本腳本
 * - workspaces 根目錄：腳本交由 workspaces 設定管理，不額外追加
 * - 一般套件：維持共用模板
 *
 * @param rootData - 根目錄資訊
 * @returns 共用 scripts 模板
 */
export declare function createSharedScriptsAuto(rootData: IFindRootReturnType): {
    [k: string]: string;
    lint?: string;
    prepublish?: string;
    prepare?: string;
    prepublishOnly?: string;
    prepack?: string;
    postpack?: string;
    publish?: string;
    postpublish?: import("@ts-type/package-dts/types/package.json").ScriptsPublishAfter;
    preinstall?: string;
    install?: import("@ts-type/package-dts/types/package.json").ScriptsInstallAfter;
    postinstall?: import("@ts-type/package-dts/types/package.json").ScriptsInstallAfter;
    preuninstall?: import("@ts-type/package-dts/types/package.json").ScriptsUninstallBefore;
    uninstall?: import("@ts-type/package-dts/types/package.json").ScriptsUninstallBefore;
    postuninstall?: string;
    preversion?: import("@ts-type/package-dts/types/package.json").ScriptsVersionBefore;
    version?: import("@ts-type/package-dts/types/package.json").ScriptsVersionBefore;
    postversion?: string;
    pretest?: import("@ts-type/package-dts/types/package.json").ScriptsTest;
    test?: import("@ts-type/package-dts/types/package.json").ScriptsTest;
    posttest?: import("@ts-type/package-dts/types/package.json").ScriptsTest;
    prestop?: import("@ts-type/package-dts/types/package.json").ScriptsStop;
    stop?: import("@ts-type/package-dts/types/package.json").ScriptsStop;
    poststop?: import("@ts-type/package-dts/types/package.json").ScriptsStop;
    prestart?: import("@ts-type/package-dts/types/package.json").ScriptsStart;
    start?: import("@ts-type/package-dts/types/package.json").ScriptsStart;
    poststart?: import("@ts-type/package-dts/types/package.json").ScriptsStart;
    prerestart?: import("@ts-type/package-dts/types/package.json").ScriptsRestart;
    restart?: import("@ts-type/package-dts/types/package.json").ScriptsRestart;
    postrestart?: import("@ts-type/package-dts/types/package.json").ScriptsRestart;
    serve?: string;
};
/**
 * 為新建立的套件補上完整預設腳本
 *
 * 以新套件專用的完整預設腳本為底，套用共用模板，僅補上尚不存在的腳本
 *
 * @param scripts - package.json 的 scripts 欄位
 * @param sharedScript - 共用 scripts 模板
 * @returns 補齊後的 scripts
 */
export declare function fillNewPackageScriptsAuto(scripts: IPackageJson['scripts'], sharedScript: IPackageJson['scripts']): IScripts;
export {};
