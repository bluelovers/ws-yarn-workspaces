/**
 * Created by user on 2024/5/31.
 *
 * fnm (Fast Node Manager) 環境偵測模組：判斷當前 Node.js 程序是否在 fnm 管理的環境中執行，
 * 並提取相關路徑資訊。
 */
import { ITSOverwrite, ITSPartialPick, ITSPartialRecord, ITSTypeAndStringLiteral } from 'ts-type';
/**
 * fnm 偵測用的環境變數型別，收錄 fnm 管理 Node.js 版本時設定的環境變數：
 *
 * - FNM_DIR：fnm 主目錄，存放 node 版本與別名
 * - FNM_MULTISHELL_PATH：當前 multishell 路徑（臨時符號連結目錄）
 */
export type IDetectFnmByEnv = Record<string, string> & ITSPartialRecord<'FNM_DIR' | 'FNM_MULTISHELL_PATH', string>;
/**
 * 偵測 fnm 環境的兩種方式：
 *
 * - execpath：經由 process.execPath（Node.js 執行檔路徑）偵測
 * - env：經由環境變數 FNM_DIR、FNM_MULTISHELL_PATH 偵測
 */
declare const enum EnumDetectFnmBy {
    /** 經由 process.execPath 偵測 */
    execpath = "execpath",
    /** 經由環境變數偵測 */
    env = "env"
}
/**
 * 偵測方法的型別別名，允許額外的字串字面量 (String Literal)
 */
export type IEnumDetectFnmBy = ITSTypeAndStringLiteral<EnumDetectFnmBy>;
/**
 * fnm 偵測結果的基礎介面 (Base Interface)：所有 fnm 偵測函數的共同回傳結構
 *
 * @template T - 偵測方法型別
 */
export interface IDetectFnmByResult<T extends EnumDetectFnmBy = EnumDetectFnmBy> {
    /**
     * 是否偵測到 fnm 環境；當前程序在 fnm 管理下執行時為 true
     */
    isFnm: boolean;
    /**
     * 解析後的路徑是否存在；
     * 比 isFnm 更能確認 fnm 環境真實存在（路徑已失效時為 false）
     */
    exists?: boolean;
    /**
     * 偵測來源標記，指示使用的偵測方式（execpath 或 env）
     */
    detectedBy: ITSTypeAndStringLiteral<T>;
    /**
     * 偵測到的 fnm 路徑類型：fnm_multishells、aliases 或 node-versions
     */
    fnmPathType?: EnumDetectFnmPathType;
    /**
     * 偵測到的 fnm 路徑
     */
    fnmPath?: string;
    /**
     * 以 realpathSync 解析符號連結後的實際路徑
     */
    fnmPathReal?: string;
    /**
     * FNM_DIR 環境變數值：fnm 主目錄路徑，存放 node 版本與別名。
     * 例：'C:/Users/User/AppData/Roaming/fnm'
     */
    fnmDir?: string;
    /**
     * 解析出的 multishell 路徑，fnm 為當前 shell 工作階段建立的臨時符號連結目錄
     */
    multishellPath?: string;
    /**
     * multishell 基礎目錄路徑
     */
    multishellDir?: string;
    /**
     * multishell 鍵值，即工作階段識別碼 (session identifier)
     */
    multishellKey?: string;
    /**
     * 預設別名 (default alias) 路徑
     */
    aliasesDefaultPath?: string;
    /**
     * 預設別名的真實路徑
     */
    aliasesDefaultPathReal?: string;
    /**
     * 此路徑是否與預設別名為相同路徑
     */
    isSameAsAliasDefault?: boolean;
    /**
     * fnm aliases 目錄路徑
     */
    aliasesPath?: string;
    /**
     * 別名名稱 (alias name)
     */
    aliasesName?: string;
    /**
     * Node 版本字串
     */
    version?: string;
    /**
     * 對應 Node.js 版本的安裝目錄路徑（node-versions installation）
     */
    installationPath?: string;
    /**
     * aliases 根目錄路徑：{fnmDir}/aliases
     */
    aliasesRootPath?: string;
    /**
     * node-versions 根目錄路徑：{fnmDir}/node-versions
     */
    nodeVersionsRootPath?: string;
}
/**
 * execpath 方式的偵測結果；detectedBy 固定為 execpath
 */
