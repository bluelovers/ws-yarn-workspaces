"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultCopyStaticFilesTsdx = void 0;
/**
 * 預設的靜態檔案複製映射表
 *
 * 定義需要複製到目標專案的靜態檔案，每個項目為 [目標路徑, 來源路徑, ?來源檔名] 的格式。
 */
const _defaultCopyStaticFilesTsdx = [
    /**
     * 根目錄的 tsconfig.json 設定檔
     */
    ['tsconfig.json', 'file/tsconfig.tsdx.json.tpl'],
    /**
     * 測試目錄的 tsconfig.json 設定檔
     */
    ['test/tsconfig.json', 'file/test/tsconfig.json.tpl'],
    ['src/index.ts.tpl', 'file/tsdx/index.ts', 'src/index.cts'],
    /**
     * src 目錄下的 index.cts 檔案
     */
    ['src/index.cts', 'file/tsdx/index.cts'],
    /**
     * src 目錄的 tsconfig.json 設定檔
     */
    ['src/tsconfig.json', 'file/tsdx/tsconfig.json.tpl'],
];
/**
 * 凍結的預設靜態檔案映射表
 *
 * 凍結是為了避免執行期意外改動全域預設值，影響其他套件的設定流程
 */
exports.defaultCopyStaticFilesTsdx = Object.freeze(_defaultCopyStaticFilesTsdx);
//# sourceMappingURL=const-tsdx.js.map