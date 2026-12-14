/**
 * yarn 指令識別：以 lookbehind / lookahead 排除 `yarn-tool`、`yarn.lock` 這類僅含 yarn 字樣的識別字，
 * 避免把套件名與設定檔名誤判為 yarn 指令
 */
const YARN_TOKEN = String.raw`(?<![\w@./-])yarn(?![\w./-])`;

/**
 * 單一文字改寫規則
 */
export interface ITextRewriteRule
{
	/** 規則識別，回報時指出套用了哪些規則 */
	id: string;
	/** 比對模式 */
	pattern: RegExp;
	/** 替換結果 */
	replacement: string;
}

/**
 * yarn 指令比對模式，供殘留偵測使用
 */
export const YARN_COMMAND_PATTERN = new RegExp(YARN_TOKEN, 'g');

/**
 * yarn 指令改寫規則。
 * 陣列順序即套用順序，較具體的規則必須排在一般規則之前
 */
export const YARN_COMMAND_RULES: readonly ITextRewriteRule[] = [
	{
		id: 'yarn-run',
		pattern: new RegExp(String.raw`${YARN_TOKEN} run `, 'g'),
		replacement: 'pnpm run ',
	},
	{
		id: 'yarn-workspace-run',
		pattern: new RegExp(String.raw`${YARN_TOKEN} workspace (\S+) run `, 'g'),
		replacement: 'pnpm --filter $1 run ',
	},
	{
		id: 'yarn-workspace',
		pattern: new RegExp(String.raw`${YARN_TOKEN} workspace (\S+) `, 'g'),
		replacement: 'pnpm --filter $1 ',
	},
	{
		id: 'yarn-install',
		pattern: new RegExp(String.raw`${YARN_TOKEN} install(?![\w-])`, 'g'),
		replacement: 'pnpm install',
	},
	{
		id: 'yarn-add',
		pattern: new RegExp(String.raw`${YARN_TOKEN} add `, 'g'),
		replacement: 'pnpm add ',
	},
	{
		id: 'yarn-tool-root-run',
		pattern: /yarn-tool root run /g,
		replacement: 'pnpm -w run ',
	},
];

/**
 * script 簡寫比對：`yarn <script>` 可直接換成 `pnpm <script>`，
 * 並依 pnpm 的呼叫方式移除傳參分隔符 `--`
 */
export const YARN_SHORTHAND_PATTERN = new RegExp(
	String.raw`${YARN_TOKEN}\s+(\S+)(?:\s+--(?=\s|$))?`,
	'g',
);

/**
 * `yarn run <name>` 比對：可攜帶 `--` 分隔符與其後的參數，參數取到該指令段結尾
 */
export const YARN_RUN_PATTERN = new RegExp(
	String.raw`${YARN_TOKEN} run (\S+)(?:\s+--(?=\s|$)\s*([\s\S]*)$)?`,
);

/**
 * script 名稱含此類符號（如 `test:tsc`）時，執行寫法改走 node --run
 */
export const SCRIPT_NAME_SYMBOL_PATTERN = /[^\w-]/;

/**
 * 決定 script 的執行寫法：名稱含符號且原指令帶 `--` 時走 node --run（該寫法必須以 `--` 分隔參數），
 * 其餘一律 pnpm run 並移除分隔符（pnpm 不需要 `--`）
 *
 * @param name - script 名稱
 * @param args - 分隔符之後的參數；原指令沒有 `--` 時為 undefined
 * @returns 執行寫法
 */
export function resolveScriptRun(name: string, args?: string): string
{
	if (args !== undefined && SCRIPT_NAME_SYMBOL_PATTERN.test(name))
	{
		return `node --run ${name}${args ? ` -- ${args}` : ''}`;
	}

	return `pnpm run ${name}${args ? ` ${args}` : ''}`;
}

/**
 * 需人工判定的 yarn 內建子指令。
 * 未列於此處的詞視為 script 名稱，可安全改寫為同名 pnpm 指令
 */
export const YARN_BUILTIN_MANUAL: ReadonlySet<string> = new Set([
	'add',
	'cache',
	'check',
	'config',
	'constraints',
	'create',
	'generate-lock-entry',
	'global',
	'help',
	'import',
	'info',
	'init',
	'install',
	'login',
	'logout',
	'node',
	'owner',
	'pack',
	'plugin',
	'policies',
	'publish',
	'rebuild',
	'run',
	'set',
	'tag',
	'team',
	'unplug',
	'upgrade',
	'upgrade-interactive',
	'version',
	'workspace',
	'workspaces',
]);

/**
 * yarn 殘留片段的處理提示，依片段特徵給出比預設說明更具體的處置方向
 */
