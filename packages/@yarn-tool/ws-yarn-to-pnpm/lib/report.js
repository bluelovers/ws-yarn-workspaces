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
 * 依鍵值把清單分組並保留出現順序
 *
 * @param items - 待分組清單
 * @param key - 取出分組鍵值
 * @returns 鍵值 → 該鍵值下的項目
 */
function groupBy(items, key) {
    const groups = new Map();
    for (const item of items) {
        const group = groups.get(key(item));
        if (group) {
            group.push(item);
        }
        else {
            groups.set(key(item), [item]);
        }
    }
    return groups;
}
/**
 * 輸出一筆自動改寫：位置與改寫前後
 *
 * @param lines - 輸出緩衝
 * @param finding - 單筆發現
 */
function appendAutoFinding(lines, finding) {
    const after = finding.after === undefined ? '(removed)' : singleLine(finding.after, SIDE_LIMIT);
    lines.push(`  ${finding.location}`);
    lines.push(`    ${singleLine(finding.before, SIDE_LIMIT)} -> ${after}`);
}
/**
 * 輸出一組已分組的人工待辦：說明只出現一次並標示筆數，下方列出每筆的位置與原文
 *
 * @param lines - 輸出緩衝
 * @param manual - 同一範圍的人工待辦
 */
function appendManualGroups(lines, manual) {
    for (const [message, items] of groupBy(manual, (finding) => finding.message)) {
        lines.push(`  [!] ${singleLine(message, MESSAGE_LIMIT)} (${items.length})`);
        for (const item of items) {
            const original = item.before === '' ? '' : `  ${singleLine(item.before, SIDE_LIMIT)}`;
            lines.push(`    ${item.location}${original}`);
        }
    }
}
/**
 * 依檔案分組輸出人工待辦，模組之間以空行分隔，組內再依說明分組
 *
 * @param lines - 輸出緩衝
 * @param root - workspace 根目錄，用於換算相對路徑
 * @param manual - 人工待辦清單
 */
function appendManualByFile(lines, root, manual) {
    let first = true;
    for (const [file, items] of groupBy(manual, (finding) => finding.file)) {
        if (!first) {
            lines.push('');
        }
        first = false;
        lines.push(toRelativePath(root, file));
        appendManualGroups(lines, items);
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
        appendAutoFinding(lines, finding);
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
        const manual = file.findings.filter((finding) => finding.disposition === types_1.EnumConversionDisposition.MANUAL);
        const auto = file.findings.length - manual.length;
        if (auto === 0 && manual.length === 0) {
            continue;
        }
        if (emitted) {
            lines.push('');
        }
        emitted = true;
        lines.push(`${toRelativePath(root, file.file)}  auto ${auto}, manual ${manual.length}`);
        appendManualGroups(lines, manual);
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
            appendManualByFile(body, plan.root, manualFindings);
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
    /**
     * dry-run 只是預覽，於結尾提醒尚未寫入，避免誤以為轉換已完成
     */
    if (!options.applied) {
        lines.push('', 'warning: dry-run, no file written; run again with --write to apply');
    }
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