export interface IDetectFnmByExecPathResult extends IDetectFnmByResult<EnumDetectFnmBy.execpath> {
}
/**
 * env 方式的偵測結果；detectedBy 固定為 env
 */
export interface IDetectFnmByEnvResult extends IDetectFnmByResult<EnumDetectFnmBy.env> {
}
/**
 * 結合 execpath 與 env 兩種方式的綜合偵測結果
 *
 * @example
 * ```json
 * {
 * 	isFnm: true,
 * 	fnmPathType: 'fnm_multishells',
 * 	exists: true,
 * 	isSameAsAliasDefault: true,
 * 	fnmPath: 'C:/Users/User/AppData/Local/fnm_multishells/20128_1771488837711',
 * 	fnmPathReal: 'C:/Users/User/AppData/Roaming/fnm/node-versions/v24.13.1/installation',
 * 	fnmDir: 'C:/Users/User/AppData/Roaming/fnm',
 * 	aliasesDefaultPath: 'C:/Users/User/AppData/Roaming/fnm/aliases/default',
 * 	aliasesDefaultPathReal: 'C:/Users/User/AppData/Roaming/fnm/node-versions/v24.13.1/installation',
 * 	aliasesRootPath: 'C:/Users/User/AppData/Roaming/fnm/aliases',
 * 	nodeVersionsRootPath: 'C:/Users/User/AppData/Roaming/fnm/node-versions',
 * 	installationPath: 'C:/Users/User/AppData/Roaming/fnm/node-versions/v24.13.1/installation',
 * 	multishellDir: 'C:/Users/User/AppData/Local/fnm_multishells',
 * 	multishellKey: '20128_1771488837711',
 * 	multishellPath: 'C:/Users/User/AppData/Local/fnm_multishells/20128_1771488837711',
 * 	version: 'v24.13.1'
 * }
 * ```
 */
export interface IDetectFnmByAllResult extends Omit<IDetectFnmByResult, 'detectedBy'> {
    /**
     * 偵測來源陣列：所有成功偵測到 fnm 的偵測方式
     */
    detectedBy: IEnumDetectFnmBy[];
}
/**
 * fnm 使用的三種路徑形態：multishell 臨時目錄、別名目錄與 node 版本安裝目錄
 */
export declare const enum EnumDetectFnmPathType {
    /** multishell 臨時目錄 */
    fnm_multishells = "fnm_multishells",
    /** 別名目錄 */
    aliases = "aliases",
    /** node 版本安裝目錄 */
    node_versions = "node-versions"
}
/**
 * 偵測 fnm 路徑類型的核心函數：依路徑特徵比對，
 * 判斷是否為 fnm_multishells、aliases 或 node-versions 路徑
 *
 * @param normalizedFnmPath - 已正規化的 fnm 路徑
 * @param inDeep - 是否深入偵測（保留參數）
 * @returns 對應的路徑類型資訊；三種模式皆不符時回傳 undefined
 *
 * @example
 * ```ts
 * // fnm_multishells 路徑
 * _detectFnmPathTypeCore('C:/Users/User/AppData/Local/fnm_multishells/20128_1771488837711')
 * // 回傳：{ fnmPathType: 'fnm_multishells', fnmPath: '...', multishellKey: '20128_1771488837711', ... }
 * ```
 */
