/**
 * 套件腳本預設 / Package Scripts Preset
 *
 * 提供標準套件（非根目錄、非工作區根目錄）的預設 npm scripts
 * Provides default npm scripts for standard packages (non-root, non-workspace-root)
 */
import { EnumScriptsEntry } from '../../field/scripts';
/**
 * Default scripts for standard packages
 *
 * 適用於一般套件專案的常用測試與建構腳本
 */
export declare function defaultPkgScripts(): {
    pretest: string;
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
};
/**
 * 新套件預設腳本 / Default scripts for new packages
 *
 * 適用於初始化新套件時的完整腳本集合
 * Complete set of scripts for initializing new packages
 *
 * @returns 包含完整開發腳本的物件 / Object containing complete development scripts
 */
export declare function defaultPkgNotOldExists(): {
    "test:mocha": string;
    "test:jest:snapshot": string;
    "test:jest:coverage": string;
    "test:tsdx": string;
    "test:node:coverage": string;
    "test:playwright": string;
    "test:playwright:headed": string;
    "test:playwright:ui": string;
    "build:dts:bundle": EnumScriptsEntry;
    "build:dts:copy": EnumScriptsEntry;
    "build:dts:tsc:emit": EnumScriptsEntry;
    "build:dts:tsc": EnumScriptsEntry;
    "build:tsdx": EnumScriptsEntry;
    "build:microbundle": string;
    "sort-package-json": EnumScriptsEntry;
    "tsc:default": string;
    "test:tsd": string;
    "tsc:showConfig": EnumScriptsEntry;
    pretest: string;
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
};
