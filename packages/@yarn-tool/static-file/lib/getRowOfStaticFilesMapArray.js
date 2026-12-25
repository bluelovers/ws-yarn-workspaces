"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRowOfStaticFilesMapArray = getRowOfStaticFilesMapArray;
const parseStaticMap_1 = require("./parseStaticMap");
/**
 * 從靜態檔案映射陣列獲取特定行
 *
 * 根據目標檔案鍵從靜態檔案映射中檢索特定條目。
 *
 * @template T - 靜態檔案映射類型
 * @template K - 目標檔案鍵類型
 *
 * @param file_map - 靜態檔案映射（陣列或記錄格式）
 * @param key - 要搜尋的目標檔案鍵
 *
 * @returns 匹配的條目，如果未找到則返回 undefined
 *
 * @example
 * ```typescript
 * import { getRowOfStaticFilesMapArray } from '@yarn-tool/static-file';
 * import { defaultCopyStaticFiles } from '@yarn-tool/static-file/lib/const';
 *
 * // 獲取 .gitignore 的條目
 * const entry = getRowOfStaticFilesMapArray(defaultCopyStaticFiles, '.gitignore');
 * // 返回：['.gitignore', 'file/gitignore']
 *
 * // 獲取 tsconfig.json.tpl 的條目
 * const tsconfigEntry = getRowOfStaticFilesMapArray(defaultCopyStaticFiles, 'tsconfig.json.tpl');
 * // 返回：['tsconfig.json.tpl', 'file/tsconfig.json.tpl', 'tsconfig.json']
 * ```
 */
function getRowOfStaticFilesMapArray(file_map, key) {
    return (0, parseStaticMap_1.parseStaticMap)(file_map).find(a => a[0] === key);
}
//# sourceMappingURL=getRowOfStaticFilesMapArray.js.map