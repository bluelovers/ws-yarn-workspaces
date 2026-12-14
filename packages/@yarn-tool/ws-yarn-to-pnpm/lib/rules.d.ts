/**
 * 單一文字改寫規則
 */
export interface ITextRewriteRule {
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
export declare const YARN_COMMAND_PATTERN: RegExp;
/**
 * yarn 指令改寫規則。
 * 陣列順序即套用順序，較具體的規則必須排在一般規則之前
 */
export declare const YARN_COMMAND_RULES: readonly ITextRewriteRule[];
/**
 * script 簡寫比對：`yarn <script>` 可直接換成 `pnpm <script>`，
 * 並依 pnpm 的呼叫方式移除傳參分隔符 `--`
 */
export declare const YARN_SHORTHAND_PATTERN: RegExp;
/**
 * `yarn run <name>` 比對：可攜帶 `--` 分隔符與其後的參數，參數取到該指令段結尾
 */
export declare const YARN_RUN_PATTERN: RegExp;
/**
 * script 名稱含此類符號（如 `test:tsc`）時，執行寫法改走 node --run
 */
export declare const SCRIPT_NAME_SYMBOL_PATTERN: RegExp;
/**
 * 決定 script 的執行寫法：名稱含符號且原指令帶 `--` 時走 node --run（該寫法必須以 `--` 分隔參數），
 * 其餘一律 pnpm run 並移除分隔符（pnpm 不需要 `--`）
 *
 * @param name - script 名稱
 * @param args - 分隔符之後的參數；原指令沒有 `--` 時為 undefined
 * @returns 執行寫法
 */
export declare function resolveScriptRun(name: string, args?: string): string;
/**
 * 需人工判定的 yarn 內建子指令。
 * 未列於此處的詞視為 script 名稱，可安全改寫為同名 pnpm 指令
 */
export declare const YARN_BUILTIN_MANUAL: ReadonlySet<string>;
/**
 * yarn 殘留片段的處理提示，依片段特徵給出比預設說明更具體的處置方向
 */
export declare const YARN_LEFTOVER_HINTS: readonly {
    pattern: RegExp;
    message: string;
}[];
/**
 * 未映射 yarn 殘留的預設說明
 */
export declare const YARN_LEFTOVER_MESSAGE = "unmapped yarn usage; map it to the pnpm equivalent manually";
/**
 * pnpm 的 workspace root 參數；yarn 的大寫 `-W` 在 pnpm 會直接報錯
 */
export declare const PNPM_WORKSPACE_ROOT_FLAG = "-w";
/**
 * 未映射的 `yarn-tool root` 用法說明
 */
export declare const YARN_TOOL_ROOT_MESSAGE = "unmapped `yarn-tool root` usage; the pnpm equivalent is `pnpm -w`";
/**
 * `yarn-tool root` 殘留比對
 */
export declare const YARN_TOOL_ROOT_PATTERN: RegExp;
/**
 * yarn 的 workspace root 參數比對
 */
export declare const YARN_WORKSPACE_ROOT_PATTERN: RegExp;
/**
 * npx 比對：擷取執行器後的指令名稱
 */
export declare const NPX_PATTERN: RegExp;
/**
 * npx 後應直接呼叫的指令，不經任何執行器
 */
export declare const NPX_DIRECT_COMMANDS: ReadonlySet<string>;
/**
 * 應保留執行器的指令：這類指令本就該經 `npx` 這類執行器呼叫，
 * 改寫成 ynpx 之後不再回報「保留執行器或直接執行」的判定
 */
export declare const NPX_RUNNER_COMMANDS: ReadonlySet<string>;
/**
 * npx 改寫後採用的執行器；ynpx 已支援 pnpm，非 yarn 專屬工具
 */
export declare const YNPX_RUNNER = "ynpx";
/**
 * 保留執行器時的人工待辦：改寫已完成，只剩保留或直接執行兩種判定
 */
export declare const NPX_LEFTOVER_MESSAGE = "npx rewritten to ynpx; decide whether to keep the runner or call the dependency directly";
/**
 * `--ignore-engines` 比對
 */
export declare const IGNORE_ENGINES_PATTERN: RegExp;
/**
 * `--ignore-engines` 的處置說明：pnpm 沒有對應參數，替代做法取決於原意圖
 */
export declare const IGNORE_ENGINES_MESSAGE = "pnpm does not support --ignore-engines; drop it, or switch to --ignore-scripts / the engine-strict config";
/**
 * yarn 專屬的 workspace 連結修復工具。
 * 以 yarn 的方式修正連結會破壞 pnpm 的依賴樹
 */
export declare const FIX_WS_LINKS_TOKEN = "fix-ws-links";
/**
 * 以 `echo ` 註解掉的指令：保留原文供閱讀，只讓它不再執行
 */
export declare const ECHO_DISABLED_COMMANDS: ReadonlySet<string>;
/**
 * 判斷 token 是否為被停用的指令
 *
 * @param token - 指令 token
 * @returns 是否被停用
 */
export declare function isEchoDisabledTarget(token: string): boolean;
/**
 * 判斷整段文字是否提及被停用的指令
 *
 * @param text - 指令文字
 * @returns 是否提及
 */
export declare function hasEchoDisabledTarget(text: string): boolean;
/**
 * 判斷指令段是否為被停用指令的直接執行；
 * `run <script>` 這類參照與已註解的段落都不算
 *
 * @param segment - 單一指令段
 * @returns 是否為直接執行
 */
export declare function isEchoInvocation(segment: string): boolean;
/**
 * 依片段特徵回傳未映射 yarn 殘留的處置說明
 *
 * @param fragment - 殘留片段
 * @returns 處置說明
 */
export declare function describeYarnLeftover(fragment: string): string;