export declare function _detectFnmPathTypeCore(normalizedFnmPath: string, inDeep?: boolean): {
    fnmPathType: EnumDetectFnmPathType.fnm_multishells;
    fnmPath: string;
    multishellKey: string;
    multishellPath: string;
    multishellDir: string;
    fnmDir?: undefined;
    aliasesName?: undefined;
    aliasesPath?: undefined;
    version?: undefined;
    installationPath?: undefined;
} | {
    fnmPathType: EnumDetectFnmPathType.aliases;
    fnmPath: string;
    fnmDir: string;
    aliasesName: string;
    aliasesPath: string;
    multishellKey?: undefined;
    multishellPath?: undefined;
    multishellDir?: undefined;
    version?: undefined;
    installationPath?: undefined;
} | {
    fnmPathType: EnumDetectFnmPathType.node_versions;
    fnmPath: string;
    fnmDir: string;
    version: string;
    installationPath: string;
    multishellKey?: undefined;
    multishellPath?: undefined;
    multishellDir?: undefined;
    aliasesName?: undefined;
    aliasesPath?: undefined;
};
/**
 * 偵測 fnm 路徑類型的對外介面：先將路徑正規化再呼叫核心函數
 *
 * @param normalizedFnmPath - fnm 路徑（會自動正規化）
 * @param inDeep - 是否深入偵測（保留參數）
 * @returns 路徑類型資訊；非 fnm 路徑時回傳 undefined
 */
export declare function detectFnmPathType(normalizedFnmPath: string, inDeep?: boolean): {
    fnmPathType: EnumDetectFnmPathType.fnm_multishells;
    fnmPath: string;
    multishellKey: string;
    multishellPath: string;
    multishellDir: string;
    fnmDir?: undefined;
    aliasesName?: undefined;
    aliasesPath?: undefined;
    version?: undefined;
    installationPath?: undefined;
} | {
    fnmPathType: EnumDetectFnmPathType.aliases;
    fnmPath: string;
    fnmDir: string;
    aliasesName: string;
    aliasesPath: string;
    multishellKey?: undefined;
    multishellPath?: undefined;
    multishellDir?: undefined;
    version?: undefined;
    installationPath?: undefined;
} | {
    fnmPathType: EnumDetectFnmPathType.node_versions;
    fnmPath: string;
    fnmDir: string;
    version: string;
    installationPath: string;
    multishellKey?: undefined;
    multishellPath?: undefined;
    multishellDir?: undefined;
    aliasesName?: undefined;
    aliasesPath?: undefined;
};
/**
 * 組出 node-versions 根目錄路徑：{fnmDir}/node-versions
 *
 * @param fnmDir - fnm 主目錄
 * @returns node-versions 根目錄路徑
 *
 * @example
 * ```ts
 * _toFnmPathNodeVersionsRoot('C:/Users/User/AppData/Roaming/fnm')
 * // 回傳：'C:/Users/User/AppData/Roaming/fnm/node-versions'
 * ```
 */
export declare function _toFnmPathNodeVersionsRoot(fnmDir: string): string;
/**
 * 組出特定 Node.js 版本的安裝目錄路徑：{fnmDir}/node-versions/{version}/installation
 *
 * @param fnmDir - fnm 主目錄
 * @param nodeVersion - Node.js 版本字串
 * @returns 完整的安裝路徑
 *
 * @example
 * ```ts
 * _toFnmPathNodeVersion('C:/Users/User/AppData/Roaming/fnm', 'v24.13.1')
 * // 回傳：'C:/Users/User/AppData/Roaming/fnm/node-versions/v24.13.1/installation'
 * ```
 */
export declare function _toFnmPathNodeVersion(fnmDir: string, nodeVersion: string): string;
/**
 * fnm 常見別名 (alias) 名稱：預設、最新與最新 LTS 版本
 */
export declare const enum EnumDetectFnmPathAliases {
    /** 預設 Node.js 版本別名 */
    default = "default",
    /** 最新 Node.js 版本別名 */
    latest = "latest",
    /** 最新 LTS（Long Term Support）版本別名 */
    lts_latest = "lts-latest"
}
/**
 * 依路徑類型建構對應的 fnm 路徑
 *
 * @param fnmPathType - 路徑類型與相關資訊
 * @returns 對應的 fnm 路徑；未知類型回傳 undefined
 */
