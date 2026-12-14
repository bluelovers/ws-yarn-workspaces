"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ECHO_DISABLED_COMMANDS = exports.FIX_WS_LINKS_TOKEN = exports.IGNORE_ENGINES_MESSAGE = exports.IGNORE_ENGINES_PATTERN = exports.NPX_LEFTOVER_MESSAGE = exports.YNPX_RUNNER = exports.NPX_RUNNER_COMMANDS = exports.NPX_DIRECT_COMMANDS = exports.NPX_PATTERN = exports.YARN_WORKSPACE_ROOT_PATTERN = exports.YARN_TOOL_ROOT_PATTERN = exports.YARN_TOOL_ROOT_MESSAGE = exports.PNPM_WORKSPACE_ROOT_FLAG = exports.YARN_LEFTOVER_MESSAGE = exports.YARN_LEFTOVER_HINTS = exports.YARN_BUILTIN_MANUAL = exports.SCRIPT_NAME_SYMBOL_PATTERN = exports.YARN_RUN_PATTERN = exports.YARN_SHORTHAND_PATTERN = exports.YARN_COMMAND_RULES = exports.YARN_COMMAND_PATTERN = void 0;
exports.resolveScriptRun = resolveScriptRun;
exports.isEchoDisabledTarget = isEchoDisabledTarget;
exports.hasEchoDisabledTarget = hasEchoDisabledTarget;
exports.isEchoInvocation = isEchoInvocation;
exports.describeYarnLeftover = describeYarnLeftover;
/**
 * yarn 指令識別：以 lookbehind / lookahead 排除 `yarn-tool`、`yarn.lock` 這類僅含 yarn 字樣的識別字，
 * 避免把套件名與設定檔名誤判為 yarn 指令
 */
const YARN_TOKEN = String.raw `(?<![\w@./-])yarn(?![\w./-])`;
/**
 * yarn 指令比對模式，供殘留偵測使用
 */
exports.YARN_COMMAND_PATTERN = new RegExp(YARN_TOKEN, 'g');
/**
 * yarn 指令改寫規則。
 * 陣列順序即套用順序，較具體的規則必須排在一般規則之前
 */
