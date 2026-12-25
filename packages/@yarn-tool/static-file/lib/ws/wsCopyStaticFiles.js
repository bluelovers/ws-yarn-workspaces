"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWsCopyStaticFiles = getWsCopyStaticFiles;
/**
 * 獲取工作區複製靜態檔案配置
 *
 * 此模組提供獲取工作區層級操作的合併靜態檔案映射的函數。
 *
 * @module wsCopyStaticFiles
 */
const const_1 = require("../const");
const reMapStaticFilesMapArray_1 = require("../reMapStaticFilesMapArray");
/**
 * 工作區檔案的重新映射配置
 *
 * 將目標檔案名稱映射到其模板對應項。
 *
 * 這允許將模板檔案直接複製到其最終名稱。
 *
 * @deprecated
 */
const remap = {
    'tsconfig.json': 'tsconfig.json.tpl',
    'lerna.json': 'lerna.json.tpl',
    'pnpm-workspace.yaml': 'pnpm-workspace.yaml.tpl',
};
/**
 * 獲取工作區操作的合併靜態檔案映射
 *
 * 合併所有靜態檔案映射（預設、僅根目錄和僅工作區根目錄）並應用模板檔案的重新映射。
 *
 * 此函數對於設置包含所有必要配置檔案的完整工作區非常有用。
 *
 * @returns 具有重新映射條目的合併靜態檔案映射
 *
 * @example
 * ```typescript
 * import { getWsCopyStaticFiles } from '@yarn-tool/static-file';
 *
 * // 獲取工作區設置的所有靜態檔案
 * const files = getWsCopyStaticFiles();
 *
 * // 返回的映射包括：
 * // - 套件層級檔案（.gitignore、.npmignore 等）
 * // - 根目錄層級檔案（lerna.json、pnpm-workspace.yaml 等）
 * // - 工作區根目錄檔案（__root_ws.ts、jest-preset.js 等）
 * ```
 */
function getWsCopyStaticFiles() {
    return (0, reMapStaticFilesMapArray_1.reMapStaticFilesMapArray)([
        ...const_1.defaultCopyStaticFiles,
        ...const_1.defaultCopyStaticFilesRootOnly,
        ...const_1.defaultCopyStaticFilesWsRootOnly,
    ], {});
}
exports.default = getWsCopyStaticFiles;
//# sourceMappingURL=wsCopyStaticFiles.js.map