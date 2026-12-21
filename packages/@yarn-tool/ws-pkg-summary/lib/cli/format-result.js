"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatWsPkgTestFileResult = formatWsPkgTestFileResult;
const path_is_same_1 = require("path-is-same");
const read_pkg_entry_1 = require("./read-pkg-entry");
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
 * 將 scripts 與 bin 排為鍵值清單；無可用項目時只回傳 none 行。
 */
function formatPairs(key, pairs) {
    if (!pairs.length) {
        return [`  ${key}: none`];
    }
    return [
        `  ${key}:`,
        ...pairs.map(([name, value]) => `    - ${name}: ${value}`),
    ];
}
/**
 * 將單一 pkg 的偵測結果與 entry 欄位排為 CLI 報告的一節；
 * 標題取 package name，無 name（單一目錄取樣）時改用取樣根目錄，
 * 故該情況不再重複列出 root 行。
 */
function formatPkgResult(result) {
    const { root, name, manifestLocation, test, source } = result;
    const entry = (0, read_pkg_entry_1.readPkgCliEntry)(manifestLocation);
    const lines = [name !== null && name !== void 0 ? name : root];
    if (name) {
        lines.push(`  root:   ${root}`);
    }
    lines.push(...formatPairs('bin', entry.bin), ...formatPairs('scripts', entry.scripts), `  test:   ${formatSection(test, test.patterns)}`, ...formatFiles(test.files), `  source: ${formatSection(source)}`, ...formatFiles(source.files));
    return lines.join('\n');
}
/**
 * 將偵測回傳排為人可讀的 CLI 報告：
 * 頂部標註取樣聲明，輸入路徑與根目錄不同時加註 cwd，
 * 並列出已解析出的 workspace 根目錄與套件根目錄（不存在者略過），
 * 結尾標註回傳範圍，未展開 workspace 時提示可用 --workspaces；
 * 各節之間以空行分隔。
 */
function formatWsPkgTestFileResult(result) {
    var _a, _b, _c;
    /**
     * 輸入路徑與根目錄不同時加註 cwd，避免把結果誤讀為 cwd 的直接內容；
     * 根目錄解析結果列於其下，未解析出 workspace 根目錄或套件根目錄時該行略過
     */
    const context = [];
    if (!(0, path_is_same_1.pathIsSame)(result.cwd, (_b = (_a = result.rootData) === null || _a === void 0 ? void 0 : _a.root) !== null && _b !== void 0 ? _b : result.cwd)) {
        context.push(`cwd: ${result.cwd}`);
    }
    const rootData = result.rootData;
    if (rootData === null || rootData === void 0 ? void 0 : rootData.ws) {
        context.push(`ws:  ${rootData.ws}`);
    }
    if (rootData === null || rootData === void 0 ? void 0 : rootData.pkg) {
        context.push(`pkg: ${rootData.pkg}`);
    }
    const parts = [WS_PKG_CLI_SAMPLE_NOTE];
    if (context.length) {
        parts.push(context.join('\n'));
    }
    const sections = result.results.map(formatPkgResult).join('\n\n');
    if (sections) {
        parts.push(sections);
    }
    /**
     * 回傳範圍置於報告結尾：區間、總數與視窗參數並列，
     * 部分回傳與全量回傳皆可一眼看出涵蓋範圍；
     * 區間起訖取 start-from 與 start-from + display
     */
    const { startFrom, count, total } = result;
    const summary = `results: showing ( ${startFrom} to ${startFrom + count} ) of ${total}`
        + ` ( start-from ${startFrom}, display ${count} )`;
    parts.push(summary);
    /**
     * 處於 workspace 但未以 --workspaces 展開取樣時，提示可用該參數取得完整清單
     */
    if (!result.workspaces && ((_c = result.rootData) === null || _c === void 0 ? void 0 : _c.ws)) {
        parts.push('hint: use --workspaces to scan all packages of this workspace');
    }
    return parts.join('\n\n');
}
//# sourceMappingURL=format-result.js.map