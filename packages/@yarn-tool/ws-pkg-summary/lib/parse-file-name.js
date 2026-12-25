"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.splitFileName = splitFileName;
exports.parseTestFileNameByName = parseTestFileNameByName;
exports.parseTestFileName = parseTestFileName;
exports.parseLangFileName = parseLangFileName;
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
 * 以檔名拆解測試檔為命名慣例與副檔名：
 * 先以 名稱.中綴.副檔名 三段的中綴比對已知 pattern 慣例；
 * 中綴不符者改以完整 basename 比對測試設定檔 (Test Config)
 * （如 playwright.config.ts → playwright.config），皆不符時回傳 null。
 */
function parseTestFileNameByName(name) {
    const { segments, ext } = splitFileName(name);
    if (segments.length < 3 || !ext) {
        return null;
    }
    const pattern = segments[segments.length - 2];
    if (Object.values(const_1.EnumTestFilePattern).includes(pattern)) {
        return {
            pattern,
            ext,
        };
    }
    const base = segments.slice(0, -1).join('.');
    const config = Object.values(const_1.EnumTestFileConfig).find(value => value === base);
    return config ? { pattern: config, ext } : null;
}
/**
 * 拆解 glob 命中的檔名 (Entry) 為 pattern 慣例與副檔名。
 */
function parseTestFileName(entry) {
    return parseTestFileNameByName(entry.name);
}
/**
 * 解析語言 (Language) 檔案：basename 屬語言專案設定檔 (Project Config) 者，
 * 以其所屬語言副檔名回傳（如 pyproject.toml → .py），使設定檔與該語言檔案同組；
 * 其餘依副檔名拆解，無副檔名時回傳 null。
 */
function parseLangFileName(entry) {
    const projectExt = const_1.WS_PKG_LANG_PROJECT_FILES[entry.name];
    return projectExt ? { ext: projectExt } : parseSourceFileName(entry);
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