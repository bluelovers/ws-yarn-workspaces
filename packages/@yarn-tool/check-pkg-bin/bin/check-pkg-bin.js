#!/usr/bin/env node
"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const yargs_1 = tslib_1.__importDefault(require("yargs"));
const __1 = require("..");
const debug_color2_1 = require("debug-color2");
const cli_table3_1 = tslib_1.__importDefault(require("cli-table3"));
const pkg_dir_1 = tslib_1.__importDefault(require("pkg-dir"));
const string_natural_compare_1 = tslib_1.__importDefault(require("@bluelovers/string-natural-compare"));
const table_1 = require("@yarn-tool/table");
const find_root_1 = require("@yarn-tool/find-root");
/**
 * CLI 參數定義：
 * --workspaces(-w) 強制以 workspace 模式檢查；
 * 未指定時交由 findRoot 的 isWorkspace 判斷，讓 monorepo 與單套件目錄皆可直接執行。
 */
const cli = yargs_1.default
    .option('workspaces', {
    alias: ['w'],
    boolean: true,
})
    .option('cwd', {
    normalize: true,
    default: process.cwd(),
})
    .help()
    .parseSync();
/** 以無邊框樣式輸出表格，避免在 CI / 純文字終機中出現雜亂的框線符號。 */
const table = new cli_table3_1.default({
    colAligns: ['left', 'right', 'left'],
});
(0, table_1.applyStyleBorderless)(table);
const chalk = (0, debug_color2_1.chalkByConsoleMaybe)(debug_color2_1.console);
table.options.head = [
    chalk.bold.reset('package name'),
    chalk.bold.reset('validate'),
    chalk.bold.reset('fail reason'),
];
/**
 * 將 validate 字串轉為排序權重：none（無 bin）> true（通過）> false（失敗），
 * 讓 workspace 模式可依此排序，同級者再以套件名稱自然排序。
 */
function validateSortRank(validate) {
    return validate === 'none' ? 0 : validate === 'true' ? 1 : 2;
}
/**
 * 逐一列出套件內未通過的 bin 及其失敗原因：
 * hasShebang 為 undefined 代表檔案不存在，false 代表檔案存在但缺少 shebang (Shebang)，
 * 兩種失敗以不同文字區隔，讓未閱讀實作的人也能直接看懂失敗類型。
 *
 * @param result 單一套件的 bin 檢查明細
 */
function checkPkgBinFailReasons(result) {
    return result
        .filter(({ hasShebang }) => !hasShebang)
        .map(({ filename, hasShebang }) => hasShebang === undefined
        ? `file not exists: ${filename}`
        : `missing shebang: ${filename}`)
        .join('\n');
}
/**
 * 決定表格 reason 欄位的文字與顏色：
 * 警告理由（package.json 未設定 bin，但 bin/ 已有可執行檔）以黃色呈現；
 * 其餘依失敗明細以紅色呈現，兩者皆無則留空。
 *
 * @param data 單一套件的檢查結果
 */
function checkPkgBinReasonCell(data) {
    if (data.reasons.length) {
        return { text: data.reasons.join('\n'), color: 'yellow' };
    }
    const text = checkPkgBinFailReasons(data.result);
    return { text, color: text ? 'red' : 'gray' };
}
/**
 * 整體驗證結果：只有「有 bin 且未通過」才會被設為 false；
 * 初值 undefined 保留給「所有套件都沒有 bin」的情況，使其不觸發 exit 1。
 */
let bool;
const rootData = (0, find_root_1.findRoot)(cli);
if ((_a = cli.workspaces) !== null && _a !== void 0 ? _a : rootData.isWorkspace) {
    /**
     * workspace 模式：先逐一檢查並算出 validate、顏色與失敗原因，
     * 再依 validate（none > true > false）優先、同級以套件名稱自然排序後輸出，
     * 讓需處理的失敗套件集中在表格尾端。
     */
    (0, __1.checkWorkspaces)(cli.cwd)
        .map(data => {
        const hasBins = data.result.length > 0;
        /**
         * 僅有 bin 的套件才納入整體驗證；
         * 空 result 以 none 呈現，不影響 exit code。
         */
        if (hasBins) {
            bool = data.valid && (bool !== null && bool !== void 0 ? bool : true);
        }
        const cell = checkPkgBinReasonCell(data);
        return {
            name: data.name,
            validate: hasBins ? data.valid.toString() : 'none',
            color: !hasBins ? 'gray' : data.valid ? 'green' : 'red',
            reason: cell.text,
            reasonColor: cell.color,
        };
    })
        .sort((a, b) => validateSortRank(a.validate) - validateSortRank(b.validate)
        || (0, string_natural_compare_1.default)(a.name, b.name))
        .forEach(({ name, validate, color, reason, reasonColor }) => {
        table.push([
            name,
            chalk[color](validate),
            chalk[reasonColor](reason),
        ]);
    });
}
else {
    /**
     * 單套件模式：以 pkgDir.sync 向上尋找 package.json 所在目錄。
     * 沒有 bin 或全部通過皆視為成功（true），僅「有 bin 且失敗」才會 exit 1。
     */
    let data = (0, __1.checkPkgDir)(pkg_dir_1.default.sync(cli.cwd));
    bool = (!data.result.length || data.valid);
    const hasBins = data.result.length > 0;
    const validate = hasBins ? data.valid.toString() : 'none';
    const color = !hasBins ? 'gray' : data.valid ? 'green' : 'red';
    const cell = checkPkgBinReasonCell(data);
    table.push([
        chalk.blue(data.name),
        chalk[color](validate),
        chalk[cell.color](cell.text),
    ]);
}
debug_color2_1.console.log(table.toString());
/**
 * 僅在明確驗證失敗時以狀態碼 1 結束，
 * 讓 CI 可據此攔截「bin 缺少 shebang」的套件。
 */
if (bool === false) {
    process.exit(1);
}
//# sourceMappingURL=check-pkg-bin.js.map