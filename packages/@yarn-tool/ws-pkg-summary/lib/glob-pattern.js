"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildTestFileGlobPattern = buildTestFileGlobPattern;
exports.buildSourceFileGlobPattern = buildSourceFileGlobPattern;
exports.buildTestFileGlobPatterns = buildTestFileGlobPatterns;
exports.buildSourceFileGlobPatterns = buildSourceFileGlobPatterns;
exports.buildLangFileGlobPattern = buildLangFileGlobPattern;
const const_1 = require("./const");
/**
 * 組出以大括號展開副檔名的 glob 式（如 `{ts,js}` 展開），比對值與後綴由呼叫端給定。
 */
function buildBraceGlobPattern(values, suffix) {
    return `**/*.{${values.join(',')}}${suffix}`;
}
/**
 * 組出同時涵蓋所有 pattern 慣例的單一 glob 式，比對值一律取自 EnumTestFilePattern。
 */
function buildTestFileGlobPattern() {
    return buildBraceGlobPattern(Object.values(const_1.EnumTestFilePattern), '.*');
}
/**
 * 組出涵蓋所有候選副檔名的原始碼 glob 式，候選集合取自 WS_PKG_FILE_EXT_PRIORITY（單一來源）。
 */
function buildSourceFileGlobPattern() {
    return buildBraceGlobPattern(const_1.WS_PKG_FILE_EXT_PRIORITY.map(ext => ext.slice(1)), '');
}
/**
 * 組出測試檔的取樣式組：純 .ts 段以 pattern 慣例搭配 .ts 後綴，
 * 其餘段沿用完整式並負向排除純 .ts；宣告檔 (.d.ts) 不匹配該負向式，
 * 因此保留於其餘段。
 */
function buildTestFileGlobPatterns() {
    const ts = buildBraceGlobPattern(Object.values(const_1.EnumTestFilePattern), `.${const_1.EnumFileExt.ts.slice(1)}`);
    return {
        ts,
        other: [buildTestFileGlobPattern(), `!${ts}`],
    };
}
/**
 * 組出原始碼的取樣式組：其餘段直接列舉除純 .ts 外的已知副檔名（含宣告檔 .d.ts）；
 * 不以負向式切分是因為純 .ts 的式連宣告檔一併命中，
 * 負向排除會把宣告檔一併推出其餘段。
 */
function buildSourceFileGlobPatterns() {
    return {
        ts: `**/*${const_1.EnumFileExt.ts}`,
        other: [buildBraceGlobPattern(const_1.WS_PKG_FILE_EXT_OTHER.map(ext => ext.slice(1)), '')],
    };
}
/**
 * 組出涵蓋所有一般語言副檔名的單一 glob 式，
 * 候選集合取自 EnumLangFileExt（單一來源）。
 */
function buildLangFileGlobPattern() {
    return buildBraceGlobPattern(Object.values(const_1.EnumLangFileExt).map(ext => ext.slice(1)), '');
}
//# sourceMappingURL=glob-pattern.js.map