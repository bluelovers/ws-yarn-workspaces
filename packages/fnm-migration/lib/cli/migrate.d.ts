import { IDetectFnmAliasesName, IDetectFnmAliasesVersionsResult } from '@yarn-tool/fnm-detect';
/**
 * 套件列表的特殊選項值：(none) 表示不遷移，all 表示清單內全部套件
 */
export declare const enum EnumFnmMigrationPick {
    none = "(none)",
    all = "all"
}
/**
 * 安裝時是否附帶版本號的選項值
 */
export declare const enum EnumFnmMigrationVersionPin {
    without = "without",
    with = "with"
}
/**
 * 版本安裝目錄內已安裝的全域套件
 */
export interface IFnmInstalledPackage {
    /** 套件名稱 */
    name: string;
    /** 該版本內安裝的套件版本 */
    version: string;
    /** npm 安裝規格 name@version */
    spec: string;
}
/**
 * 取得 fnm 別名與已安裝版本對照表；
 * 未偵測到 fnm 或無已安裝版本時回傳 undefined
 */
export declare function _getFnmMigrateVersions(): IDetectFnmAliasesVersionsResult | undefined;
/**
 * 以別名或版本號解析版本：
 * 先把輸入當作別名查 aliases，查無則視為版本號本身；
 * 未指定時以 default 別名解析
 *
 * @param detectMap - 別名與已安裝版本對照表
 * @param name - 別名名稱或版本號；省略時為 default
 * @returns 解析出的版本；非別名時為輸入值本身
 */
export declare function _resolveFnmMigrateVersion(detectMap: IDetectFnmAliasesVersionsResult, name?: IDetectFnmAliasesName): string;
/**
 * 以別名或版本號解析安裝目錄路徑
 *
 * @param detectMap - 別名與已安裝版本對照表
 * @param name - 別名名稱或版本號；省略時為 default
 * @returns 安裝目錄路徑；查無對應版本時為 undefined
 */
export declare function _resolveFnmMigratePath(detectMap: IDetectFnmAliasesVersionsResult, name?: IDetectFnmAliasesName): string | undefined;
/**
 * 排序版本清單：default 別名指向的版本優先，
 * 其餘依 semver 由新至舊
 *
 * @param versions - 已安裝版本
 * @param aliases - 別名對照，用於找出 default 指向的版本
 * @returns 排序後的版本清單
 */
export declare function _sortFnmMigrateVersions(versions: readonly string[], aliases: IDetectFnmAliasesVersionsResult['aliases']): string[];
/**
 * 版本安裝目錄下的全域 node_modules：
 * Windows 的 npm prefix 直接放在安裝目錄下，POSIX 則位於 lib/node_modules
 */
export declare function _getFnmNodeModulesRoot(installationRoot: string): string;
/**
 * 列出版本安裝目錄內已安裝的全域套件，依名稱排序
 *
 * @param installationRoot - 版本安裝目錄
 * @returns 已安裝套件清單；目錄不存在時回傳空清單
 */
export declare function _listFnmInstalledPackages(installationRoot: string): Promise<IFnmInstalledPackage[]>;
/**
 * 依勾選結果取出待遷移的套件：
 * 選到「全部」即整批，選到 (none) 或未勾選則為空，其餘為勾選的個別套件
 *
 * @param picked - 使用者勾選的套件名稱
 * @param packages - 版本A的已安裝套件清單
 * @returns 勾選命中的套件；查無對應者略過
 */
export declare function _pickFnmInstalledPackages(picked: readonly string[], packages: readonly IFnmInstalledPackage[]): IFnmInstalledPackage[];
/**
 * 結束查核結果：套件在目標版本的存在性與版本編號
 */
export interface IFnmMigrateVerifyResult {
    /** 套件名稱 */
    name: string;
    /** 是否存在於目標版本 */
    exists: boolean;
    /** 目標版本內的套件版本；不存在時為 undefined */
    version?: string;
}
/**
 * 以 npm install -g 安裝到目標版本：
 * npm_config_prefix 指向版本安裝目錄，使全域套件落在該版本的 node_modules
 *
 * @param prefix - 目標版本安裝目錄
 * @param spec - 套件規格 name@version
 * @returns 安裝成功為 true
 */
export declare function _npmInstallGlobalToPrefix(prefix: string, spec: string): boolean;
/**
 * 查核待遷移套件是否已存在於目標版本，並取得其版本編號
 *
 * @param specs - 待遷移的套件規格（name 或 name@version）
 * @param installationRoot - 目標版本安裝目錄
 * @returns 逐套件的查核結果
 */
export declare function _verifyFnmMigrateSpecs(specs: readonly string[], installationRoot: string): Promise<IFnmMigrateVerifyResult[]>;
