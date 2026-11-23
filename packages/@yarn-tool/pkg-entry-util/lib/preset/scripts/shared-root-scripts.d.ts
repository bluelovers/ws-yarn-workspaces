/**
 * CI environment install script
 *
 * Installs development dependencies
 */
export declare const _defaultCiInstallDeps: readonly ["yarn-tool", "lerna", "ynpx", "pnpm", "typescript", "ts-node", "tsx", "ts-jest", "jest", "@bluelovers/jest-config", "@bluelovers/tsconfig", "@yarn-tool/require-resolve"];
/**
 * Shared root default scripts
 *
 * 適用於所有根目錄類型的通用管理腳本
 */
export declare function defaultSharedRootScripts(): {
    /**
     * CI environment install script
     *
     * 安裝核心開發工具
     * Installs core development tools
     */
    "ci:install": string;
    "ci:install:yarn": string;
    "ci:install:pnpm": string;
    /** Clear Jest cache */
    "test:jest:clearCache": string;
    /** Install with reset lockfile */
    "install:resetLockfile": string;
    /** Install with frozen lockfile */
    "install:frozenLockfile": string;
    /** 修復並且更新套件資訊 */
    "ws:fix-all": string;
    /** 修復時一併補齊靜態檔案 */
    "ws:fix-all:addStaticFiles": string;
    /** 修復並重置靜態檔 */
    "ws:fix-all:resetStaticFiles": string;
};
