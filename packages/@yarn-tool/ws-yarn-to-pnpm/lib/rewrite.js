"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.splitCommandSegments = splitCommandSegments;
exports.joinCommandSegments = joinCommandSegments;
exports.dropCommandSegments = dropCommandSegments;
exports.createScriptReferenceMatcher = createScriptReferenceMatcher;
exports.hasYarnCommand = hasYarnCommand;
exports.rewriteCommand = rewriteCommand;
exports.isEchoDisabledScript = isEchoDisabledScript;
const types_1 = require("./types");
const rules_1 = require("./rules");
/**
 * 以 `&&`、`||`、`;`、`|` 拆分指令，分隔符獨立保留
 *
 * @param input - 指令文字
 * @returns 指令段與分隔符
 */
function splitCommandSegments(input) {
    return input.split(/(&&|\|\||;|\|)/).map((text, index) => ({
        isCommand: index % 2 === 0,
        text,
    }));
}
/**
 * 依原順序組回指令文字
 *
 * @param segments - 指令段與分隔符
 * @returns 指令文字
 */
function joinCommandSegments(segments) {
    return segments.map((segment) => segment.text).join('');
}
/**
 * 移除符合條件的指令段，並清掉因此懸空的分隔符
 *
 * @param input - 指令文字
 * @param shouldDrop - 判斷該指令段是否移除
 * @returns 結果文字與是否有段落被移除
 */
function dropCommandSegments(input, shouldDrop) {
    const segments = splitCommandSegments(input);
    let dropped = false;
    const kept = segments.filter((segment) => {
        if (segment.isCommand && shouldDrop(segment.text)) {
            dropped = true;
            return false;
        }
        return true;
    });
    if (!dropped) {
        return { value: input, dropped: false };
    }
    /**
     * 移除開頭、結尾與連續的分隔符，否則 `A && B` 移除 B 後會留下 `A &&`
     */
    const cleaned = [];
    for (const segment of kept) {
        if (!segment.isCommand) {
            const last = cleaned[cleaned.length - 1];
            if (cleaned.length === 0 || !last.isCommand) {
                continue;
            }
        }
        cleaned.push(segment);
    }
    while (cleaned.length > 0 && !cleaned[cleaned.length - 1].isCommand) {
        cleaned.pop();
    }
    return { value: joinCommandSegments(cleaned).trim(), dropped: true };
}
/**
 * 建立 script 參照檢查：`node --run <name>` 與 `run <name>` 都算參照
 *
 * @param names - script 名稱集合
 * @returns 判斷單一指令段是否參照了其中一個 script
 */
function createScriptReferenceMatcher(names) {
    const alternatives = [...names].map(escapeRegExp).join('|');
    if (alternatives === '') {
        return () => false;
    }
    const pattern = new RegExp(String.raw `(?:^|[\s;&|])(?:node\s+)?(?:--run|run)\s+(?:${alternatives})(?![\w-])`);
    return (command) => pattern.test(command);
}
/**
 * 判斷文字是否含有 yarn 指令
 *
 * @param text - 待檢查文字
 * @returns 是否含有 yarn 指令
 */
function hasYarnCommand(text) {
    return text.match(rules_1.YARN_COMMAND_PATTERN) !== null;
}
/**
 * 改寫單一指令文字：可安全的項目直接改寫，不確定的項目只回報不修改
 *
 * @param input - 原始指令文字
 * @param options - 改寫選項
 * @returns 改寫後文字與紀錄
 */
