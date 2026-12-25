"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnumMergeIgnoreFilesDirection = void 0;
/**
 * ignore 檔案的合併方向 (Merge Direction)
 *
 * 決定重複規則由哪一方勝出；ignore 規則以排在後方者優先（輸出前的去重對重複規則只保留最後一筆）。
 * 成員以「勝出方」命名——名稱即重複規則的優先來源，不以先後位置暗示優先權，
 * 避免 FIRST 被誤讀為優先（實際上排在前方者會被後方蓋掉）。
 *
 * @see mergeIgnoreFiles
 */
var EnumMergeIgnoreFilesDirection;
(function (EnumMergeIgnoreFilesDirection) {
    /**
     * 重複規則以既有規則 (Snapshot) 為準（預設）
     *
     * 既有規則排在後方勝出，維持舊規則優先的行為。
     */
    EnumMergeIgnoreFilesDirection["PREFER_SNAPSHOT"] = "prefer-snapshot";
    /**
     * 重複規則以樣板規則 (Template) 為準
     *
     * 樣板規則排在後方勝出，重複規則由樣板覆寫。
     */
    EnumMergeIgnoreFilesDirection["PREFER_TEMPLATE"] = "prefer-template";
})(EnumMergeIgnoreFilesDirection || (exports.EnumMergeIgnoreFilesDirection = EnumMergeIgnoreFilesDirection = {}));
//# sourceMappingURL=types.js.map