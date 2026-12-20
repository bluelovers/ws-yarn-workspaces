/**
 * Monorepo Workspace Root Directory Finder
 *
 * 此模組提供尋找 workspace 根目錄的進階功能，
 * 包含路徑驗證、錯誤處理和斷言函數。
 */
import { ITSPickRequiredAndPartialOther, ITSPickPartialAndRequiredOther } from 'ts-type/lib/type/record';
export interface IFindRootReturnTypeOnlyPaths {
    /** Current working directory (the given input path) */
    cwd: string;
    /** Nearest package root directory found above cwd */
    pkg: string;
    /** Workspace root directory found from cwd */
    ws: string;
    /** Project root (workspace root if present, otherwise package root) */
    root: string;
}
export interface IFindRootReturnTypeOnlyFlags {
    /** Whether the nearest package root is the project root */
    isRoot: boolean;
    /** Whether cwd is located inside a workspace */
    hasWorkspace: boolean;
    /**
     * Whether the nearest package root is the workspace root
     *
     * isWorkspace 與 isPkg 為互斥關係
     */
    isWorkspace: boolean;
    /**
     * Whether the nearest package root exists and is not the workspace root
     *
     * isWorkspace 與 isPkg 為互斥關係
     *
     * isRoot && !isWorkspace = isRoot && isPkg
     * hasWorkspace && !isWorkspace = hasWorkspace && isPkg = !isRoot && isPkg
     */
    isPkg: boolean;
}
/**
 * findRoot 函數的返回類型
 *
 * 包含 workspace 相關的所有路徑資訊和狀態標記。
 */
export interface IFindRootReturnType extends IFindRootReturnTypeOnlyPaths, IFindRootReturnTypeOnlyFlags {
}
/**
 * findRoot 回傳型別的全欄位可選版本 (Partial)
 *
 * 供驗證與合併流程使用：此處的根目錄資料允許欄位尚未齊備，
 * 完整必填的合約仍由 IFindRootReturnType 表達。
 */
export type IFindRootReturnTypePartial = Partial<IFindRootReturnType>;
/** 路徑欄位鍵 (Path Keys) 集合，僅取自路徑型別 IFindRootReturnTypeOnlyPaths */
export type IFindRootPathKeys = keyof IFindRootReturnTypeOnlyPaths;
/**
 * 以路徑為可選、其餘欄位為必填切出的回傳型別
 *
 * IFindRootPathKeys 標記為 Partial，未被標記的旗標欄位維持 Required，
 * 用於只需路徑可缺、狀態旗標必須到位的場合。
 */
export type IFindRootReturnTypeFlags = ITSPickPartialAndRequiredOther<IFindRootReturnType, IFindRootPathKeys>;
/**
 * findRoot 函數的選項配置
 */
export interface IFindRootOptions {
    /** 當前工作目錄 */
    cwd: string;
    /** 是否跳過 workspace 檢查 */
    skipCheckWorkspace?: boolean | string;
    /** 找不到時是否拋出錯誤 */
    throwError?: boolean;
    /** 是否要求必須位於 workspace */
    shouldHasWorkspaces?: boolean;
    /** 是否要求最近的套件根目錄不能是 workspace 根目錄 */
    shouldNotWorkspacesRoot?: boolean;
}
/**
 * 提供更方便的呼叫方式，選項參數皆為可選。
 *
 * @param {Partial<IFindRootOptions>} [options] - 選項配置（部分可選）
 * @param {boolean} [_throwError] - 是否在找不到時拋出錯誤
 * @returns {IFindRootReturnType|null} 根目錄資訊物件，若找不到則返回 null
 *
 * @example
 * const rootData = findRootLazy();
 * console.log(rootData?.root); // 專案根目錄
 */
export declare function findRootLazy(options?: Partial<IFindRootOptions>, _throwError?: boolean): IFindRootReturnType;
/**
 * 尋找 workspace 根目錄的核心函數
 *
 * 此函數會分析指定目錄，返回包含 workspace 相關資訊的完整物件。
 * 支援多種驗證選項和錯誤處理模式。
 *
 * @param {IFindRootOptions} options - 完整的選項配置
 * @param {boolean} [_throwError] - 是否在找不到時拋出錯誤
 * @returns {IFindRootReturnType|null} 根目錄資訊物件，若找不到則返回 null
 * @throws {RangeError} 當 options.cwd 為空或無效時
 * @throws {RangeError} 當同時啟用 shouldHasWorkspaces 和 skipCheckWorkspace 時
 * @throws {RangeError} 當找不到套件根目錄且啟用 throwError 時
 */