exports.YARN_COMMAND_RULES = [
    {
        id: 'yarn-run',
        pattern: new RegExp(String.raw `${YARN_TOKEN} run `, 'g'),
        replacement: 'pnpm run ',
    },
    {
        id: 'yarn-workspace-run',
        pattern: new RegExp(String.raw `${YARN_TOKEN} workspace (\S+) run `, 'g'),
        replacement: 'pnpm --filter $1 run ',
    },
    {
        id: 'yarn-workspace',
        pattern: new RegExp(String.raw `${YARN_TOKEN} workspace (\S+) `, 'g'),
        replacement: 'pnpm --filter $1 ',
    },
    {
        id: 'yarn-install',
        pattern: new RegExp(String.raw `${YARN_TOKEN} install(?![\w-])`, 'g'),
        replacement: 'pnpm install',
    },
    {
        id: 'yarn-add',
        pattern: new RegExp(String.raw `${YARN_TOKEN} add `, 'g'),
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
exports.YARN_SHORTHAND_PATTERN = new RegExp(String.raw `${YARN_TOKEN}\s+(\S+)(?:\s+--(?=\s|$))?`, 'g');
/**
 * `yarn run <name>` 比對：可攜帶 `--` 分隔符與其後的參數，參數取到該指令段結尾
 */
exports.YARN_RUN_PATTERN = new RegExp(String.raw `${YARN_TOKEN} run (\S+)(?:\s+--(?=\s|$)\s*([\s\S]*)$)?`);
/**
 * script 名稱含此類符號（如 `test:tsc`）時，執行寫法改走 node --run
 */
exports.SCRIPT_NAME_SYMBOL_PATTERN = /[^\w-]/;
/**
 * 決定 script 的執行寫法：名稱含符號且原指令帶 `--` 時走 node --run（該寫法必須以 `--` 分隔參數），
 * 其餘一律 pnpm run 並移除分隔符（pnpm 不需要 `--`）
 *
 * @param name - script 名稱
 * @param args - 分隔符之後的參數；原指令沒有 `--` 時為 undefined
 * @returns 執行寫法
 */
function resolveScriptRun(name, args) {
    if (args !== undefined && exports.SCRIPT_NAME_SYMBOL_PATTERN.test(name)) {
        return `node --run ${name}${args ? ` -- ${args}` : ''}`;
    }
    return `pnpm run ${name}${args ? ` ${args}` : ''}`;
}
/**
 * 需人工判定的 yarn 內建子指令。
 * 未列於此處的詞視為 script 名稱，可安全改寫為同名 pnpm 指令
 */
exports.YARN_BUILTIN_MANUAL = new Set([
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
exports.YARN_LEFTOVER_HINTS = [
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
exports.YARN_LEFTOVER_MESSAGE = 'unmapped yarn usage; map it to the pnpm equivalent manually';
/**
 * pnpm 的 workspace root 參數；yarn 的大寫 `-W` 在 pnpm 會直接報錯
 */
exports.PNPM_WORKSPACE_ROOT_FLAG = '-w';
/**
 * 未映射的 `yarn-tool root` 用法說明
 */
exports.YARN_TOOL_ROOT_MESSAGE = `unmapped \`yarn-tool root\` usage; the pnpm equivalent is \`pnpm ${exports.PNPM_WORKSPACE_ROOT_FLAG}\``;
/**
 * `yarn-tool root` 殘留比對
 */
exports.YARN_TOOL_ROOT_PATTERN = /yarn-tool root(?![\w-])/g;
/**
 * yarn 的 workspace root 參數比對
 */
exports.YARN_WORKSPACE_ROOT_PATTERN = /(?<![\w-])-W(?![\w-])/g;
/**
 * npx 比對：擷取執行器後的指令名稱
 */
exports.NPX_PATTERN = /(?<![\w@./-])npx\s+(\S+)/g;
/**
 * npx 後應直接呼叫的指令，不經任何執行器
 */
exports.NPX_DIRECT_COMMANDS = new Set(['jest', 'tsc', 'yarn-tool']);
/**
 * 應保留執行器的指令：這類指令本就該經 `npx` 這類執行器呼叫，
 * 改寫成 ynpx 之後不再回報「保留執行器或直接執行」的判定
 */
exports.NPX_RUNNER_COMMANDS = new Set([
    '@bluelovers/dts-bundle-generator',
    '@bluelovers/tsdx',
    'get-current-tsconfig',
    'sync-lockfile',
    '@yarn-tool/fix-ws-links',
    'nyc',
    'eslint',
]);
/**
 * npx 改寫後採用的執行器；ynpx 已支援 pnpm，非 yarn 專屬工具
 */
exports.YNPX_RUNNER = 'ynpx';
/**
 * 保留執行器時的人工待辦：改寫已完成，只剩保留或直接執行兩種判定
 */
exports.NPX_LEFTOVER_MESSAGE = `npx rewritten to ${exports.YNPX_RUNNER}; decide whether to keep the runner or call the dependency directly`;
/**
 * pnpm 不支援的 yarn 參數
 */
const IGNORE_ENGINES_FLAG = '--ignore-engines';
/**
 * `--ignore-engines` 比對
 */
exports.IGNORE_ENGINES_PATTERN = new RegExp(String.raw `(?<![\w-])${IGNORE_ENGINES_FLAG}(?![\w-])`, 'g');
/**
 * `--ignore-engines` 的處置說明：pnpm 沒有對應參數，替代做法取決於原意圖
 */
exports.IGNORE_ENGINES_MESSAGE = `pnpm does not support ${IGNORE_ENGINES_FLAG}; drop it, or switch to --ignore-scripts / the engine-strict config`;
/**
 * yarn 專屬的 workspace 連結修復工具。
 * 以 yarn 的方式修正連結會破壞 pnpm 的依賴樹
 */
exports.FIX_WS_LINKS_TOKEN = 'fix-ws-links';
/**
 * 以 `echo ` 註解掉的指令：保留原文供閱讀，只讓它不再執行
 */
exports.ECHO_DISABLED_COMMANDS = new Set([
    exports.FIX_WS_LINKS_TOKEN,
    'sync-lockfile',
]);
/**
 * `run <script>` / `node --run <script>` 被呼叫的名稱比對；
 * 這類是對 script 的參照，不是直接執行被停用的指令
 */
const SCRIPT_RUN_OPERAND_PATTERN = /(?:^|[\s;&|])(?:node\s+)?(?:--run|run)\s+(\S+)/;
/**
 * 取指令 token 的基名，讓 `@yarn-tool/fix-ws-links` 與 `fix-ws-links` 視為同一個指令
 *
 * @param token - 指令 token
 * @returns 基名
 */
function commandBaseName(token) {
    var _a;
    return ((_a = token.split('/').pop()) !== null && _a !== void 0 ? _a : token).replace(/\.js$/, '');
}
/**
 * 判斷 token 是否為被停用的指令
 *
 * @param token - 指令 token
 * @returns 是否被停用
 */
function isEchoDisabledTarget(token) {
    return exports.ECHO_DISABLED_COMMANDS.has(commandBaseName(token));
}
/**
 * 判斷整段文字是否提及被停用的指令
 *
 * @param text - 指令文字
 * @returns 是否提及
 */
function hasEchoDisabledTarget(text) {
    return text.split(/\s+/).some(isEchoDisabledTarget);
}
/**
 * 判斷指令段是否為被停用指令的直接執行；
 * `run <script>` 這類參照與已註解的段落都不算
 *
 * @param segment - 單一指令段
 * @returns 是否為直接執行
 */
function isEchoInvocation(segment) {
    const command = segment.trim();
    /** 已以 echo 註解者不重複處理，確保重複執行不會疊加前綴 */
    if (/^echo(\s|$)/.test(command)) {
        return false;
    }
    const reference = SCRIPT_RUN_OPERAND_PATTERN.exec(command);
    if (reference && isEchoDisabledTarget(reference[1])) {
        return false;
    }
    return command.split(/\s+/).some(isEchoDisabledTarget);
}
/**
 * 依片段特徵回傳未映射 yarn 殘留的處置說明
 *
 * @param fragment - 殘留片段
 * @returns 處置說明
 */
function describeYarnLeftover(fragment) {
    for (const hint of exports.YARN_LEFTOVER_HINTS) {
        if (hint.pattern.test(fragment)) {
            return hint.message;
        }
    }
    return exports.YARN_LEFTOVER_MESSAGE;
}
//# sourceMappingURL=rules.js.map