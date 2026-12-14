"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatConversionReport = formatConversionReport;
exports.formatConversionJson = formatConversionJson;
const node_path_1 = require("node:path");
const types_1 = require("./types");
const plan_1 = require("./plan");
/**
 * 單邊顯示的長度上限，過長的 script 內容截斷，避免一行撐爆報告
 */
const SIDE_LIMIT = 60;
/**
 * 處置說明的長度上限；說明本身就要給出做法，因此給足長度不輕易截斷
 */
const MESSAGE_LIMIT = 160;
/**
 * 將多行片段收斂成單行並截斷到顯示上限
 *
 * @param text - 片段文字
 * @param limit - 顯示上限
 * @returns 單行文字
 */
function singleLine(text, limit) {
    const flat = text.replace(/\s+/g, ' ').trim();
    return flat.length > limit ? `${flat.slice(0, limit - 3)}...` : flat;
}
/**
 * 取相對於 workspace 根目錄的路徑，避免報告充斥重複的完整路徑
 *
 * @param root - workspace 根目錄
 * @param file - 檔案路徑
 * @returns 相對路徑
 */
function toRelativePath(root, file) {
    return (0, node_path_1.relative)(root, file).replace(/\\/g, '/') || '.';
}
/**
 * 依處置方式把發現分成兩組，文字與 JSON 報告共用同一份分組
 *
 * @param plan - 轉換計畫
 * @returns 自動改寫與人工待辦兩組發現
 */
function partitionFindings(plan) {
    const findings = (0, plan_1.listConversionFindings)(plan);
    return {
        auto: findings.filter((finding) => finding.disposition === types_1.EnumConversionDisposition.AUTO),
        manual: findings.filter((finding) => finding.disposition === types_1.EnumConversionDisposition.MANUAL),
    };
}
/**
 * 輸出單筆發現：自動改寫呈現改寫前後，人工待辦先給原文再給處置說明
 *
 * @param lines - 輸出緩衝
 * @param finding - 單筆發現
 */
function appendFinding(lines, finding) {
    lines.push(`  ${finding.location}`);
    if (finding.disposition === types_1.EnumConversionDisposition.AUTO) {
        const after = finding.after === undefined ? '(removed)' : singleLine(finding.after, SIDE_LIMIT);
        lines.push(`    ${singleLine(finding.before, SIDE_LIMIT)} -> ${after}`);
    }
    else {
        if (finding.before !== '') {
            lines.push(`    ${singleLine(finding.before, SIDE_LIMIT)}`);
        }
        lines.push(`  [!] ${singleLine(finding.message, MESSAGE_LIMIT)}`);
    }
}
/**
 * 依檔案分組輸出發現：檔案路徑頂格當作模組標頭，模組之間以空行分隔
 *
 * @param lines - 輸出緩衝
 * @param root - workspace 根目錄，用於換算相對路徑
 * @param findings - 發現清單
 */
function appendFindings(lines, root, findings) {
    let currentFile;
    for (const finding of findings) {
        if (finding.file !== currentFile) {
            if (currentFile !== undefined) {
                lines.push('');
            }
            currentFile = finding.file;
            lines.push(toRelativePath(root, finding.file));
        }
        appendFinding(lines, finding);
    }
}
/**
 * 預設模式：每個模組一行統計，只展開需要人工確認的發現
 *
 * @param lines - 輸出緩衝
 * @param root - workspace 根目錄，用於換算相對路徑
 * @param files - 全部轉換結果
 */
function appendModuleSummaries(lines, root, files) {
    let emitted = false;
    for (const file of files) {
        const auto = file.findings.filter((finding) => finding.disposition === types_1.EnumConversionDisposition.AUTO).length;
        const manual = file.findings.length - auto;
        if (auto === 0 && manual === 0) {
            continue;
        }
        if (emitted) {
            lines.push('');
        }
        emitted = true;
        lines.push(`${toRelativePath(root, file.file)}  auto ${auto}, manual ${manual}`);
        for (const finding of file.findings) {
            if (finding.disposition === types_1.EnumConversionDisposition.AUTO) {
                continue;
            }
            appendFinding(lines, finding);
        }
    }
}
/**
 * 產生文字報告：預設只出模組統計與人工待辦，`verbose` 才逐筆列出自動改寫
 *
 * @param plan - 轉換計畫
 * @param options - 報告格式化選項
 * @returns 報告文字
 */
function formatConversionReport(plan, options) {
    const { auto: autoFindings, manual: manualFindings } = partitionFindings(plan);
    const body = [];
    if (options.verbose) {
        body.push(`auto-converted (${autoFindings.length})`);
        if (autoFindings.length > 0) {
            body.push('');
            appendFindings(body, plan.root, autoFindings);
        }
        body.push('', `needs manual review (${manualFindings.length})`);
        if (manualFindings.length > 0) {
            body.push('');
            appendFindings(body, plan.root, manualFindings);
        }
    }
    else {
        appendModuleSummaries(body, plan.root, plan.files);
    }
    const lines = [
        'yarn -> pnpm conversion',
        `root: ${plan.root}`,
        `mode: ${options.applied ? 'applied' : 'dry-run'}`,
    ];
    if (body.length > 0) {
        lines.push('', ...body);
    }
    lines.push('', `summary: ${autoFindings.length} auto, ${manualFindings.length} manual, `
        + `${options.written.length} written, `
        + `${plan.files.filter((file) => file.changed).length} changed`);
    return lines.join('\n');
}
/**
 * 產生 JSON 報告，供腳本後續處理；不受 `verbose` 影響，一律完整輸出
 *
 * @param plan - 轉換計畫
 * @param options - 報告格式化選項
 * @returns JSON 文字
 */
function formatConversionJson(plan, options) {
    const { auto, manual } = partitionFindings(plan);
    return JSON.stringify({
        root: plan.root,
        applied: options.applied,
        written: options.written,
        auto: auto.length,
        manual: manual.length,
        files: plan.files.map((file) => ({
            kind: file.kind,
            file: file.file,
            changed: file.changed,
            findings: file.findings,
        })),
    }, null, 2);
}
//# sourceMappingURL=report.js.map