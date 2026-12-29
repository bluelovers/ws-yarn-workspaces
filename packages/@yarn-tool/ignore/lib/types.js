"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnumLineType = exports.DEFAULT_IGNORE_FILE_NAMES = exports.EnumConst = void 0;
var EnumConst;
(function (EnumConst) {
    /**
     * 未指定 `startCount` 時的預設值：檔案頂端不補空行
     */
    EnumConst[EnumConst["DEFAULT_START_COUNT"] = 0] = "DEFAULT_START_COUNT";
    /**
     * 連續空行的上限，超過此數量的空行會被縮減到此數量
     */
    EnumConst[EnumConst["MAX_BLANK_LINES"] = 3] = "MAX_BLANK_LINES";
    /**
     * 註解的前綴
     */
    EnumConst["COMMENT_PREFIX"] = "#";
    /**
     * 負規則的前綴
     */
    EnumConst["NEG_PREFIX"] = "!";
})(EnumConst || (exports.EnumConst = EnumConst = {}));
/**
 * 搜尋 ignore 檔案時的預設檔名清單
 */
exports.DEFAULT_IGNORE_FILE_NAMES = [
    '.gitignore',
    '.npmignore',
    '.eslintignore',
    '.prettierignore',
    '.stylelintignore',
    '.dockerignore',
];
/** 單一行的類型 */
var EnumLineType;
(function (EnumLineType) {
    EnumLineType["Comment"] = "comment";
    EnumLineType["Blank"] = "blank";
    EnumLineType["Pattern"] = "pattern";
})(EnumLineType || (exports.EnumLineType = EnumLineType = {}));
//# sourceMappingURL=types.js.map