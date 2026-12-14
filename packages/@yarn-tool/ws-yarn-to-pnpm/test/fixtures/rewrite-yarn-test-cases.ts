import type { IRewriteCommandTestGroup } from '../lib/rewrite-command-harness';

/**
 * 一般 yarn → pnpm 改寫的測試資料集
 *
 * 以單一陣列導出所有群組，測試檔據此自動產生案例，新增用例不需改測試邏輯
 */
export const rewriteYarnTestGroups: readonly IRewriteCommandTestGroup[] = [
	{
		name: 'yarn run 寫法',
		testCases: [
			{
				name: 'yarn run 換成 pnpm run',
				input: 'yarn run test',
				expected: 'pnpm run test',
			},
			{
				name: '移除傳參分隔符',
				input: 'yarn run test -- -u',
				expected: 'pnpm run test -u',
			},
			{
				name: '名稱含符號且帶 -- 改走 node --run',
				input: 'yarn run test:tsc -- -u',
				expected: 'node --run test:tsc -- -u',
			},
			{
				name: '名稱含符號但無 -- 走 pnpm run',
				input: 'yarn run test:tsc',
				expected: 'pnpm run test:tsc',
			},
			{
				name: '-- 後接旗標不視為分隔符',
				input: 'yarn run test --coverage',
				expected: 'pnpm run test --coverage',
			},
			{
				name: '分隔符後無參數不留尾隨 --',
				input: 'yarn run test --',
				expected: 'pnpm run test',
			},
			{
				name: '多段指令逐一改寫',
				input: 'yarn run test && yarn run build',
				expected: 'pnpm run test && pnpm run build',
			},
			{
				name: 'workspace 子指令改用 --filter',
				input: 'yarn workspace @scope/pkg run build',
				expected: 'pnpm --filter @scope/pkg run build',
			},
			{
				name: 'workspace exec 改用 --filter',
				input: 'yarn workspace @scope/pkg exec foo',
				expected: 'pnpm --filter @scope/pkg exec foo',
			},
		],
	},
	{
		name: 'yarn 基本指令',
		testCases: [
			{
				name: 'install 改寫',
				input: 'yarn install --frozen-lockfile',
				expected: 'pnpm install --frozen-lockfile',
			},
			{
				name: 'add 的 workspace root 參數改小寫',
				input: 'yarn add -W typescript',
				expected: 'pnpm add -w typescript',
			},
			{
				name: 'yarn-tool root run 改用 -w',
				input: 'yarn-tool root run build',
				expected: 'pnpm -w run build',
			},
			{
				name: 'yarn-tool 是套件名不改寫',
				input: 'yarn-tool sort',
				expected: 'yarn-tool sort',
			},
			{
				name: 'yarn.lock 不是指令不改寫',
				input: 'echo yarn.lock dedup',
				expected: 'echo yarn.lock dedup',
			},
		],
	},
	{
		name: 'script 簡寫與內建子指令',
		testCases: [
			{
				name: '簡寫 script 換成同名 pnpm 指令',
				input: 'yarn build',
				expected: 'pnpm build',
			},
			{
				name: '同名內建子指令維持原樣',
				input: 'yarn why',
				expected: 'pnpm why',
			},
			{
				name: '內建子指令的參數保留',
				input: 'yarn why --json',
				expected: 'pnpm why --json',
			},
			{
				name: '無同名對應的內建子指令只回報不改寫',
				input: 'yarn global add foo',
				expected: 'yarn global add foo',
			},
			{
				name: '缺少參數的 yarn 只回報不改寫',
				input: 'yarn',
				expected: 'yarn',
			},
		],
	},
	{
		name: '需人工判定',
		testCases: [
			{
				name: '不支援的參數改寫後仍回報',
				input: 'yarn install --ignore-engines',
				expected: 'pnpm install --ignore-engines',
			},
			{
				name: '未映射的 yarn 內建子指令回報',
				input: 'yarn upgrade --latest',
				expected: 'yarn upgrade --latest',
			},
			{
				name: '未映射的 yarn-tool root 回報',
				input: 'yarn-tool root exec foo',
				expected: 'yarn-tool root exec foo',
			},
			{
				name: 'workflow 內的指令同樣改寫',
				input: 'run: yarn run ci:build',
				expected: 'run: pnpm run ci:build',
			},
		],
	},
];
