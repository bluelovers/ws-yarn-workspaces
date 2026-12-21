"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatWsPkgTestFileResult = formatWsPkgTestFileResult;
/**
 * CLI 報告每段最多列出的檔案數；超出部分以摘要行帶過，
 * 避免大套件的清單淹沒整份報告。
 */
const WS_PKG_CLI_FILE_DISPLAY_LIMIT = 5;
/**
 * 報告頂部的取樣聲明：偵測為快速取樣，所列檔案不代表套件的完整內容。
 */
const WS_PKG_CLI_SAMPLE_NOTE = 'Note: files are a quick detection sample, not the complete contents.';
/**
 * 排出任一偵測段落的摘要：不存在時回傳 none found，
 * 存在時列出檔案數與副檔名，test 段再附加 pattern 慣例。
 */
function formatSection(section, patterns) {
    var _a;
    if (!section.exists) {
        return 'none found';
    }
    const summary = [
        `${section.files.length} ${section.files.length === 1 ? 'file' : 'files'}`,
        `ext ${(_a = section.ext) !== null && _a !== void 0 ? _a : 'unknown'}`,
    ];
    if (patterns === null || patterns === void 0 ? void 0 : patterns.length) {
        summary.push(`patterns: ${patterns.join(', ')}`);
    }
    return summary.join(', ');
}
/**
 * 將檔案清單排為縮排項目，超出顯示上限者以摘要行收尾；
 * 段落不存在時清單本就為空，不輸出任何行。
 */
function formatFiles(files) {
    const shown = files.slice(0, WS_PKG_CLI_FILE_DISPLAY_LIMIT);
    const lines = shown.map(file => `    - ${file}`);
    if (files.length > shown.length) {
        lines.push(`    ... and ${files.length - shown.length} more`);
    }
    return lines;
}
/**
 * 將單一 pkg 的偵測結果排為 CLI 報告的一節；
 * 標題取 package name，無 name（單一目錄取樣）時改用套件根目錄，
 * 故該情況不再重複列出 root 行。
 */
function formatPkgResult(result) {
    const { pkgRoot, name, test, source } = result;
    const lines = [name !== null && name !== void 0 ? name : pkgRoot];
    if (name) {
        lines.push(`  root:   ${pkgRoot}`);
    }
    lines.push(`  test:   ${formatSection(test, test.patterns)}`, ...formatFiles(test.files), `  source: ${formatSection(source)}`, ...formatFiles(source.files));
    return lines.join('\n');
}
/**
 * 將逐 pkg 偵測結果排為人可讀的 CLI 報告：
 * 頂部標註取樣聲明，各節之間以空行分隔。
 */
function formatWsPkgTestFileResult(results) {
    const sections = results.map(formatPkgResult).join('\n\n');
    return `${WS_PKG_CLI_SAMPLE_NOTE}\n\n${sections}`;
}
//# sourceMappingURL=format-result.js.map