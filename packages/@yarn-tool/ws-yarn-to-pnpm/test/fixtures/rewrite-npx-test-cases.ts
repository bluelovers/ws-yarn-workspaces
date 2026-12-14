import type { IRewriteCommandTestGroup } from '../lib/rewrite-command-harness';

/**
 * npx 執行器改寫的測試資料集
 *
 * 與一般改寫分開放置，讓 npx 規則的變更只會動到自己的快照
 */
export const rewriteNpxTestGroups: readonly IRewriteCommandTestGroup[] = [
	{
		name: 'npx 執行器',
		testCases: [
			{
				name: '直接呼叫的指令移除執行器',
				input: 'npx jest --passWithNoTests',
				expected: 'jest --passWithNoTests',
			},
			{
				name: '已宣告為依賴者直接呼叫',
				input: 'npx nyc',
				dependencies: ['nyc'],
				expected: 'nyc',
			},
			{
				name: '未宣告的依賴改用 ynpx 並回報',
				input: 'npx mocha',
				expected: 'ynpx mocha',
			},
			{
				name: '本就該經執行器的指令不回報',
				input: 'npx nyc',
				expected: 'ynpx nyc',
			},
			{
				name: '停用指令的 npx 先改寫再註解',
				input: 'npx sync-lockfile',
				expected: 'echo ynpx sync-lockfile',
			},
		],
	},
];
