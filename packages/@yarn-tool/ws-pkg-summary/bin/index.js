#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const yargs_setting_1 = require("../lib/cli/yargs-setting");
const format_result_1 = require("../lib/cli/format-result");
const detect_test_file_1 = require("../lib/detect-test-file");
const yargs_1 = tslib_1.__importDefault(require("yargs"));
const helpers_1 = require("yargs/helpers");
const argv = (0, yargs_setting_1.setupToYargs)((0, yargs_setting_1.setupWsPkgSummaryUsage)((0, yargs_1.default)((0, helpers_1.hideBin)(process.argv)))).argv;
/**
 * 輸出格式依 --json 分流：機器可讀的 JSON 或人可讀的報告；
 * 偵測失敗（如路徑不存在）時印出帶前綴的錯誤訊息，
 * 避免未處理的 Promise 拒絕與裸 Error 堆疊。
 */
(0, detect_test_file_1.detectWsPkgTestFile)(argv.cwd, argv)
    .then(result => {
    console.log(argv.json
        ? JSON.stringify(result, null, 2)
        : (0, format_result_1.formatWsPkgTestFileResult)(result));
})
    .catch((error) => console.error(`ws-pkg-summary: ${error.message}`));
//# sourceMappingURL=index.js.map