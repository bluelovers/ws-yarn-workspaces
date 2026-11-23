/**
 * 根目錄套件腳本預設 / Root Package Scripts Preset
 *
 * 提供根目錄套件（非工作區）的預設 npm scripts
 * Provides default npm scripts for root packages (non-workspace)
 */
import { EnumScriptsEntry } from '../../field/scripts';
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
export declare function defaultRootScripts(): {
    "postpublish:git:commit": string;
    "postpublish:git:tag": string;
    "postpublish:changelog": string;
    "postpublish:git:push": string;
    postpublish: string;
    ncu: EnumScriptsEntry;
    "pnpm:dedupe": string;
    "ncu:pnpm": string;
    "prepublishOnly:check-bin": EnumScriptsEntry;
    "version:bump": string;
    "npm:publish": string;
    "npm:publish:bump": string;
    "ci:install": string;
    "ci:install:yarn": string;
    "ci:install:pnpm": string;
    "test:jest:clearCache": string;
    "install:resetLockfile": string;
    "install:frozenLockfile": string;
    "ws:fix-all": string;
    "ws:fix-all:addStaticFiles": string;
    "ws:fix-all:resetStaticFiles": string;
    test: EnumScriptsEntry;
    coverage: string;
    "test:jest": EnumScriptsEntry;
    "test:node": EnumScriptsEntry;
    "test:tsc": EnumScriptsEntry;
    "test:tsc:sub": EnumScriptsEntry;
    "test:tsc:all": string;
    "test:snapshot": string;
    "test:node:bin": string;
    "test:node:bin:coverage": string;
    "test:tsd": string;
    "tsc:showConfig": EnumScriptsEntry;
};
