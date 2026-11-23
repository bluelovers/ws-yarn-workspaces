import { EnumScriptsEntry } from '../../field/scripts';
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
export declare function _runAllOrSince<T extends string>(script: T): ({ [x in `${T}:all`]: string; } & { [y in `${T}:since`]: string; });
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
export declare function defaultWorkspaceRootScripts(): {
    /** 發布前檢查與修復 */
    "prepublishOnly:root": string;
    /** Lockfile sync */
    "prepublishOnly:lockfile": string;
    /** pkg bin check */
    "prepublishOnly:check-bin": EnumScriptsEntry;
    /** Workspace links fix */
    "prepare:fix-ws-links": string;
    /** Pre-publish update */
    "prepublishOnly:update": string;
    /** Dependency updates */
    ncu: string;
    "ncu:root": EnumScriptsEntry;
    "ncu:ws": string;
    /** package.json 排序 */
    "sort-package-json": string;
    "sort-package-json:root": EnumScriptsEntry;
    "sort-package-json:ws": string;
    /** 發布後執行 */
    postpublishOnly: string;
    /** 根目錄變更日誌更新 */
    "postpublishOnly:ws-root-changelog": string;
    /** TypeScript 設定顯示 */
    "tsc:showConfig": EnumScriptsEntry;
    /** Test before version bump */
    preversion: EnumScriptsEntry;
    /** Fix after version bump */
    postversion: string;
    /** Lerna publish */
    "lerna:publish": string;
    "build:all": string;
    "build:since": string;
    "test:snapshot:all": string;
    "test:snapshot:since": string;
    "test:all": string;
    "test:since": string;
    test: string;
    "ci:install": string;
    "ci:install:yarn": string;
    "ci:install:pnpm": string;
    "test:jest:clearCache": string;
    "install:resetLockfile": string;
    "install:frozenLockfile": string;
    "ws:fix-all": string;
    "ws:fix-all:addStaticFiles": string;
    "ws:fix-all:resetStaticFiles": string;
};