export declare function toFnmPath(fnmPathType: ITSPartialPick<ReturnType<typeof detectFnmPathType>, 'fnmPathType' | 'fnmPath' | 'multishellKey' | 'fnmDir' | 'aliasesName' | 'version'>): string;
/**
 * 組出 multishell 路徑：基礎目錄加工作階段鍵值
 *
 * @param fnmDir - multishell 基礎目錄
 * @param name - multishell 鍵值（工作階段識別碼）
 * @returns 完整的 multishell 路徑
 *
 * @example
 * ```ts
 * _toFnmPathMultishell('C:/Users/User/AppData/Local/fnm_multishells', '20128_1771488837711')
 * // 回傳：'C:/Users/User/AppData/Local/fnm_multishells/20128_1771488837711'
 * ```
 */
export declare function _toFnmPathMultishell(fnmDir: string, name: string): string;
/**
 * 組出 aliases 根目錄路徑：{fnmDir}/aliases
 *
 * @param fnmDir - fnm 主目錄
 * @returns aliases 根目錄路徑
 *
 * @example
 * ```ts
 * _toFnmPathAliasesRoot('C:/Users/User/AppData/Roaming/fnm')
 * // 回傳：'C:/Users/User/AppData/Roaming/fnm/aliases'
 * ```
 */
export declare function _toFnmPathAliasesRoot(fnmDir: string): string;
/**
 * 組出別名路徑：aliases 根目錄加別名
 *
 * @param fnmDir - fnm 主目錄
 * @param name - 別名名稱
 * @returns 完整的別名路徑
 *
 * @example
 * ```ts
 * _toFnmPathAliases('C:/Users/User/AppData/Roaming/fnm', 'default')
 * // 回傳：'C:/Users/User/AppData/Roaming/fnm/aliases/default'
 * ```
 */
export declare function _toFnmPathAliases(fnmDir: string, name: string | ITSTypeAndStringLiteral<EnumDetectFnmPathAliases>): string;
/**
 * 將 fillFrom 的屬性併入 source，僅填補尚未定義的欄位，不覆蓋既有值
 *
 * @template T - 目標物件型別
 * @template R - 提供缺值的物件型別
 * @param source - 待填補的目標物件
 * @param fillFrom - 提供缺值的來源物件；偵測失敗時可能為 undefined
 * @returns 併入後的物件
 */
export declare function _fillMergeRecord<T extends Record<string, any>, R extends Record<string, any>>(source: T, fillFrom: R): ITSOverwrite<R, T>;
/**
 * 經由 process.execPath 偵測 fnm 環境：
 * 執行檔路徑通常包含 "fnm_multishells"，或位於 fnm 目錄下的 node-versions、aliases
 *
 * @param execPath - Node.js 執行檔路徑，預設 process.execPath
 * @param nodeVersion - Node.js 版本，預設 process.version
 * @returns 包含路徑資訊的偵測結果
 *
 * @example
 * ```ts
 * const result = detectFnmByExecPath();
 * // execPath 例：'C:/Users/User/AppData/Local/fnm_multishells/7064_1771483456556/node.exe'
 * // 回傳：{ isFnm: true, fnmPathType: 'fnm_multishells', ... }
 * ```
 */
export declare function detectFnmByExecPath(execPath?: string, nodeVersion?: string): IDetectFnmByExecPathResult;
/**
 * 處理偵測結果的共通函數：依路徑類型解析相關路徑資訊，並以 realpathSync 取得真實路徑
 *
 * @template T - 偵測方法型別
 * @param detectedBy - 偵測來源標記
 * @param fnmPathType - 偵測到的 fnm 路徑類型資訊
 * @param nodeVersion - Node.js 版本
 * @returns 完整的偵測結果
 */
