"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRootCopyStaticFilesAuto = getRootCopyStaticFilesAuto;
const find_root_1 = require("@yarn-tool/find-root");
const const_1 = require("../const");
/**
 * 根據根目錄數據獲取適當的靜態檔案映射
 *
 * 根據當前目錄是否為工作區根目錄以及是否具有工作區，確定應複製哪些靜態檔案。
 *
 * @param rootData - 關於專案根目錄的資訊
 * @param rootData.isRoot - 當前目錄是否為工作區根目錄
 * @param rootData.hasWorkspace - 專案是否具有工作區
 * @param rootData.isPkg - 是否附加套件專用的額外檔案
 *
 * @returns 要複製的靜態檔案條目陣列
 *
 * @example
 * ```typescript
 * import { getRootCopyStaticFilesAuto } from '@yarn-tool/static-file';
 *
 * // 對於具有工作區的工作區根目錄
 * const files1 = getRootCopyStaticFilesAuto({
 *   isRoot: true,
 *   hasWorkspace: true
 * });
 * // 僅返回 defaultCopyStaticFiles（不包含僅根目錄的檔案）
 *
 * // 對於獨立專案根目錄
 * const files2 = getRootCopyStaticFilesAuto({
 *   isRoot: true,
 *   hasWorkspace: false
 * });
 * // 返回 defaultCopyStaticFiles + defaultCopyStaticFilesRootOnly
 *
 * // 對於工作區內的套件
 * const files3 = getRootCopyStaticFilesAuto({
 *   isRoot: false,
 *   hasWorkspace: true
 * });
 * // 僅返回 defaultCopyStaticFiles
 * ```
 */
function getRootCopyStaticFilesAuto(rootData) {
    (0, find_root_1.assertFindRootReturnType)(rootData, {
        skipValidatePath: true,
    });
    /**
     * 從預設套件層級檔案開始
     *
     * 所有情境都需要的基礎檔案（.gitignore、tsconfig 等）
     */
    let file_map = [
        ...const_1.defaultCopyStaticFiles,
    ];
    /**
     * 只有根目錄才可能需要額外檔案
     */
    if (rootData.isRoot) {
        /**
         * 具有 workspaces 的根目錄代表 monorepo，
         * 根目錄專用檔案（如 pnpm-workspace.yaml）交由工作區流程處理，故不加入
         */
        if (!rootData.hasWorkspace) {
            file_map = [
                ...file_map,
                ...const_1.defaultCopyStaticFilesRootOnly,
            ];
        }
    }
    /**
     * isPkg 為 true 時附加套件專用檔案（如 playwright.config.ts）
     */
    if (rootData.isPkg) {
        file_map = [
            ...file_map,
            ...const_1.defaultCopyStaticFilesPkgOnly,
        ];
    }
    return file_map;
}
//# sourceMappingURL=getRootCopyStaticFiles.js.map