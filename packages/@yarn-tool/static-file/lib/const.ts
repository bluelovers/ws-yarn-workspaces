/**
 * 靜態檔案映射常量
 *
 * 此模組定義了不同專案情境的預設靜態檔案映射。
 *
 * @module const
 */
import { _Key, IStaticFilesKey, IStaticFilesMapArray, IStaticFilesMapArrayEntry } from './types';

/**
 * 套件層級複製的預設靜態檔案
 *
 * 包含應複製到每個套件的常用配置檔案。
 *
 * 每個條目遵循格式：[目標檔案, 靜態檔案, 檢測檔案?]
 *
 * - targetFile: 目標檔案路徑
 * - staticFile: 來源靜態檔案路徑（相對於靜態根目錄）
 * - detectFile: 可選的檢測檔案，複製前檢查是否存在
 */
const _defaultCopyStaticFiles = [

	/**
	 * 忽略檔案
	 */
	['.npmignore', 'file/npmignore'],
	['.gitignore', 'file/gitignore'],
	['.eslintignore', 'file/eslintignore'],

	/**
	 * TypeScript 配置
	 */
	['tsconfig.json', 'file/tsconfig.json.tpl'],
	['tsconfig.json.tpl', 'file/tsconfig.json.tpl'],

	['test/tsconfig.json', 'file/test/tsconfig.json.tpl', 'test/tsconfig.json.tpl'],
	['test/tsconfig.json.tpl', 'file/test/tsconfig.json.tpl'],

	['tsconfig.esm.json.tpl', 'file/tsconfig.esm.json.tpl', 'tsconfig.esm.json'],
	['tsconfig.tsdx.json.tpl', 'file/tsconfig.tsdx.json.tpl', 'tsconfig.tsdx.json'],

	/**
	 * ESLint 配置
	 */
	['.eslintrc.json.tpl', 'file/eslintrc.json.tpl', '.eslintrc.json'],

	/**
	 * 文件
	 */
	['README.md', 'file/README.md'],

	/**
	 * 測試配置
	 */
	['.mocharc.yml.tpl', 'file/mocharc.yml'],

	['jest.config.js', 'file/jest.config.auto.js'],

	/**
	 * Now/Zeit 部署配置
	 */
	['.nowignore', 'file/nowignore'],
	['now.json.tpl', 'file/now.json.tpl', 'now.json'],

	/**
	 * TSDX 配置
	 */
	['tsdx.config.js.tpl', 'file/tsdx.config.js', 'tsdx.config.js'],

	/**
	 * 測試
	 *
	 * 以展開運算式一次產生 test/ 底下的固定樣板條目
	 */
	...(([
		'temp.ts',

		'__root.ts',

		'__root-core.cjs',
		'__root-core.mjs',

		'__root-core.d.cts',
		'__root-core.d.mts',

		'__root-core.d.ts',

		/**
		 * 測試固定檔案
		 */
		'fixtures/.gitkeep',

		'benchmark/.gitkeep',
		'benchmark/benchmark-mitata.ts.tpl',

		'test-helper/.gitkeep',

	] as const).map(file => [
		`test/${file}`,
		`file/test/${file}`
	] as const satisfies IStaticFilesMapArrayEntry<string>)),

	//['changelog-option.js.tpl', 'file/changelog-option.js', 'changelog-option.js'],

] as const satisfies IStaticFilesMapArray<string>;

/**
 * 僅套件層級複製的預設靜態檔案
 *
 * 包含僅應複製到各個套件的配置檔案。不複製到工作區根目錄。
 *
 * 這些檔案通常僅屬於單個套件。
 */
const _defaultCopyStaticFilesPkgOnly = [

	['playwright.config.ts.tpl', 'file/playwright.config.ts', 'playwright.config.ts'],

] as const satisfies IStaticFilesMapArray<string>;

/**
 * 僅根目錄層級複製的預設靜態檔案
 *
 * 包含僅應複製到工作區根目錄的配置檔案。
 *
 * 這些檔案通常在 monorepo 中的所有套件之間共享。
 */
