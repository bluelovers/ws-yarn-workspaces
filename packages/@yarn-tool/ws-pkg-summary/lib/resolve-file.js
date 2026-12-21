"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isCompiledArtifact = isCompiledArtifact;
exports.resolveTestFilePatterns = resolveTestFilePatterns;
exports.resolveFileExt = resolveFileExt;
const node_fs_1 = require("node:fs");
const const_1 = require("./const");
/**
 * 判斷是否為編譯產物 (Build Artifact)：
 * 宣告檔 (Declaration)（ext 形如 .d.ts）僅在同目錄存在同語言副檔名原始檔（index.ts）時排除；
 * 其餘檔案在同 basename 存在優先序更高的原始檔副檔名時排除
 * （如 options.spec.ts 存在時的 options.spec.js）。
 * 最高優先序（.ts）與未知副檔名永遠視為原始檔，不發起檔案系統檢查。
 */
function isCompiledArtifact(root, entry, ext) {
    const base = entry.path.slice(0, entry.path.length - ext.length);
    /**
     * 宣告檔的原始檔為同 basename 的語言副檔名檔案（.d.ts → .ts）
     */
    if (ext.startsWith('.d.')) {
        return (0, node_fs_1.existsSync)(`${root}/${base}${ext.slice(2)}`);
    }
    const rank = const_1.WS_PKG_FILE_EXT_PRIORITY.indexOf(ext);
    if (rank <= 0) {
        return false;
    }
    return const_1.WS_PKG_FILE_EXT_PRIORITY.slice(0, rank).some(candidate => (0, node_fs_1.existsSync)(`${root}/${base}${candidate}`));
}
/**
 * 收集取樣中出現過的命名慣例並去重：中綴 pattern 慣例依 EnumTestFilePattern 宣告序、
 * 測試設定檔 (Test Config) 依 EnumTestFileConfig 宣告序，兩類前後分段排列；
 * 多種慣例並存時全部回傳，交由呼叫端自行裁決。
 */
function resolveTestFilePatterns(parsed) {
    const detected = new Set(parsed.map(({ pattern }) => pattern));
    return [
        ...Object.values(const_1.EnumTestFilePattern).filter(pattern => detected.has(pattern)),
        ...Object.values(const_1.EnumTestFileConfig).filter(pattern => detected.has(pattern)),
    ];
}
/**
 * 取樣中若存在 .ts 一律優先採用；其餘候選依出現次數最多者判定，
 * 次數相同才依 WS_PKG_FILE_EXT_PRIORITY 序裁決，未知副檔名排最後。
 */
function resolveFileExt(exts) {
    var _a;
    const counts = new Map();
    for (const ext of exts) {
        counts.set(ext, ((_a = counts.get(ext)) !== null && _a !== void 0 ? _a : 0) + 1);
    }
    /**
     * EnumFileExt.ts 為專案預設來源副檔名，短路回傳以跳過次數比較
     */
    if (counts.has(const_1.EnumFileExt.ts)) {
        return const_1.EnumFileExt.ts;
    }
    let resolved = null;
    let resolvedCount = 0;
    let resolvedRank = Number.POSITIVE_INFINITY;
    for (const [ext, count] of counts) {
        const rank = const_1.WS_PKG_FILE_EXT_PRIORITY.indexOf(ext);
        const normalizedRank = rank === -1 ? const_1.WS_PKG_FILE_EXT_PRIORITY.length : rank;
        if (count > resolvedCount || (count === resolvedCount && normalizedRank < resolvedRank)) {
            resolved = ext;
            resolvedCount = count;
            resolvedRank = normalizedRank;
        }
    }
    return resolved;
}
//# sourceMappingURL=resolve-file.js.map