function rewriteCommand(input, options = {}) {
    const manual = [];
    const applied = [];
    /** 整段改寫前的 yarn 訊號，用於判斷 `-W` 是否還能安全換算 */
    const hadYarn = hasYarnCommand(input) || input.match(rules_1.YARN_TOOL_ROOT_PATTERN) !== null || input.includes(rules_1.FIX_WS_LINKS_TOKEN);
    let value = input;
    /**
     * script 執行寫法：名稱含符號且原指令帶 `--` 走 node --run（該寫法需 `--` 分隔參數），
     * 其餘一律 pnpm run 並移除分隔符。此步驟須早於通用 yarn 指令規則
     */
    const runResult = value.replace(rules_1.YARN_RUN_PATTERN, (_match, name, args) => {
        return (0, rules_1.resolveScriptRun)(name, args);
    });
    if (runResult !== value) {
        value = runResult;
        applied.push('yarn-run');
    }
    /**
     * 依規則表改寫 yarn 指令，逐條套用並記錄實際生效的規則
     */
    for (const rule of rules_1.YARN_COMMAND_RULES) {
        const next = value.replace(rule.pattern, rule.replacement);
        if (next !== value) {
            value = next;
            applied.push(rule.id);
        }
    }
    /**
     * script 簡寫直接換成同名 pnpm 指令；內建子指令缺少同名對應者只回報不修改
     */
    value = value.replace(rules_1.YARN_SHORTHAND_PATTERN, (match, word) => {
        if (rules_1.YARN_BUILTIN_MANUAL.has(word)) {
            return match;
        }
        applied.push('yarn-shorthand');
        return `pnpm ${word}`;
    });
    if (hasYarnCommand(value)) {
        manual.push({
            disposition: types_1.EnumConversionDisposition.MANUAL,
            message: (0, rules_1.describeYarnLeftover)(value),
            before: value.trim(),
        });
    }
    if (value.match(rules_1.YARN_TOOL_ROOT_PATTERN) !== null) {
        manual.push({
            disposition: types_1.EnumConversionDisposition.MANUAL,
            message: rules_1.YARN_TOOL_ROOT_MESSAGE,
            before: value.trim(),
        });
    }
    /**
     * `-W` 是 yarn 的 workspace root 參數，pnpm 只認小寫 `-w`；
     * 僅在整段已不再依賴 yarn 時才換算，避免破壞尚未轉換的 yarn 指令
     */
    if (hadYarn && !hasYarnCommand(value)) {
        const next = value.replace(rules_1.YARN_WORKSPACE_ROOT_PATTERN, rules_1.PNPM_WORKSPACE_ROOT_FLAG);
        if (next !== value) {
            value = next;
            applied.push('workspace-root-flag');
        }
    }
    /**
     * npx 執行器：jest / tsc / yarn-tool 與已宣告的依賴直接呼叫；本就該經執行器的指令保留 ynpx
     * 且不列入人工判定，其餘改用 ynpx 並回報 —— 改寫與「是否保留執行器」的判定互不衝突
     */
    let keptNpx;
    value = value.replace(rules_1.NPX_PATTERN, (match, word) => {
        var _a;
        if (rules_1.NPX_DIRECT_COMMANDS.has(word) || ((_a = options.dependencies) === null || _a === void 0 ? void 0 : _a.has(word))) {
            applied.push('npx-direct');
            return word;
        }
        applied.push('npx-ynpx');
        if (!rules_1.NPX_RUNNER_COMMANDS.has(word)) {
            keptNpx = match;
        }
        return `${rules_1.YNPX_RUNNER} ${word}`;
    });
    if (keptNpx !== undefined) {
        manual.push({
            disposition: types_1.EnumConversionDisposition.MANUAL,
            message: rules_1.NPX_LEFTOVER_MESSAGE,
            before: keptNpx,
        });
    }
    /**
     * 以 `echo ` 註解掉被停用的指令：保留原文供閱讀，只讓它不再執行。
     * 必須排在 npx 改寫之後，被註解的內容才是最終寫法
     */
    const echoResult = echoDisableCommands(value);
    if (echoResult !== value) {
        value = echoResult;
        applied.push('echo-disable');
    }
    const ignoreEngines = value.match(rules_1.IGNORE_ENGINES_PATTERN);
    if (ignoreEngines) {
        manual.push({
            disposition: types_1.EnumConversionDisposition.MANUAL,
            message: rules_1.IGNORE_ENGINES_MESSAGE,
            before: ignoreEngines[0],
        });
    }
    const notes = [];
    if (value !== input) {
        notes.push({
            disposition: types_1.EnumConversionDisposition.AUTO,
            message: applied.length > 0 ? `applied: ${[...new Set(applied)].join(', ')}` : 'rewritten',
            before: input.trim(),
            after: value.trim(),
        });
    }
    notes.push(...manual);
    return { value, notes };
}
/**
 * 將涉及被停用指令的段落加上 `echo ` 前綴，已註解者不重複處理
 *
 * @param input - 指令文字
 * @returns 註解後的文字，無變動時與輸入相同
 */
function echoDisableCommands(input) {
    let changed = false;
    const segments = splitCommandSegments(input).map((segment) => {
        const command = segment.isCommand ? segment.text.trim() : '';
        if (!segment.isCommand || !(0, rules_1.isEchoInvocation)(command)) {
            return segment;
        }
        changed = true;
        return {
            ...segment,
            text: `${segment.text.slice(0, segment.text.length - segment.text.trimStart().length)}echo ${command}`,
        };
    });
    return changed ? joinCommandSegments(segments) : input;
}
/**
 * 判斷 script 是否已全數以 `echo ` 註解且涉及被停用的指令；
 * 這種 script 已無作用，呼叫端可一併移除
 *
 * @param text - script 內容
 * @returns 是否已無作用
 */
function isEchoDisabledScript(text) {
    const commands = splitCommandSegments(text).filter((segment) => segment.isCommand);
    return commands.length > 0
        && commands.every((segment) => /^echo(\s|$)/.test(segment.text.trim()))
        && (0, rules_1.hasEchoDisabledTarget)(text);
}
/**
 * 轉義正規表示式的特殊字元
 *
 * @param input - 原始字串
 * @returns 可安全置入正則的字串
 */
function escapeRegExp(input) {
    return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
//# sourceMappingURL=rewrite.js.map