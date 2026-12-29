"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports._normalize = _normalize;
exports._normalizeLines = _normalizeLines;
exports._normalizeValueOrArray = _normalizeValueOrArray;
exports._stringifyEndOfLine = _stringifyEndOfLine;
const util_1 = require("./util");
const crlf_normalize_1 = require("crlf-normalize");
const options_1 = require("./options");
/**
 * 去除頭尾空白，讓行與規則的比對不受多餘空白影響
 */
function _normalize(line) {
    return line.trim();
}
/**
 * 逐行去除頭尾空白，直接覆寫原陣列後回傳（不另建新陣列）
 */
function _normalizeLines(lines) {
    for (let i = 0; i < lines.length; i++) {
        lines[i] = _normalize(lines[i]);
    }
    return lines;
}
/**
 * 正規化字串或行陣列：字串回傳去除頭尾空白後的字串，
 * 陣列預設映射出新陣列，`overwrite` 為 `true` 時就地改寫原陣列
 */
function _normalizeValueOrArray(patterns, overwrite) {
    if (typeof patterns === 'string') {
        return _normalize(patterns);
    }
    else if (overwrite) {
        return _normalizeLines((0, util_1._readonlyArrayToMutable)(patterns));
    }
    return patterns.map(_normalize);
}
/**
 * 依計數還原行尾換行字串
 *
 * @param count - 要還原的換行數量
 * @param defaultCount - `count` 不可用時採用的預設值
 * @param clamp - 內部參數，轉交 `_normalizeEndCount`：`true` 時超出範圍的數字
 *   不改採預設值，而由 `_normalizeEndCount` 收斂到範圍內
 */
function _stringifyEndOfLine(count, defaultCount, clamp) {
    count = (0, options_1._normalizeEndCount)(count, defaultCount, clamp);
    return crlf_normalize_1.LF.repeat(count);
}
//# sourceMappingURL=normalize.js.map