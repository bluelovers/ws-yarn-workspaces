"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnumConversionKind = exports.EnumConversionDisposition = void 0;
/**
 * 轉換處置：區分可安全自動改寫的項目與需人工判定的項目
 */
var EnumConversionDisposition;
(function (EnumConversionDisposition) {
    /** 可安全自動改寫 */
    EnumConversionDisposition["AUTO"] = "auto";
    /** 不確定或需人工判定，僅回報不修改 */
    EnumConversionDisposition["MANUAL"] = "manual";
})(EnumConversionDisposition || (exports.EnumConversionDisposition = EnumConversionDisposition = {}));
/**
 * 轉換目標的檔案類型
 */
var EnumConversionKind;
(function (EnumConversionKind) {
    /** package.json 套件清單 */
    EnumConversionKind["PACKAGE_JSON"] = "package.json";
    /** lerna.json 設定 */
    EnumConversionKind["LERNA_JSON"] = "lerna.json";
    /** CI 工作流程 */
    EnumConversionKind["WORKFLOW"] = "workflow";
})(EnumConversionKind || (exports.EnumConversionKind = EnumConversionKind = {}));
//# sourceMappingURL=types.js.map