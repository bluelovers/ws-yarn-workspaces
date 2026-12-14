"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports._runAllOrSince = _runAllOrSince;
exports.defaultWorkspaceRootScripts = defaultWorkspaceRootScripts;
const shared_root_scripts_1 = require("./shared-root-scripts");
/**
 * 產生「全部執行」與「僅變更執行」腳本對
 *
 * 為指定腳本名稱產生對應的 `:all`（全部工作區）與 `:since`（僅變更）版本
 *
 * @template T - 基礎腳本名稱
 * @param script - 基礎腳本名稱
 * @returns 包含 all 與 since 變體的腳本物件
 *
 * @example
 * ```typescript
 * _runAllOrSince('test')
 * // 返回: { 'test:all': 'yarn-tool ws run test --concurrency 1', 'test:since': 'node --run test:all -- --since' }
 * ```
 */
function _runAllOrSince(script) {
    const all = `${script}:all`;
    const since = `${script}:since`;
    return {
        [all]: `yarn-tool ws run ${script} --concurrency 1`,
        [since]: `node --run ${script}:all -- --since`,
    };
}
/**
 * 工作區根目錄預設腳本
 *
 * 適用於 monorepo 工作區根目錄的完整管理腳本集合
 *
 * @returns 包含工作區管理腳本的物件
 *
 * 核心功能:
 * - 跨工作區腳本執行（全部或僅變更）
 * - Lerna 發布流程
 * - 發布前檢查與準備
 * - 相依工作區連結修復
 * - 統一依賴更新
 * - 發布後變更日誌更新
 */
function defaultWorkspaceRootScripts() {
    /**
     * 產生 Lerna 版本遞增與發布命令
     *
     * @param bump - 版本遞增類型（patch|minor|major）
     * @returns 組合命令字串
     */
    const bumpVersion = (bump) => {
        return [
            `node --run prepublishOnly:root`,
            `lerna publish --no-private` + (bump ? ` --yes --bump ${bump}` : ''),
            `pnpm run postpublishOnly`,
        ].join(' && ');
    };
    return {
        ...(0, shared_root_scripts_1.defaultSharedRootScripts)(),
        "test": "node --run test:since",
        /**
         * 動態產生 all/since 腳本對
         */
        ..._runAllOrSince('test'),
        // ..._runAllOrSince('test:tsd'),
        ..._runAllOrSince('test:snapshot'),
        ..._runAllOrSince('build'),
        // ..._runAllOrSince('review'),
        // ..._runAllOrSince('coverage'),
        // ..._runAllOrSince('lint'),
        /** Test before version bump */
        "preversion": "pnpm run test" /* EnumScriptsEntry.preversion */,
        /** Fix after version bump */
        "postversion": "yarn-tool fix-all --noStaticFiles",
        'version': "node --run prepublishOnly:lerna" /* EnumScriptsEntry.VERSION_LERNA */,
        /** Lerna publish */
        "lerna:publish": bumpVersion(),
        /**
         * 動態產生各類版本發布腳本
         */
        ...[
            'patch',
            'minor',
            'major',
        ].reduce((a, bump, idx) => {
            /**
             * 只在第一個（patch）迭代建立 `yes` 與 `yes:force` 兩個預設別名，
             * 讓使用者不必指定版本類型也能一鍵發布
             */
            if (idx === 0) {
                a[`lerna:publish:yes`] = `node --run lerna:publish:yes:${bump} --`;
                a[`lerna:publish:yes:force`] = `lerna publish --no-private --yes --bump ${bump} --force-publish`;
            }
            a[`lerna:publish:yes:${bump}`] = bumpVersion(bump);
            return a;
        }, {}),
        /** 發布前檢查與修復 */
        "prepublishOnly:root": "node --run prepublishOnly:check-bin && node --run prepare:fix-ws-links",
        /** Lockfile sync */
        "prepublishOnly:lockfile": "echo ynpx --quiet sync-lockfile",
        /** pkg bin check */
        "prepublishOnly:check-bin": "ynpx --quiet @yarn-tool/check-pkg-bin" /* EnumScriptsEntry.PREPUBLISH_ONLY_CHECK_BIN */,
        /** Workspace links fix */
        "prepare:fix-ws-links": "echo ynpx --quiet @yarn-tool/fix-ws-links",
        /** Pre-publish update */
        "prepublishOnly:update": "pnpm run ncu && node --run sort-package-json",
        /** Dependency updates */
        "ncu": "node --run ncu:ws",
        "ncu:root": "yarn-tool ncu -u" /* EnumScriptsEntry.NCU */,
        "ncu:ws": "yarn-tool ncu -u --AA",
        /** package.json 排序 */
        "sort-package-json": "node --run sort-package-json:root && node --run sort-package-json:ws",
        "sort-package-json:root": "yarn-tool sort" /* EnumScriptsEntry.SORT_PACKAGE_JSON */,
        "sort-package-json:ws": "yarn-tool ws sort",
        /** 發布後執行 */
        "postpublishOnly": "node --run postpublishOnly:ws-root-changelog & echo postpublishOnly",
        /** 根目錄變更日誌更新 */
        "postpublishOnly:ws-root-changelog": "ynpx ws-root-changelog & git add ./CHANGELOG.md & git commit ./CHANGELOG.md -m \"chore(changelog): update changelog toc in workspaces root\" & echo update changelog toc in workspaces root",
        /** TypeScript 設定顯示 */
        // "tsc:showConfig": EnumScriptsEntry.TSC_SHOW_CONFIG,
    };
}
//# sourceMappingURL=ws-root-scripts.js.map