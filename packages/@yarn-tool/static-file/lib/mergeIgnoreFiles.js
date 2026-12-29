"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultMergeIgnoreFiles = void 0;
exports._isIgnoreFileForMerge = _isIgnoreFileForMerge;
exports._readIgnoreFilesSnapshot = _readIgnoreFilesSnapshot;
exports.mergeIgnoreFiles = mergeIgnoreFiles;
/**
 * 將 ignore 檔案與靜態樣板合併
 *
 * resetStaticFiles 會先刪除正式的 ignore 檔（.gitignore / .npmignore 等）再重新複製樣板，
 * 既有規則會因此遺失；此模組在 reset 之前先取樣，並在複製完成後把取樣內容合併回去。
 *
 * @module mergeIgnoreFiles
 */
const IgnoreFile_1 = require("@yarn-tool/ignore/lib/IgnoreFile");
const detect_header_1 = require("@yarn-tool/ignore/lib/preset/detect-header");
const types_1 = require("@yarn-tool/ignore/lib/types");
const fs_extra_1 = require("fs-extra");
const path_1 = require("path");
const types_2 = require("./types");
/**
 * 需要參與自動合併的 ignore 檔案名稱
 *
 * 只列「忽略規則」類型的檔案；一般設定檔（如 .editorconfig）不適用行合併語意。
 *
 * @see _isIgnoreFileForMerge
 */
exports.defaultMergeIgnoreFiles = [
    '.gitignore',
    '.npmignore',
    '.eslintignore',
    '.nowignore',
];
/**
 * 判斷目標檔案是否為需要合併的 ignore 檔案
 *
 * 以 basename 比對，讓位於子目錄（如 test/.gitignore）的 ignore 檔同樣被涵蓋。
 *
 * @param targetFile - 目標檔案路徑（相對於 cwd）
 * @returns 是否需要合併
 */
function _isIgnoreFileForMerge(targetFile) {
    return exports.defaultMergeIgnoreFiles.includes((0, path_1.basename)(targetFile));
}
/**
 * 在 reset 之前讀取現有 ignore 檔案並建立快照
 *
 * 快照以記憶體中的 IgnoreFile 保存，後續即使檔案被刪除也不受影響；
 * 檔案不存在時不列入快照，合併階段會因此略過該檔案。
 *
 * @param cwd - 目標目錄
 * @returns 以相對目標路徑為鍵的快照
 *
 * @see mergeIgnoreFiles
 */
function _readIgnoreFilesSnapshot(cwd) {
    const snapshot = new Map();
    for (const targetFile of exports.defaultMergeIgnoreFiles) {
        const targetFileFull = (0, path_1.resolve)(cwd, targetFile);
        /**
         * 尚未存在的 ignore 檔沒有既有規則可保留，無需取樣
         */
        if (!(0, fs_extra_1.existsSync)(targetFileFull)) {
            continue;
        }
        snapshot.set(targetFile, IgnoreFile_1.IgnoreFile.from(targetFileFull, {
            endCount: true,
            detectHeader: detect_header_1.detectHeaderAdvanced,
        }));
    }
    return snapshot;
}
/**
 * 將快照內容合併回複製後的 ignore 檔
 *
 * 合併方向 (Merge Direction) 由 mergeIgnoreFilesDirection 決定，兩種方向都同時保留樣板規則與既有規則，
 * 差別在重複規則由哪一方優先：
 * - EnumMergeIgnoreFilesDirection.PREFER_SNAPSHOT（預設）：重複規則由既有規則勝出
 * - EnumMergeIgnoreFilesDirection.PREFER_TEMPLATE：重複規則由樣板規則勝出
 *
 * ignore 規則以排在後方者優先，且輸出前的去重對重複規則只保留最後一筆，因此排在後方的來源即為勝出方。
 */
function mergeIgnoreFiles(options) {
    var _a;
    const { cwd, file_map, ignoreFilesSnapshot, mergeIgnoreFilesDirection } = options;
    /**
     * 未提供快照代表停用合併，維持單純的複製結果
     */
    if (!(ignoreFilesSnapshot === null || ignoreFilesSnapshot === void 0 ? void 0 : ignoreFilesSnapshot.size)) {
        return;
    }
    for (const entry of file_map) {
        const [targetFile] = entry;
        /**
         * 非 ignore 檔案維持原本的複製行為，不做行合併
         */
        if (!_isIgnoreFileForMerge(targetFile)) {
            continue;
        }
        /**
         * 取樣時該檔案不存在，沒有既有規則需要保留
         */
        const oldIgnoreFile = (_a = ignoreFilesSnapshot.get((0, path_1.basename)(targetFile))) === null || _a === void 0 ? void 0 : _a.clone();
        if (!oldIgnoreFile) {
            continue;
        }
        const targetFileFull = (0, path_1.resolve)(cwd, targetFile);
        /**
         * 複製後仍不存在代表對應樣板缺失，維持原狀不寫入
         */
        if (!(0, fs_extra_1.existsSync)(targetFileFull)) {
            continue;
        }
        /**
         * B = 複製後的目標檔，內容為最新樣板
         */
        const copiedIgnoreFile = IgnoreFile_1.IgnoreFile.from(targetFileFull, {
            endCount: true,
            detectHeader: detect_header_1.detectHeaderAdvanced,
        });
        /**
         * 依合併方向 (Merge Direction) 決定基底與併入來源——勝出方必為接在後方者：
         *
         * 樣板規則勝出 (PREFER_TEMPLATE) 時以既有規則為基底、樣板規則接在後方；
         * 既有規則勝出 (PREFER_SNAPSHOT，預設) 時以樣板為基底、既有規則接在後方。
         *
         * 抬頭 (file header) 以 if-missing 合併：基底已有抬頭則保留，
         * 基底無抬頭時才取來源的抬頭。
         */
        const mergedIgnoreFile = mergeIgnoreFilesDirection === types_2.EnumMergeIgnoreFilesDirection.PREFER_TEMPLATE
            ? oldIgnoreFile.addList(copiedIgnoreFile, { force: true, headerMode: types_1.EnumIgnoreFileAddHeaderMode.IF_MISSING })
            : copiedIgnoreFile.addList(oldIgnoreFile, { force: true, headerMode: types_1.EnumIgnoreFileAddHeaderMode.IF_MISSING });
        /**
         * 寫回目標檔；靜態樣板本身不受影響
         */
        mergedIgnoreFile.outputFile(targetFileFull);
    }
}
//# sourceMappingURL=mergeIgnoreFiles.js.map