"use strict";
/**
 * 根目錄套件腳本預設 / Root Package Scripts Preset
 *
 * 提供根目錄套件（非工作區）的預設 npm scripts
 * Provides default npm scripts for root packages (non-workspace)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultRootScripts = defaultRootScripts;
const shared_root_scripts_1 = require("./shared-root-scripts");
const pkg_scripts_1 = require("./pkg-scripts");
/**
 * Default scripts for root packages
 *
 * 適用於 monorepo 根目錄或獨立套件的發布與版本管理
 *
 * @returns 包含根目錄管理腳本的物件
 *
 * 核心功能:
 * - 版本號遞增與發布
 * - npm 發布流程
 * - 發布後自動化（changelog、git 提交與標籤）
 * - 依賴更新與清理
 */
function defaultRootScripts() {
    /**
     * 產生版本遞增與發布命令
     *
     * @param bump - 版本遞增類型
     * @returns 組合命令字串
     */
    const bumpVersion = (bump) => {
        return [
            `node --run version:bump` + (bump ? ` -- --bump ${bump}` : ''),
            `npm publish`,
        ].join(' && ');
    };
    return {
        ...(0, pkg_scripts_1.defaultPkgScripts)(),
        ...(0, shared_root_scripts_1.defaultSharedRootScripts)(),
        "prepublishOnly:check-bin": "ynpx --quiet @yarn-tool/check-pkg-bin" /* EnumScriptsEntry.PREPUBLISH_ONLY_CHECK_BIN */,
        "version:bump": "yarn-tool version",
        "npm:publish": "npm publish",
        "npm:publish:bump": bumpVersion(),
        /**
         * 動態產生各類版本遞增腳本
         */
        ...[
            'patch',
            'minor',
            'major',
            'prerelease',
        ].reduce((a, bump, idx) => {
            a[`version:bump:${bump}`] = `node --run version:bump` + (bump ? ` -- --bump ${bump}` : '');
            a[`npm:publish:bump:${bump}`] = bumpVersion(bump);
            return a;
        }, {}),
        "postpublish:git:commit": `git commit -m "chore(release): publish" . & echo postpublish:git:commit`,
        "postpublish:git:tag": `ynpx --quiet @yarn-tool/tag`,
        "postpublish:changelog": `ynpx --quiet @yarn-tool/changelog && git add ./CHANGELOG.md`,
        "postpublish:git:push": `git push --follow-tags`,
        "postpublish": `node --run postpublish:changelog && node --run postpublish:git:commit && node --run postpublish:git:tag && node --run postpublish:git:push`,
        "ncu": "yarn-tool ncu -u" /* EnumScriptsEntry.NCU */,
        "pnpm:dedupe": "pnpm dedupe",
        "ncu:pnpm": "pnpm update",
    };
}
//# sourceMappingURL=root-scripts.js.map