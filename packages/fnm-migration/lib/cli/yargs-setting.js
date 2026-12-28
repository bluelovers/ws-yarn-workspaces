"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupToYargs = setupToYargs;
function setupToYargs(yargs) {
    const _return = yargs
        .option('from', {
        type: 'string',
        description: 'source version or alias (A); skips its prompt when provided',
    })
        .option('to', {
        type: 'string',
        description: 'target version or alias (B); skips its prompt when provided',
    })
        .option('packages', {
        type: 'string',
        array: true,
        description: 'package specs name@version to migrate; skips the package list prompt when provided',
    })
        .option('dryRun', {
        type: 'boolean',
        default: false,
        description: 'print npm install commands without running them',
    })
        .option('prompt', {
        type: 'boolean',
        default: true,
        description: 'interactive prompts; disable with --no-prompt, which throws when a required argument is missing',
    })
        .option('all', {
        type: 'boolean',
        default: false,
        description: 'migrate all packages installed in version A',
    });
    return _return;
}
//# sourceMappingURL=yargs-setting.js.map