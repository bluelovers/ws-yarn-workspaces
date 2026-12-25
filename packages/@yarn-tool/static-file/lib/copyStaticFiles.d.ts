/**
 * 複製靜態檔案主函數
 *
 * 此模組提供將靜態檔案複製到目標目錄的主函數。
 *
 * @module copyStaticFiles
 */
import { ICopyStaticFilesOptions, ICopyStaticFilesOptionsRuntime, IStaticFilesMapArray, IStaticFilesMapArrayEntry } from './types';
/**
 * 將靜態檔案複製到目標目錄
 *
 * 根據提供的檔案映射配置複製靜態檔案。
 *
 * @template K - 目標檔案路徑類型
 *
 * @param options - 複製選項
 * @param options.cwd - 當前工作目錄（必填）
 * @param options.staticRoot - 靜態檔案根目錄（預設為套件根目錄）
 * @param options.overwrite - 是否覆蓋已存在的檔案
 * @param options.file_map - 自訂檔案映射配置
 * @param options.ignoreFilesSnapshot - reset 前建立的既有 ignore 檔快照；提供時啟用自動合併
 * @param options.mergeIgnoreFilesDirection - ignore 檔案合併方向 (Merge Direction)，預設樣板規則在前、既有規則在後
 *
 * @returns 成功複製的條目陣列
 *
 * @throws {TypeError} 當 options.cwd 不是有效的字串時
 * @throws {TypeError} 當 options.cwd 目錄不存在時
 * @throws {TypeError} 當 file_map 無效時
 *
 * @see mergeIgnoreFiles
 *
 * @example
 * ```typescript
 * import { copyStaticFiles } from '@yarn-tool/static-file';
 *
 * // 複製預設靜態檔案到當前目錄
 * copyStaticFiles({
 *   cwd: process.cwd(),
 *   overwrite: true
 * });
 *
 * // 使用自訂檔案映射複製
 * copyStaticFiles({
 *   cwd: '/path/to/project',
 *   file_map: [
 *     ['.gitignore', 'file/gitignore'],
 *     ['README.md', 'file/README.md']
 *   ]
 * });
 * ```
 */
export declare function copyStaticFiles<K extends string>(options: ICopyStaticFilesOptions<K>): IStaticFilesMapArray<K>;
/**
 * 驗證並補齊複製選項
 *
 * 回傳的選項保證 cwd 為已存在的字串、file_map 已解析成陣列、staticRoot 已有明確值。
 *
 * @template K - 目標檔案路徑類型
 *
 * @param options - 呼叫端傳入的原始選項
 * @returns 補齊預設值後的選項
 *
 * @throws {TypeError} 當 cwd 不是字串或目錄不存在、或 file_map 解析結果為空時
 *
 * @example
 * ```typescript
 * import { _handleCopyStaticFilesOptions } from '@yarn-tool/static-file/lib/copyStaticFiles';
 *
 * // 只需傳入必填的 cwd，其餘取預設值
 * const options = _handleCopyStaticFilesOptions({ cwd: '/path/to/project' });
 *
 * console.log(options.staticRoot); // 本套件的 file/ 目錄
 * console.log(options.file_map);   // 預設靜態檔案清單
 * ```
 */
export declare function _handleCopyStaticFilesOptions<K extends string>(options: ICopyStaticFilesOptions<K>): ICopyStaticFilesOptionsRuntime<K>;
/**
 * 逐項產出可複製的靜態檔案
 *
 * 只負責驗證、解析與過濾，本身不寫入任何檔案；是否複製由呼叫端決定（執行 yield 出來的 copy()）。
 *
 * @template K - 目標檔案路徑類型
 *
 * @param options - 複製選項
 * @yields 解析完成的條目、其複製資訊與複製動作
 *
 * @throws {TypeError} 當選項驗證失敗時
 * @throws {Error} 當來源靜態檔案不存在時
 *
 * @example
 * ```typescript
 * import { _copyStaticFilesCoreListGenerator } from '@yarn-tool/static-file/lib/copyStaticFiles';
 *
 * for (const { entry, runtime, copy } of _copyStaticFilesCoreListGenerator({ cwd: '/path/to/project' }))
 * {
 *   console.log(entry[0], '=>', runtime.targetFileFull);
 *
 *   // 決定權交給呼叫端；不呼叫 copy() 就不會寫入任何檔案
 *   copy();
 * }
 * ```
 */
export declare function _copyStaticFilesCoreListGenerator<K extends string>(options: ICopyStaticFilesOptions<K>): Generator<{
    entry: IStaticFilesMapArrayEntry<K>;
    runtime: import("./types").IStaticFilesEntryRuntime<K>;
    copy(): void;
}, void, unknown>;
