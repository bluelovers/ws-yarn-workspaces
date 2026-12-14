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
 * npx 殘留說明，交由人工在 `ynpx` 與 `pnpm dlx` 之間取捨
 */
export declare const NPX_LEFTOVER_MESSAGE = "npx usage without a decided runner; switch it to `ynpx` or `pnpm dlx`, or call the command directly";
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
 * 停用 fix-ws-links 後的替代 script 內容
 */
export declare const FIX_WS_LINKS_SKIP_SCRIPT = "echo skip fix-ws-links (yarn-only)";
/**
 * fix-ws-links 停用說明
 */
export declare const FIX_WS_LINKS_MESSAGE = "fix-ws-links is yarn-only; the invocation is disabled so it cannot corrupt the pnpm dependency tree";
/**
 * script 參照比對：`node --run <script>`、`run <script>` 屬於參照而非直接執行工具
 */
export declare const FIX_WS_LINKS_REFERENCE_PATTERN: RegExp;
/**
 * 依片段特徵回傳未映射 yarn 殘留的處置說明
 *
 * @param fragment - 殘留片段
 * @returns 處置說明
 */
export declare function describeYarnLeftover(fragment: string): string;
/**
 * 判斷片段是否為 fix-ws-links 的直接執行，script 參照不算
 *
 * @param segment - 單一指令段
 * @returns 是否為直接執行
 */
export declare function isFixWsLinksInvocation(segment: string): boolean;
