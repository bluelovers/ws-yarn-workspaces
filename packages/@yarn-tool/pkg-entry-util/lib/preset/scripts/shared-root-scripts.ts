/**
 * CI environment install script
 *
 * Installs development dependencies
 */
export const _defaultCiInstallDeps = [
	'yarn-tool',
	'lerna',
	'ynpx',
	'pnpm',

	'typescript',

	'ts-node',
	'tsx',

	'ts-jest',
	'jest',

	'@bluelovers/jest-config',
	'@bluelovers/tsconfig',

	'@yarn-tool/require-resolve',
] as const;

/**
 * Shared root default scripts
 *
 * 適用於所有根目錄類型的通用管理腳本
 */
export function defaultSharedRootScripts()
{
	return {
		/**
		 * CI environment install script
		 *
		 * 安裝核心開發工具
		 * Installs core development tools
		 */
		"ci:install": `node --run ci:install:pnpm`,
		"ci:install:yarn": `yarn install --frozen-lockfile && yarn add -W ${_defaultCiInstallDeps.join(" ")}`,
		"ci:install:pnpm": `pnpm install --frozen-lockfile && pnpm add --workspace ${_defaultCiInstallDeps.join(" ")}`,

		/** Clear Jest cache */
		"test:jest:clearCache": "jest --clearCache",

		/** Install with reset lockfile */
		"install:resetLockfile": "yarn-tool install --reset-lockfile",

		/** Install with frozen lockfile */
		"install:frozenLockfile": "yarn-tool install --frozen-lockfile",

		/** 修復並且更新套件資訊 */
		"ws:fix-all": "yarn-tool fix-all --overwriteHostedGitInfo",

		/** 修復時一併補齊靜態檔案 */
		"ws:fix-all:addStaticFiles": "node --run ws:fix-all -- --addStaticFiles",

		/** 修復並重置靜態檔 */
		"ws:fix-all:resetStaticFiles": "node --run ws:fix-all -- --resetStaticFiles",
	}
}