export declare function _handleDetectFnmByResult<T extends EnumDetectFnmBy>(detectedBy: T, fnmPathType: ReturnType<typeof detectFnmPathType>, nodeVersion?: string): IDetectFnmByResult<T>;
/**
 * 經由環境變數偵測 fnm 環境：檢查 FNM_DIR 或 FNM_MULTISHELL_PATH 是否存在
 *
 * @param env - 環境變數物件，預設 process.env
 * @param nodeVersion - Node.js 版本，預設 process.version
 * @returns 包含路徑資訊的偵測結果
 *
 * @example
 * ```ts
 * const result = detectFnmByEnv(process.env);
 * // 有 FNM_MULTISHELL_PATH 時以該路徑偵測
 * // 否則以 FNM_DIR 加上 nodeVersion 推算
 * ```
 */
export declare function detectFnmByEnv(env?: IDetectFnmByEnv, nodeVersion?: string): IDetectFnmByEnvResult;
/**
 * 依指定順序重排偵測結果物件的 key，方便閱讀
 *
 * @template T - 結果物件型別
 * @param result - 偵測結果物件
 * @returns 排序後的結果物件
 */
export declare function sortDetectFnmByResult<T extends Partial<Omit<IDetectFnmByResult, 'detectedBy'>>>(result: T): T;
/**
 * 快速判斷當前程序是否在 fnm 下執行的便利函數，僅回傳布林值
 *
 * @returns 偵測到 fnm 時為 true，否則 false
 *
 * @example
 * ```ts
 * if (isFNM()) {
 *   console.log('Running under fnm');
 * }
 * ```
 */
export declare function isFNM(): boolean;
/**
 * detectFnmByAll 的輸入參數型別
 */
export type IDetectFnmByAllInput = {
    /** Node.js 執行檔路徑 */
    execPath: string;
    /** 環境變數物件 */
    env: IDetectFnmByEnv;
    /** Node.js 版本字串 */
    version: string;
};
/**
 * 同時以 execpath 與 env 兩種方式偵測 fnm 環境，
 * 回傳結合結果與實際成功偵測的方式
 *
 * @param pc - 包含 execPath、env、version 的輸入物件，預設 process
 * @returns 包含偵測來源的結合偵測結果
 *
 * @example
 * ```ts
 * const result = detectFnmByAll();
 * // result.detectedBy 可能為 ['execpath']、['env']、['execpath', 'env'] 或 []
 * // 任一方式成功時 result.isFnm 為 true
 * ```
 */
export declare function detectFnmByAll(pc?: IDetectFnmByAllInput): ITSOverwrite<IDetectFnmByExecPathResult, {
    isFnm: boolean;
    detectedBy: IEnumDetectFnmBy[];
}>;
/**
 * fnm 別名
 */
declare const enum EnumDetectFnmAliasesName {
    default = "default",
    latest = "latest",
    ltsLatest = "lts-latest"
}
export type IDetectFnmAliasesName = EnumDetectFnmAliasesName | (string & {});
/**
 * 別名與已安裝版本的對照表 (Result)：
 *
 * - aliases：別名名稱 → 對應版本
 * - versions：版本 → 安裝目錄路徑
 */
export type IDetectFnmAliasesVersionsResult = {
    /** 別名名稱 → 對應版本 */
    aliases: ITSPartialRecord<IDetectFnmAliasesName, string & {}>;
    /** 版本 → 安裝目錄路徑 */
    versions: Record<string & {}, string>;
};
/**
 * 偵測 fnm 的別名與已安裝版本：
 * 讀取 aliases 目錄下各別名（經 realpath 解析指向的版本），
 * 以及 node-versions 目錄下含 installation 的版本目錄
 *
 * @param fnmDir - fnm 主目錄；未傳入時自動由偵測結果取得
 * @returns 別名與版本兩張對照表；fnmDir 未知時回傳空表
 *
 * @example
 * ```ts
 * const { aliases, versions } = detectFnmAliasesAndVersions();
 * // aliases: { default: 'v24.13.1' }
 * // versions: { 'v24.13.1': 'C:/Users/User/AppData/Roaming/fnm/node-versions/v24.13.1/installation' }
 * ```
 */
export declare function detectFnmAliasesAndVersions(fnmDir?: string): IDetectFnmAliasesVersionsResult;
export default detectFnmByExecPath;
