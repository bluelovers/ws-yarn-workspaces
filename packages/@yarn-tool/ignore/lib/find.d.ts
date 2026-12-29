import { ICwdOrFindIgnoreFilesOptions, IFindIgnoreFilesOptions } from './types';
/**
 * 整理搜尋選項，套用「預設停止於目前套件」
 *
 * `stopAtCurrentPackage` 未指定時取 `true`（停止於目前套件）；
 * 若需開放向上搜尋至工作區，傳入 `stopAtCurrentPackage: false` 即可。
 *
 * @param cwd - 目前工作目錄或選項物件
 * @param opts - 額外的選項，優先於 cwd 物件
 */
export declare function handleFindIgnoreFilesOptions(cwd?: ICwdOrFindIgnoreFilesOptions, opts?: IFindIgnoreFilesOptions): IFindIgnoreFilesOptions;
/**
 * 取得將被搜尋的父層路徑的產生器（由近至遠）
 *
 * 預設最遠只到目前套件目錄；傳入 `stopAtCurrentPackage: false` 時可延伸至工作區根目錄。
 *
 * @param cwd - 目前工作目錄或選項物件
 * @param opts - 額外的選項
 */
export declare function findIgnoreFileDirsGenerator(cwd?: ICwdOrFindIgnoreFilesOptions, opts?: IFindIgnoreFilesOptions): Generator<string, void, unknown>;
/**
 * 取得將被搜尋的父層路徑的完整陣列（由近至遠）
 *
 * 為 {@link findIgnoreFileDirsGenerator} 的完整展開。
 *
 * @param cwd - 目前工作目錄或選項物件
 * @param opts - 額外的選項
 */
export declare function findIgnoreFileDirs(cwd?: ICwdOrFindIgnoreFilesOptions, opts?: IFindIgnoreFilesOptions): string[];
/**
 * 逐層向上搜尋 ignore 檔案的產生器（由近至遠）
 *
 * 每個父層目錄 yield 一次，回傳該層找到的 `{ dir, list }`；
 * 逐層產出讓呼叫端找到目標後即可中斷，不必先建立完整陣列。
 *
 * @param cwd - 目前工作目錄或選項物件
 * @param opts - 搜尋選項，可用 `fileNames` 自訂檔名、`stopAtCurrentPackage` 控制範圍
 */
export declare function findIgnoreFilesGenerator(cwd?: ICwdOrFindIgnoreFilesOptions, opts?: IFindIgnoreFilesOptions): Generator<{
    dir: string;
    list: {
        name: string;
        path: string;
    }[];
}, void, unknown>;
/**
 * 逐層向上搜尋 ignore 檔案的完整陣列（由近至遠）
 *
 * 為 {@link findIgnoreFilesGenerator} 的完整展開。
 *
 * @param cwd - 目前工作目錄或選項物件
 * @param opts - 搜尋選項，可用 `fileNames` 自訂檔名、`stopAtCurrentPackage` 控制範圍
 */
export declare function findIgnoreFiles(cwd?: ICwdOrFindIgnoreFilesOptions, opts?: IFindIgnoreFilesOptions): {
    dir: string;
    list: {
        name: string;
        path: string;
    }[];
}[];
