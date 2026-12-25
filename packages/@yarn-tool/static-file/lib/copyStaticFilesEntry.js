"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports._copyStaticFilesEntryCore = _copyStaticFilesEntryCore;
exports._copyStaticFilesEntryCoreCopy = _copyStaticFilesEntryCoreCopy;
exports.copyStaticFilesEntry = copyStaticFilesEntry;
const path_1 = require("path");
const fs_extra_1 = require("fs-extra");
const __root_1 = require("../__root");
/**
 * 解析單個靜態檔案條目的複製資訊
 *
 * 只做路徑解析與存在性檢查，不寫入任何檔案；真正的複製交給 _copyStaticFilesEntryCoreCopy。
 *
 * @param entry - 靜態檔案條目
 * @param entry.0 - targetFile：目標檔案路徑
 * @param entry.1 - staticFile：來源靜態檔案路徑
 * @param entry.2 - detectFile：可選的檢測檔案
 *
 * @param cwd - 當前工作目錄
 * @param staticRoot - 靜態檔案根目錄（預設為套件根目錄）
 * @param overwrite - 是否覆蓋已存在的檔案（預設為 false）
 *
 * @returns 解析後的複製資訊；被 detectFile 跳過時回傳 undefined
 * @throws {Error} 當來源靜態檔案不存在時
 *
 * @example
 * ```typescript
 * import { _copyStaticFilesEntryCore, _copyStaticFilesEntryCoreCopy } from '@yarn-tool/static-file/lib/copyStaticFilesEntry';
 *
 * // 複製單個檔案
 * const runtime = _copyStaticFilesEntryCore(
 *   ['.gitignore', 'file/gitignore'],
 *   '/path/to/project',
 *   '/path/to/static/root',
 *   false,
 * );
 *
 * if (runtime)
 * {
 *   _copyStaticFilesEntryCoreCopy(runtime);
 * }
 *
 * // 使用檢測檔案：正式設定檔已存在時跳過
 * _copyStaticFilesEntryCore(
 *   ['tsconfig.json', 'file/tsconfig.json.tpl', 'tsconfig.json'],
 *   '/path/to/project',
 * );
 * // 專案已有 tsconfig.json 時回傳 undefined
 * ```
 */
function _copyStaticFilesEntryCore(entry, cwd, staticRoot = __root_1.__STATIC_ROOT, overwrite) {
    const [targetFile, staticFile, detectFile] = entry;
    /**
     * 檢查檢測檔案 (detect file) 是否存在，存在即跳過複製
     *
     * 用於「範本檔」情境：專案已有正式設定檔時不應被樣板覆蓋
     */
    if (detectFile === null || detectFile === void 0 ? void 0 : detectFile.length) {
        const fc = (0, path_1.resolve)(cwd, detectFile);
        if ((0, fs_extra_1.existsSync)(fc)) {
            return;
        }
    }
    /**
     * 解析來源檔案路徑
     *
     * 以靜態根目錄為基準，樣板路徑可為巢狀（如 file/test/…）
     */
    const fb = (0, path_1.resolve)(staticRoot, staticFile);
    /**
     * 驗證來源檔案是否存在
     *
     * 來源缺失代表清單與 file/ 目錄不同步，應立即失敗而非複製出殘缺結果
     */
    if (!(0, fs_extra_1.existsSync)(fb)) {
        throw new Error(`file not exists. ${fb}`);
    }
    /**
     * 解析目標檔案路徑
     */
    const fa = (0, path_1.resolve)(cwd, targetFile);
    return {
        targetFile,
        staticFile,
        targetFileFull: fa,
        staticFileFull: fb,
        overwrite: overwrite || false,
    };
}
/**
 * 執行單個靜態檔案的實際複製
 *
 * @param runtime - _copyStaticFilesEntryCore 解析出的複製資訊
 * @throws {TypeError} 當 runtime 為 undefined 時（detectFile 命中）
 */
function _copyStaticFilesEntryCoreCopy(runtime) {
    /**
     * 確保目標目錄存在
     *
     * 目標可能位於子目錄（如 .github/workflows/），需先建立
     */
    (0, fs_extra_1.ensureDirSync)((0, path_1.dirname)(runtime.targetFileFull));
    /**
     * 複製檔案
     *
     * overwrite 預設關閉並搭配 errorOnExist: false，讓已存在的目標維持原狀且不中斷批次
     */
    (0, fs_extra_1.copySync)(runtime.staticFileFull, runtime.targetFileFull, {
        overwrite: runtime.overwrite,
        preserveTimestamps: true,
        errorOnExist: false,
    });
}
/**
 * 複製單個靜態檔案到目標目錄
 *
 * 先解析再複製；被 detectFile 跳過時不會寫入任何檔案。
 *
 * @param entry - 靜態檔案條目
 * @param entry.0 - targetFile：目標檔案路徑
 * @param entry.1 - staticFile：來源靜態檔案路徑
 * @param entry.2 - detectFile：可選的檢測檔案
 *
 * @param cwd - 當前工作目錄
 * @param staticRoot - 靜態檔案根目錄（預設為套件根目錄）
 * @param overwrite - 是否覆蓋已存在的檔案（預設為 false）
 *
 * @returns 已複製時回傳 true；被 detectFile 跳過時回傳 undefined
 * @throws {Error} 當來源靜態檔案不存在時
 *
 * @example
 * ```typescript
 * import { copyStaticFilesEntry } from '@yarn-tool/static-file/lib/copyStaticFilesEntry';
 *
 * // 複製單個檔案
 * const copied = copyStaticFilesEntry(
 *   ['.gitignore', 'file/gitignore'],
 *   '/path/to/project',
 *   '/path/to/static/root',
 *   false,
 * );
 *
 * // 使用檢測檔案：已存在則跳過
 * const skipped = copyStaticFilesEntry(
 *   ['tsconfig.json', 'file/tsconfig.json.tpl', 'tsconfig.json'],
 *   '/path/to/project',
 * );
 * // 專案已有 tsconfig.json 時 skipped 為 undefined
 * ```
 */
function copyStaticFilesEntry(entry, cwd, staticRoot = __root_1.__STATIC_ROOT, overwrite) {
    const runtime = _copyStaticFilesEntryCore(entry, cwd, staticRoot, overwrite);
    /**
     * detectFile 命中時解析結果為 undefined，此時跳過複製並回傳 undefined
     */
    if (runtime) {
        _copyStaticFilesEntryCoreCopy(runtime);
        return true;
    }
}
//# sourceMappingURL=copyStaticFilesEntry.js.map