export declare function findRoot(options: IFindRootOptions, _throwError?: boolean): IFindRootReturnType;
/**
 * 建立虛擬的根目錄資料物件
 *
 * 此函數用於基於現有的 rootData 建立新的資料物件，
 * 可覆寫部分屬性並自動重新計算 isRoot、isWorkspace 和 isPkg。
 *
 * @param {IFindRootReturnType} rootData - 原始的根目錄資料
 * @param {ITSPickRequiredAndPartialOther<IFindRootReturnType, 'pkg'>} input - 要覆寫的屬性
 * @returns {IFindRootReturnType} 新的根目錄資料物件
 *
 * @example
 * const newRootData = newFakeRootData(rootData, { pkg: '/new/pkg/path' });
 */
export declare function newFakeRootData(rootData: IFindRootReturnType, input: ITSPickRequiredAndPartialOther<IFindRootReturnType, 'pkg'>): IFindRootReturnType;
export declare function _handleRootData<T extends IFindRootReturnTypePartial, T2 extends IFindRootReturnTypePartial>(rootData: T, input?: T2): T & T2;
export interface IAssertFindRootReturnTypeOptions {
    /**
     * 是否跳過路徑關聯驗證
     */
    skipValidatePath?: boolean;
}
/**
 * 條件式驗證根目錄資料的內部一致性
 *
 * 依各旗標的現有值進行條件式檢查（例如 isRoot 為 true 時才驗證 root 與 pkg 的關聯），
 * 因此同時適用於 findRoot 與 newFakeRootData 的輸出。
 */
export declare function _checkFindRootReturnType<T extends IFindRootReturnTypePartial>(rootData: T, options?: IAssertFindRootReturnTypeOptions): {
    errors: string[];
    rootData: T;
};
/**
 * 條件式驗證根目錄資料的內部一致性
 *
 * 依各旗標的現有值進行條件式檢查（例如 isRoot 為 true 時才驗證 root 與 pkg 的關聯），
 * 因此同時適用於 findRoot 與 newFakeRootData 的輸出。
 *
 * @param {IFindRootReturnType} rootData - 要驗證的根目錄資料
 * @param {IAssertFindRootReturnTypeOptions} [options] - 驗證選項
 * @throws {RangeError} 當任何條件不符合時（errcode 附帶 errors 與 rootData）
 *
 * @example
 * assertFindRootReturnType(findRootLazy({ cwd }));
 * assertFindRootReturnType(newFakeRootData(rootData, { pkg: rootData.root }));
 * assertFindRootReturnType(fakeRootData, { skipValidatePath: true });
 */
export declare function assertFindRootReturnType(rootData: IFindRootReturnTypePartial, options?: IAssertFindRootReturnTypeOptions): void;
/**
 * 斷言當前目錄位於 workspace 內
 *
 * 若 hasWorkspace 不為 true，則拋出錯誤。
 *
 * @template T - IFindRootReturnType 的子類型
 * @param {T} rootData - 要檢查的根目錄資料
 * @throws {RangeError} 當不在 workspace 內時
 */
export declare function assertHasWorkspaces<T extends IFindRootReturnType>(rootData: T): asserts rootData is T & {
    hasWorkspace: true;
};
/**
 * 斷言最近的套件根目錄不是 workspace 根目錄
 *
 * 若 isWorkspace 為 true，則拋出錯誤。
 *
 * @template T - IFindRootReturnType 的子類型
 * @param {T} rootData - 要檢查的根目錄資料
 * @throws {RangeError} 最近的套件根目錄為 workspace 根目錄時
 */
export declare function assertNotWorkspacesRoot<T extends IFindRootReturnType>(rootData: T): asserts rootData is T & {
    isWorkspace: false;
};
/**
 * 斷言 cwd 位於 workspace 內，且最近的套件根目錄不是 workspace 根目錄
 *
 * 組合 assertHasWorkspaces 和 assertNotWorkspacesRoot 的檢查。
 *
 * @template T - IFindRootReturnType 的子類型
 * @param {T} rootData - 要檢查的根目錄資料
 * @throws {RangeError} 當不在 workspace 內或最近的套件根目錄為 workspace 根目錄時
 */
export declare function assertHasAndNotWorkspacesRoot<T extends IFindRootReturnType>(rootData: T): asserts rootData is T & {
    hasWorkspace: true;
    isWorkspace: false;
};
/**
 * 列出符合指定路徑的 workspace 模式
 *
 * 此函數會分析 workspace 根目錄的 workspaces 配置，
 * 找出所有符合指定套件路徑的 glob 模式。
 *
 * @param {string} ws - Workspace 根目錄路徑
 * @param {string} pkg - 套件目錄路徑
 * @returns {string[]} 符合的 workspace 模式陣列
 * @throws {RangeError} 當 ws 不是有效的 workspace 根目錄時
 * @throws {RangeError} 當 pkg 與 ws 相同時
 *
 * @example
 * const patterns = listMatchedPatternByPath('/workspace/root', '/workspace/root/packages/pkg-a');
 * // 可能返回 ['packages/*'] / Might return ['packages/*']
 */
export declare function listMatchedPatternByPath(ws: string, pkg: string): any;
export default findRoot;
