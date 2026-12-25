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
import { copyStaticFiles } from './lib/copyStaticFiles';

export { copyStaticFiles }

export default copyStaticFiles;