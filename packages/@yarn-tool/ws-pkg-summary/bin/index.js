#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const yargs_setting_1 = require("../lib/cli/yargs-setting");
const detect_test_file_1 = require("../lib/detect-test-file");
const yargs_1 = tslib_1.__importDefault(require("yargs"));
const helpers_1 = require("yargs/helpers");
const argv = (0, yargs_setting_1.setupToYargs)((0, yargs_1.default)((0, helpers_1.hideBin)(process.argv))).argv;
/**
 * 偵測結果（逐 pkg）輸出至 stdout；glob 失敗（如路徑不存在）時印出錯誤，避免未處理的 Promise 拒絕。
 */
(0, detect_test_file_1.detectWsPkgTestFile)(argv.cwd)
    .then(results => console.dir(results, { depth: null }))
    .catch(console.error);
//# sourceMappingURL=index.js.map