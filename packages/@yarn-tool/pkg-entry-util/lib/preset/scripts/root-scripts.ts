/**
 * 根目錄套件腳本預設 / Root Package Scripts Preset
 *
 * 提供根目錄套件（非工作區）的預設 npm scripts
 * Provides default npm scripts for root packages (non-workspace)
 */

import { defaultSharedRootScripts } from './shared-root-scripts';
import { defaultPkgScripts } from './pkg-scripts';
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
export function defaultRootScripts()
{
	/**
	 * 產生版本遞增與發布命令
	 *
	 * @param bump - 版本遞增類型
	 * @returns 組合命令字串
	 */
	const bumpVersion = (bump?: 'major' | 'minor' | 'patch' | 'prerelease') =>
	{
		return [
			`node --run version:bump` + (bump ? ` -- --bump ${bump}` : ''),
			`npm publish`,
		].join(' && ')
	}

	return {
		...defaultPkgScripts(),
		...defaultSharedRootScripts(),
		"prepublishOnly:check-bin": EnumScriptsEntry.PREPUBLISH_ONLY_CHECK_BIN,
		"version:bump": "yarn-tool version",
		"npm:publish": "npm publish",
		"npm:publish:bump": bumpVersion(),

		/**
		 * 動態產生各類版本遞增腳本
		 */
		...([
			'patch',
			'minor',
			'major',
			'prerelease',
		] as const).reduce((a, bump, idx) =>
		{
			a[`version:bump:${bump}`] = `node --run version:bump` + (bump ? ` -- --bump ${bump}` : '');
			a[`npm:publish:bump:${bump}`] = bumpVersion(bump);
			return a
		}, {} as Record<string, string>),

		"postpublish:git:commit": `git commit -m "chore(release): publish" . & echo postpublish:git:commit`,
		"postpublish:git:tag": `ynpx --quiet @yarn-tool/tag`,
		"postpublish:changelog": `ynpx --quiet @yarn-tool/changelog && git add ./CHANGELOG.md`,
		"postpublish:git:push": `git push --follow-tags`,
		"postpublish": `node --run postpublish:changelog && node --run postpublish:git:commit && node --run postpublish:git:tag && node --run postpublish:git:push`,
		"ncu": EnumScriptsEntry.NCU,
		"pnpm:dedupe": "pnpm dedupe",
		"ncu:pnpm": "pnpm update",
	}
}
