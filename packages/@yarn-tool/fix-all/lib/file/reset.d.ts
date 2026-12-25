/**
 * 重置靜態檔案：在 resetStaticFiles 啟用時，先刪除既有的靜態檔案（含 .tpl 樣板），
 * 讓後續流程能重新複製最新版本
 */
import { IFindRootReturnType } from '@yarn-tool/find-root';
/**
 * 刪除指定目錄下可被重新複製的靜態檔案
 *
 * 清單中刻意包含 .tpl 檔與重複的 .nowignore：
 * - .tpl 樣板若不刪除，複製流程可能因檔案已存在而略過更新
 * - 重複項目在 fsRemoveFileSync 內為冪等操作 (idempotent)，無副作用
 *
 * @param cwd - 要清理的目錄路徑
 * @param options.rootData - 根目錄資料（預留供未來判斷專案型別使用）
 */
export declare function _resetStaticFiles(cwd: string, options: {
    rootData: IFindRootReturnType;
}): void;