const _defaultCopyStaticFilesRootOnly = [

	/**
	 * Monorepo 配置
	 */
	['lerna.json.tpl', 'file/lerna.json.tpl', 'lerna.json'],
	['pnpm-workspace.yaml', 'file/pnpm-workspace.yaml'],

	/**
	 * GitHub Actions 工作流程
	 */
	['.github/workflows/build-pnpm.yml', 'file/github/workflows/build-pnpm.yml'],
	['.github/workflows/build-yarn.yml', 'file/github/workflows/build-yarn.yml'],

	/**
	 * 額外的 GitHub 配置
	 */
	...(([
		'dependabot.yml',
		'commit-convention.md',

		/** --- */

		// 'workflows/codeql-analysis.yml',
		// 'workflows/cmd-rebase.yml',

		// 'workflows/coverage.yml',
		// 'workflows/action-yarnlock-dedupe.yml',
		// 'workflows/yarn-lock-changes.yml',

		/** --- */

	] as const).map(file => [`.github/${file}`, `file/github/${file}`] as const satisfies IStaticFilesMapArrayEntry<string>)),

	/**
	 * Node 版本檔案
	 */
	['.node-version.tpl', 'file/nvmrc'],
	['.nvmrc.tpl', 'file/nvmrc'],

	/**
	 * 根目錄 TypeScript 配置
	 *
	 * 注意：此處目標為 .eslintrc.json，屬於根目錄專用的 ESLint 設定
	 */
	['.eslintrc.json', 'file/eslintrc.json.tpl', '.eslintrc.json'],

	//['changelog-option.js', 'file/changelog-option.js', 'changelog-option.js.tpl'],

	/**
	 * 套件管理器配置
	 */
	['.yarnrc.yml.tpl', 'file/root/yarnrc.yml', '.yarnrc.yml'],
	['.npmrc.tpl', 'file/npmrc', '.npmrc'],

	['.env.tpl', 'file/env'],

	/**
	 * Jest 配置
	 *
	 * 僅放置 .tpl 樣板，正式設定檔交由工作區層級建立
	 */
	// ['jest.config.js', 'file/jest.config.js'],
	// ['jest.config.js.tpl', 'file/jest.config.js'],
	['jest.config.auto.js.tpl', 'file/jest.config.auto.js'],

	/**
	 * 編輯器配置
	 */
	['.editorconfig.tpl', 'file/tpl.editorconfig'],
	['.editorconfig', 'file/tpl.editorconfig'],

	/**
	 * 全域型別宣告
	 */
	['global.tsdx.d.ts', 'file/root/global.tsdx.d.ts'],

	/**
	 * Browserslist 配置
	 */
	['.browserslistrc', 'file/ws-root/browserslistrc'],

	/**
	 * TSC 多配置
	 */
	// ['tsc-multi.json.tpl', 'file/tsc-multi.json.tpl', 'tsc-multi.json'],

	/**
	 * NYC 覆蓋率配置
	 */
	// ['.nycrc.tpl', 'file/nycrc', '.nycrc'],

] as const satisfies IStaticFilesMapArray<string>;

/**
 * 僅工作區根目錄的預設靜態檔案
 *
 * 包含特定於工作區根目錄管理的檔案。
 */
const _defaultCopyStaticFilesWsRootOnly = [

	['tsconfig.json', 'file/ws-root/tsconfig.json.tpl'],

	/**
	 * Lerna 配置
	 */
	['lerna.json.tpl', 'file/lerna.json.tpl'],

	/**
	 * pnpm 工作區配置
	 */
	['pnpm-workspace.yaml', 'file/ws-root/pnpm-workspace.yaml'],

	/**
	 * TSC 多配置
	 */
	// ['tsc-multi.json.tpl', 'file/tsc-multi.json.tpl', 'tsc-multi.json'],

	/**
	 * 工作區根目錄檔案
	 * Workspace root file
	 */
	['__root_ws.ts', 'file/ws-root/__root_ws.ts'],

	/**
	 * Jest 配置
	 *
	 * 工作區根目錄同時提供正式設定與樣板兩種形式
	 * The workspace root ships both the real config and the template form
	 */
	['jest.config.js', 'file/ws-root/jest.config.js'],
	['jest-preset.js', 'file/ws-root/jest-preset.js'],

	['jest.config.js.tpl', 'file/ws-root/jest.config.js'],

	/**
	 * 執行配置
	 */
	['.run/lerna_publish_yes.run.xml', 'file/ws-root/.run/lerna_publish_yes.run.xml'],

] as const satisfies IStaticFilesMapArray<string>;

/**
 * 凍結的套件層級預設靜態檔案
 *
 * 用於將靜態檔案複製到各個套件。
 */
export const defaultCopyStaticFiles = Object.freeze(_defaultCopyStaticFiles) as any as IStaticFilesMapArray<_Key<typeof _defaultCopyStaticFiles>>;

/**
 * 凍結的僅套件層級預設靜態檔案
 *
 * 用於將靜態檔案僅複製到各個套件，不複製到工作區根目錄。
 */
export const defaultCopyStaticFilesPkgOnly = Object.freeze(_defaultCopyStaticFilesPkgOnly) as any as IStaticFilesMapArray<_Key<typeof _defaultCopyStaticFilesPkgOnly>>;

/**
 * 凍結的僅根目錄層級預設靜態檔案
 *
 * 用於將靜態檔案僅複製到根目錄。
 */
export const defaultCopyStaticFilesRootOnly = Object.freeze(_defaultCopyStaticFilesRootOnly) as any as IStaticFilesMapArray<_Key<typeof _defaultCopyStaticFilesRootOnly>>;

/**
 * 凍結的工作區根目錄預設靜態檔案
 *
 * 用於工作區根目錄特定的檔案管理。
 */
export const defaultCopyStaticFilesWsRootOnly = Object.freeze(_defaultCopyStaticFilesWsRootOnly) as any as IStaticFilesMapArray<_Key<typeof _defaultCopyStaticFilesWsRootOnly>>;
