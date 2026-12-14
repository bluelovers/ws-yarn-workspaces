import type { IRewriteCommandTestGroup } from '../lib/rewrite-command-harness';

/**
 * echo 註解改寫的測試資料集
 *
 * 與一般改寫分開放置，讓停用指令的規則變更只會動到自己的快照
 */
export const rewriteEchoTestGroups: readonly IRewriteCommandTestGroup[] = [
	{
		name: 'echo 註解',
		testCases: [
			{
				name: '停用指令加上 echo 前綴',
				input: 'ynpx @yarn-tool/fix-ws-links',
				expected: 'echo ynpx @yarn-tool/fix-ws-links',
			},
			{
				name: '直接呼叫的停用指令也註解',
				input: 'sync-lockfile',
				expected: 'echo sync-lockfile',
			},
			{
				name: '已註解者不重複加前綴',
				input: 'echo ynpx @yarn-tool/fix-ws-links',
				expected: 'echo ynpx @yarn-tool/fix-ws-links',
			},
			{
				name: 'node --run 參照不註解',
				input: 'node --run prepare:fix-ws-links',
				expected: 'node --run prepare:fix-ws-links',
			},
			{
				name: 'run 參照不註解',
				input: 'pnpm run sync-lockfile',
				expected: 'pnpm run sync-lockfile',
			},
		],
	},
];