export const YARN_LEFTOVER_HINTS: readonly { pattern: RegExp; message: string }[] = [
	{
		pattern: /\bcache\b/i,
		message: 'yarn cache usage; replace the cache step with pnpm/setup@v1 (cache: true)',
	},
	{
		pattern: /\bglobal\b/,
		message: 'yarn global usage; pnpm installs global packages with `pnpm add -g`',
	},
];

/**
 * 未映射 yarn 殘留的預設說明
 */
export const YARN_LEFTOVER_MESSAGE = 'unmapped yarn usage; map it to the pnpm equivalent manually';

/**
 * pnpm 的 workspace root 參數；yarn 的大寫 `-W` 在 pnpm 會直接報錯
 */
export const PNPM_WORKSPACE_ROOT_FLAG = '-w';

/**
 * 未映射的 `yarn-tool root` 用法說明
 */
export const YARN_TOOL_ROOT_MESSAGE = `unmapped \`yarn-tool root\` usage; the pnpm equivalent is \`pnpm ${PNPM_WORKSPACE_ROOT_FLAG}\``;

/**
 * `yarn-tool root` 殘留比對
 */
export const YARN_TOOL_ROOT_PATTERN = /yarn-tool root(?![\w-])/g;

/**
 * yarn 的 workspace root 參數比對
 */
export const YARN_WORKSPACE_ROOT_PATTERN = /(?<![\w-])-W(?![\w-])/g;

/**
 * npx 比對：擷取執行器後的指令名稱
 */
export const NPX_PATTERN = /(?<![\w@./-])npx\s+(\S+)/g;

/**
 * npx 後應直接呼叫的指令，不經任何執行器
 */
export const NPX_DIRECT_COMMANDS: ReadonlySet<string> = new Set(['jest', 'tsc', 'yarn-tool']);

/**
 * npx 改寫後採用的執行器；ynpx 已支援 pnpm，非 yarn 專屬工具
 */
export const YNPX_RUNNER = 'ynpx';

/**
 * 保留執行器時的人工待辦：改寫已完成，只剩保留或直接執行兩種判定
 */
export const NPX_LEFTOVER_MESSAGE = `npx rewritten to ${YNPX_RUNNER}; decide whether to keep the runner or call the dependency directly`;

/**
 * pnpm 不支援的 yarn 參數
 */
const IGNORE_ENGINES_FLAG = '--ignore-engines';

/**
 * `--ignore-engines` 比對
 */
export const IGNORE_ENGINES_PATTERN = new RegExp(String.raw`(?<![\w-])${IGNORE_ENGINES_FLAG}(?![\w-])`, 'g');

/**
 * `--ignore-engines` 的處置說明：pnpm 沒有對應參數，替代做法取決於原意圖
 */
export const IGNORE_ENGINES_MESSAGE = `pnpm does not support ${IGNORE_ENGINES_FLAG}; drop it, or switch to --ignore-scripts / the engine-strict config`;

/**
 * yarn 專屬的 workspace 連結修復工具。
 * 以 yarn 的方式修正連結會破壞 pnpm 的依賴樹
 */
export const FIX_WS_LINKS_TOKEN = 'fix-ws-links';

/**
 * 停用 fix-ws-links 後的替代 script 內容
 */
export const FIX_WS_LINKS_SKIP_SCRIPT = `echo skip ${FIX_WS_LINKS_TOKEN} (yarn-only)`;

/**
 * fix-ws-links 停用說明
 */
export const FIX_WS_LINKS_MESSAGE = `${FIX_WS_LINKS_TOKEN} is yarn-only; the invocation is disabled so it cannot corrupt the pnpm dependency tree`;

/**
 * script 參照比對：`node --run <script>`、`run <script>` 屬於參照而非直接執行工具
 */
export const FIX_WS_LINKS_REFERENCE_PATTERN = /(?:^|[\s;&|])(?:node\s+)?(?:--run|run)\s+\S*fix-ws-links(?![\w-])/;

/**
 * 依片段特徵回傳未映射 yarn 殘留的處置說明
 *
 * @param fragment - 殘留片段
 * @returns 處置說明
 */
export function describeYarnLeftover(fragment: string): string
{
	for (const hint of YARN_LEFTOVER_HINTS)
	{
		if (hint.pattern.test(fragment))
		{
			return hint.message;
		}
	}

	return YARN_LEFTOVER_MESSAGE;
}

/**
 * 判斷片段是否為 fix-ws-links 的直接執行，script 參照不算
 *
 * @param segment - 單一指令段
 * @returns 是否為直接執行
 */
export function isFixWsLinksInvocation(segment: string): boolean
{
	return segment.includes(FIX_WS_LINKS_TOKEN) && !FIX_WS_LINKS_REFERENCE_PATTERN.test(segment);
}
