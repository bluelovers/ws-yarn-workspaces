"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupToYargs = setupToYargs;
function setupToYargs(yargs) {
    const _return = yargs
        .option('cwd', {
        string: true,
        describe: 'Working directory',
    })
        .option('write', {
        boolean: true,
        default: false,
        describe: 'Write the safe conversions back to disk',
    })
        .option('dry-run', {
        boolean: true,
        default: false,
        describe: 'Report only, never write',
    })
        .option('json', {
        boolean: true,
        default: false,
        describe: 'Print the report as JSON',
    })
        .option('verbose', {
        boolean: true,
        default: false,
        describe: 'List every safe conversion instead of per-module totals',
    });
    return _return;
}
//# sourceMappingURL=yargs-setting.js.map