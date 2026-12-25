"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupToYargs = setupToYargs;
const types_1 = require("@yarn-tool/static-file/lib/types");
/**
 * 註冊自動修復相關的 yargs 選項
 *
 * 選項定義與 INpmAutoFixAll 介面一一對應；
 * 別名（-O / -S）讓 CLI 操作更簡短，同時保留完整名稱以利閱讀指令歷程
 *
 * @param yargs - 要擴充的 yargs 實例
 * @returns 帶有選項定義的 yargs 實例（以 IYargsSync 型別回傳）
 */
function setupToYargs(yargs) {
    const _return = yargs
        .option('overwriteHostedGitInfo', {
        boolean: true,
        alias: ['O', 'overwrite'],
        describe: 'Overwrite hosted git info (homepage / repository / bugs)',
    })
        .option('branch', {
        string: true,
        describe: 'Git branch name',
    })
        .option('resetStaticFiles', {
        boolean: true,
        alias: ['S'],
        describe: 'Delete existing static files, copy them again, and force the static file add',
    })
        .option('addStaticFiles', {
        boolean: true,
        describe: 'Auto-detect and add static files (disabled by default)',
    })
        .option('noStaticFiles', {
        boolean: true,
        describe: 'Skip adding static files, taking precedence over addStaticFiles; resetStaticFiles still forces the add',
    })
        .option('noMergeIgnoreFiles', {
        boolean: true,
        describe: 'Disable auto-merging ignore files; when unset, existing rules are captured before the reset and merged back after the copy',
    })
        .option('mergeIgnoreFilesDirection', {
        string: true,
        choices: Object.values(types_1.EnumMergeIgnoreFilesDirection),
        describe: 'Merge direction of ignore files: prefer-snapshot (default) lets existing rules win on duplicate rules, prefer-template lets template rules win on duplicate rules',
    })
        .option('noFillScripts', {
        boolean: true,
        describe: 'Skip filling default scripts (defaultPkgScripts / fillDummyScripts)',
    });
    /**
     * 以雙重斷言繞過 yargs 泛型推導的限制，
     * 取得可精確推導選項型別的 IYargsSync 包裝
     */
    return _return;
}
//# sourceMappingURL=yargs-setting.js.map