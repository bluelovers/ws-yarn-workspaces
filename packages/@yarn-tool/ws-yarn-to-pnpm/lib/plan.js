"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildConversionPlan = buildConversionPlan;
exports.listConversionFindings = listConversionFindings;
const types_1 = require("./types");
const analyze_1 = require("./analyze");
/**
 * 依輸入種類分派給對應的轉換器
 *
 * @param input - 待轉換的檔案內容
 * @returns 轉換結果
 */
function convertInput(input) {
    if (input.kind === types_1.EnumConversionKind.WORKFLOW) {
        return (0, analyze_1.analyzeWorkflowText)(input);
    }
    return input.kind === types_1.EnumConversionKind.LERNA_JSON
        ? (0, analyze_1.analyzeLernaJson)(input)
        : (0, analyze_1.analyzePackageJson)(input);
}
/**
 * 依輸入內容建立轉換計畫，純計算不碰檔案系統
 *
 * @param root - workspace 根目錄
 * @param inputs - 待轉換的檔案內容
 * @returns 轉換計畫
 */
function buildConversionPlan(root, inputs) {
    return {
        root,
        files: inputs.map(convertInput),
    };
}
/**
 * 攤平計畫中的所有發現
 *
 * @param plan - 轉換計畫
 * @returns 發現清單
 */
function listConversionFindings(plan) {
    return plan.files.flatMap((file) => file.findings);
}
//# sourceMappingURL=plan.js.map