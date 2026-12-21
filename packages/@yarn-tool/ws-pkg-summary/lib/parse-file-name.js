"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.splitFileName = splitFileName;
exports.parseTestFileNameByName = parseTestFileNameByName;
exports.parseTestFileName = parseTestFileName;
exports.parseSourceFileName = parseSourceFileName;
exports.isDeclarationEntry = isDeclarationEntry;
const const_1 = require("./const");
/**
 * 拆解檔名片段並取副檔名（含前導點），無延伸段時 ext 為 null；
 * 宣告檔的 .d 與語言副檔名合併為單一副檔名（如 index.d.ts → .d.ts）。
 */
function splitFileName(name) {
    const segments = name.split('.');
    if (segments.length > 2 && segments[segments.length - 2] === 'd') {
        return {
            segments,
            ext: `.${segments[segments.length - 2]}.${segments[segments.length - 1]}`,
        };
    }
    return {
        segments,
        ext: segments.length > 1 ? `.${segments[segments.length - 1]}` : null,
    };
}
/**
 * 以檔名拆解測試檔為 pattern 慣例與副檔名；
 * 檔名須具備 名稱.中綴.副檔名 三段且中綴屬已知慣例，否則回傳 null。
 */
function parseTestFileNameByName(name) {
    const { segments, ext } = splitFileName(name);
    if (segments.length < 3 || !ext) {
        return null;
    }
    const pattern = segments[segments.length - 2];
    if (!Object.values(const_1.EnumTestFilePattern).includes(pattern)) {
        return null;
    }
    return {
        pattern,
        ext,
    };
}
/**
 * 拆解 glob 命中的檔名 (Entry) 為 pattern 慣例與副檔名。
 */
function parseTestFileName(entry) {
    return parseTestFileNameByName(entry.name);
}
/**
 * 解析原始檔名為副檔名組成，無延伸段時回傳 null。
 */
function parseSourceFileName(entry) {
    const { ext } = splitFileName(entry.name);
    return ext ? { ext } : null;
}
/**
 * 判定命中是否為宣告檔 (.d.ts)；宣告檔由其餘段串流取樣，
 * 純 .ts 段串流一律略過。
 */
function isDeclarationEntry(entry) {
    return splitFileName(entry.name).ext === const_1.EnumFileExt.dTs;
}
//# sourceMappingURL=parse-file-name.js.map