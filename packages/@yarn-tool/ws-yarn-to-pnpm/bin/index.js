#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const yargs_setting_1 = require("../lib/yargs-setting");
const run_1 = require("../lib/run");
const report_1 = require("../lib/report");
const yargs_1 = tslib_1.__importDefault(require("yargs"));
const helpers_1 = require("yargs/helpers");
const argv = (0, yargs_setting_1.setupToYargs)((0, yargs_1.default)((0, helpers_1.hideBin)(process.argv))).argv;
/** 兩者皆未指定時只回報不落盤；`--write` 才寫入，`--dry-run` 同時給時優先 */
const applied = Boolean(argv.write) && !Boolean(argv['dry-run']);
const { plan, written } = (0, run_1.runConversion)({
    cwd: typeof argv.cwd === 'string' ? argv.cwd : undefined,
    write: applied,
});
const output = Boolean(argv.json)
    ? (0, report_1.formatConversionJson)(plan, { applied, written })
    : (0, report_1.formatConversionReport)(plan, { applied, written, verbose: Boolean(argv.verbose) });
process.stdout.write(`${output}\n`);
//# sourceMappingURL=index.js.map