"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnumLineType = exports.DEFAULT_IGNORE_FILE_NAMES = exports.EnumIgnoreFileAddHeaderOrder = exports.EnumIgnoreFileAddHeaderMode = exports.EnumConst = void 0;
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
 * {@link IgnoreFile.addList} 取用輸入檔案抬頭 (file header) 的時機
 */
var EnumIgnoreFileAddHeaderMode;
(function (EnumIgnoreFileAddHeaderMode) {
    /**
     * 預設：不取用輸入抬頭，base 的抬頭不動
     */
    EnumIgnoreFileAddHeaderMode["NONE"] = "none";
    /**
     * 以輸入抬頭覆蓋 base 的抬頭
     */
    EnumIgnoreFileAddHeaderMode["OVERWRITE"] = "overwrite";
    /**
     * base 無抬頭時才寫入輸入抬頭；已有抬頭則不動
     */
    EnumIgnoreFileAddHeaderMode["IF_MISSING"] = "if-missing";
})(EnumIgnoreFileAddHeaderMode || (exports.EnumIgnoreFileAddHeaderMode = EnumIgnoreFileAddHeaderMode = {}));
/**
 * 多個輸入同時帶抬頭時，哪一個輸入的抬頭生效
 */
var EnumIgnoreFileAddHeaderOrder;
(function (EnumIgnoreFileAddHeaderOrder) {
    /**
     * 第一個帶抬頭的輸入生效，後續忽略
     */
    EnumIgnoreFileAddHeaderOrder["FIRST"] = "first";
    /**
     * 最後一個帶抬頭的輸入生效（預設）
     */
    EnumIgnoreFileAddHeaderOrder["LAST"] = "last";
})(EnumIgnoreFileAddHeaderOrder || (exports.EnumIgnoreFileAddHeaderOrder = EnumIgnoreFileAddHeaderOrder = {}));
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