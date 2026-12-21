"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readPkgCliEntry = readPkgCliEntry;
const dummy_1 = require("@yarn-tool/pkg-entry-util/lib/util/scripts/dummy");
const read_manifest_1 = require("../read-manifest");
/**
 * CLI 報告列出的 script 名稱白名單；其餘 script 不列入報告。
 */
const WS_PKG_CLI_SCRIPT_ALLOW = [
    'pretest',
    'test',
    'posttest',
    'test:node',
];
/**
 * 成對的替代 script：左者偵測到時右者不顯示，左者缺失（或為無效項目）才回退到右者。
 */
const WS_PKG_CLI_SCRIPT_PAIRS = [
    ['test:tsc:all', 'test:tsc'],
    ['bin:self:ts', 'bin:self'],
];
/**
 * 讀取指定套件的 package.json（路徑取自 manifestLocation），取出 CLI 報告要用的 scripts 與 bin；
 * 未取得 manifest 路徑或檔案無法讀取時視為沒有該等欄位。
 */
function readPkgCliEntry(manifestLocation) {
    var _a;
    const pkg = (_a = (0, read_manifest_1.readManifest)(manifestLocation)) !== null && _a !== void 0 ? _a : {};
    return {
        scripts: pickScripts(pkg['scripts']),
        bin: pickBin(pkg['bin'], pkg['name']),
    };
}
/**
 * 取出要顯示的 script：先排除無效指令，再套白名單、成對優先序與引用抑制。
 */
function pickScripts(scripts) {
    var _a, _b;
    if (!scripts || typeof scripts !== 'object') {
        return [];
    }
    const entries = Object.entries(scripts)
        .filter((entry) => typeof entry[1] === 'string' && !(0, dummy_1.isDummyEchoMaybeOrEmpty)(entry[1]));
    const shown = new Set(WS_PKG_CLI_SCRIPT_ALLOW);
    for (const [preferred, fallback] of WS_PKG_CLI_SCRIPT_PAIRS) {
        if (entries.some(([name]) => name === preferred)) {
            shown.add(preferred);
        }
        else if (entries.some(([name]) => name === fallback)) {
            shown.add(fallback);
        }
    }
    const command = (name) => { var _a; return (_a = entries.find(([script]) => script === name)) === null || _a === void 0 ? void 0 : _a[1]; };
    /**
     * `test` 的指令已直接呼叫 test:node 時，test:node 不再重複顯示
     */
    if ((_a = command('test')) === null || _a === void 0 ? void 0 : _a.includes('test:node')) {
        shown.delete('test:node');
    }
    /**
     * `pretest` 的指令已呼叫 test:tsc 系列時，test:tsc:all 與 test:tsc 皆不顯示
     */
    if ((_b = command('pretest')) === null || _b === void 0 ? void 0 : _b.includes('test:tsc')) {
        shown.delete('test:tsc:all');
        shown.delete('test:tsc');
    }
    return entries.filter(([name]) => shown.has(name));
}
/**
 * 取出要顯示的 bin：字串形式以 package name 作為名稱，無效路徑不列入。
 */
function pickBin(bin, name) {
    if (typeof bin === 'string') {
        return (0, dummy_1.isDummyEchoMaybeOrEmpty)(bin)
            ? []
            : [[typeof name === 'string' ? name : 'bin', bin]];
    }
    if (!bin || typeof bin !== 'object') {
        return [];
    }
    return Object.entries(bin)
        .filter((entry) => typeof entry[1] === 'string' && !(0, dummy_1.isDummyEchoMaybeOrEmpty)(entry[1]));
}
//# sourceMappingURL=read-pkg-entry.js.map