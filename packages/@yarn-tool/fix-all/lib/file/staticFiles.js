"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports._isAddStaticFiles = _isAddStaticFiles;
exports._isAddStaticFilesOrReset = _isAddStaticFilesOrReset;
/**
 * 判定 noStaticFiles 與 addStaticFiles 的結果
 *
 * - noStaticFiles = true 時，addStaticFiles 視為 false
 * - 兩者皆未指定時，退回 defaultValue
 *
 * @param {IStaticFilesOptionsLike} [options] - 選項物件
 * @param {boolean} [defaultValue=false] - addStaticFiles 未指定時的預設值
 * @returns {boolean} 是否要加入靜態檔案
 */
function _isAddStaticFiles(options, defaultValue) {
    var _a;
    if (options === null || options === void 0 ? void 0 : options.noStaticFiles) {
        return false;
    }
    return (_a = options === null || options === void 0 ? void 0 : options.addStaticFiles) !== null && _a !== void 0 ? _a : defaultValue;
}
/**
 * 判定 resetStaticFiles 與以上組合的結果
 *
 * resetStaticFiles = true 時會強制觸發加入（優先於 noStaticFiles / addStaticFiles）
 *
 * @param {IStaticFilesOptionsLike} [options] - 選項物件
 * @param {boolean} [defaultValue=false] - addStaticFiles 未指定時的預設值
 * @returns {boolean} 是否要加入靜態檔案
 */
function _isAddStaticFilesOrReset(options, defaultValue = false) {
    return !!(options === null || options === void 0 ? void 0 : options.resetStaticFiles) || _isAddStaticFiles(options, defaultValue);
}
//# sourceMappingURL=staticFiles.js.map