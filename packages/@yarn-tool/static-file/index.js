"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.copyStaticFiles = void 0;
/**
 * 用於將靜態配置檔案複製到 yarn 工作區專案的工具。
 *
 * 此套件提供將預定義的靜態檔案（如 .gitignore、tsconfig.json 等）
 * 複製到目標目錄的功能。
 *
 * @packageDocumentation
 *
 * @example
 * ```typescript
 * import { copyStaticFiles } from '@yarn-tool/static-file';
 *
 * // 將預設靜態檔案複製到當前目錄
 * copyStaticFiles({
 *   cwd: process.cwd(),
 *   overwrite: true
 * });
 * ```
 */
const copyStaticFiles_1 = require("./lib/copyStaticFiles");
Object.defineProperty(exports, "copyStaticFiles", { enumerable: true, get: function () { return copyStaticFiles_1.copyStaticFiles; } });
exports.default = copyStaticFiles_1.copyStaticFiles;
//# sourceMappingURL=index.js.map