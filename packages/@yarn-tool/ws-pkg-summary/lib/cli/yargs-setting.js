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
    })
        .option('workspaces', {
        alias: ['workspace', 'w', 'W'],
        type: 'boolean',
        default: false,
        describe: 'scan every package of the workspace instead of the nearest package',
    })
        .option('cwdFirst', {
        alias: 'cwd-first',
        type: 'boolean',
        default: false,
        describe: 'use cwd directly as the sampling root',
    })
        .option('deep', {
        type: 'number',
        describe: 'limit the directory depth of glob sampling',
    })
        .option('maxResults', {
        alias: 'max-results',
        type: 'number',
        describe: 'limit the number of packages to report',
    })
        .option('startFrom', {
        alias: 'start-from',
        type: 'number',
        describe: 'skip the first N packages before reporting',
    });
    return _return;
}
//# sourceMappingURL=yargs-setting.js.map