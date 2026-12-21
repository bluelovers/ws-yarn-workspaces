"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupToYargs = setupToYargs;
function setupToYargs(yargs) {
    const _return = yargs
        .option('cwd', {
        type: 'string',
        default: process.cwd(),
        describe: 'directory of the package to detect test files',
    })
        .option('json', {
        type: 'boolean',
        default: false,
        describe: 'print results as JSON instead of a human-readable report',
    });
    return _return;
}
//# sourceMappingURL=yargs-setting.js.map