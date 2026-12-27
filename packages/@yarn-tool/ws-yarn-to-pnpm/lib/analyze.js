"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toConversionFinding = toConversionFinding;
exports.analyzePackageJson = analyzePackageJson;
exports.analyzeLernaJson = analyzeLernaJson;
exports.analyzeWorkflowText = analyzeWorkflowText;
const types_1 = require("./types");
const rewrite_1 = require("./rewrite");
const rules_1 = require("./rules");
const package_json_1 = require("@ts-type/package-dts/package-json");
/**
 * 指向整個檔案而非特定欄位的發現位置
 */
const FILE_LOCATION = '(file)';
/**
 * JSON 根節點不是物件時的失敗原因
 */
const UNPARSEABLE_JSON_ROOT = 'unexpected JSON root';
/**
 * 將改寫紀錄轉為發現項目
 *
 * @param kind - 目標檔案類型
 * @param file - 檔案路徑
 * @param location - 檔案內位置
 * @param note - 改寫紀錄
 * @returns 發現項目
 */
function toConversionFinding(kind, file, location, note) {
    return {
        ...note,
        kind,
        file,
        location,
    };
}
/**
 * 判斷值是否為 JSON 物件根節點
 *
 * @param value - 待判斷的值
 * @returns 是否為物件
 */
function isJsonObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
/**
 * 建立綁定檔案位置的發現記錄器
 *
 * @param input - 待轉換的檔案
 * @param findings - 發現清單，記錄器會把結果 push 進去
 * @returns 記錄器
 */
function createFindingPusher(input, findings) {
    return (location, note) => {
        findings.push(toConversionFinding(input.kind, input.file, location, note));
    };
}
/**
 * 解析失敗時的結果：內容不動，只掛上一則人工待辦
 *
 * @param input - 待轉換的 JSON 設定檔
 * @param problem - 失敗原因
 * @returns 未變動的轉換結果
 */
function unparseableJsonFile(input, problem) {
    return {
        kind: input.kind,
        file: input.file,
        changed: false,
        data: input.data,
        findings: [
            toConversionFinding(input.kind, input.file, FILE_LOCATION, {
                disposition: types_1.EnumConversionDisposition.MANUAL,
                message: `unparseable JSON: ${problem}`,
                before: '',
            }),
        ],
    };
}
/**
 * 取得可修改的 JSON 根節點；解析失敗即走回報路徑
 *
 * @param input - 待轉換的 JSON 設定檔
 * @returns 根節點，失敗時回傳 undefined
 */
function openJsonObject(input) {
    if (input.parseError !== undefined) {
        return undefined;
    }
    return isJsonObject(input.data) ? input.data : undefined;
}
/**
 * JSON 設定檔的共同轉換流程：開啟資料 → 留快照 → 交給轉換步驟 → 比對變動
 *
 * @param input - 待轉換的 JSON 設定檔
 * @param convert - 各設定檔專屬的轉換步驟
 * @returns 轉換結果
 */
function analyzeJsonFile(input, convert) {
    var _a;
    const data = openJsonObject(input);
    if (!data) {
        return unparseableJsonFile(input, (_a = input.parseError) !== null && _a !== void 0 ? _a : UNPARSEABLE_JSON_ROOT);
    }
    const snapshot = JSON.stringify(data);
    const findings = [];
    convert(data, createFindingPusher(input, findings));
    return {
        kind: input.kind,
        file: input.file,
        changed: JSON.stringify(data) !== snapshot,
        data,
        findings,
    };
}
/**
 * 收集已宣告的依賴名稱：npm scripts 會把 node_modules/.bin 放進 PATH，
 * 因此已宣告的依賴不必再經 npx 這類執行器
 *
 * @param data - package.json 內容
 * @returns 依賴名稱集合
 */
function collectDeclaredDependencyNames(data) {
    const names = new Set();
    for (const field of package_json_1.packageJsonDependenciesFields) {
        const value = data[field];
        if (isJsonObject(value)) {
            for (const name of Object.keys(value)) {
                names.add(name);
            }
        }
    }
    return names;
}
/**
 * 判斷 script 名稱是否以 yarn 開頭或結尾（如 yarn-、yarn_、:yarn）
 *
 * 這類名稱的 script 不參與轉換，兩輪改寫皆跳過以保留原始指令
 *
 * @param name - script 名稱
 * @returns 是否以 yarn 開頭或結尾
 */
function isYarnNamedScript(name) {
    return name.startsWith('yarn') || name.endsWith('yarn');
}
/**
 * 改寫 package.json 的 scripts：先逐項改寫指令，再移除對已停用 script 的參照
 *
 * @param data - package.json 內容
 * @param dependencies - 已宣告的依賴名稱
 * @param push - 記錄一條發現
 */
function convertPackageJsonScripts(data, dependencies, push) {
    const scripts = data.scripts;
    if (!isJsonObject(scripts)) {
        return;
    }
    /**
     * 第一輪改寫各 script：fix-ws-links 的直接執行整段停用，
     * 停用後變空的 script 以固定字串取代，並記入待處理清單供第二輪比對
     */
    const neutralized = new Set();
    for (const [name, value] of Object.entries(scripts)) {
        if (typeof value !== 'string' || isYarnNamedScript(name)) {
            continue;
        }
        const result = (0, rewrite_1.rewriteCommand)(value, { dependencies });
        const next = result.value;
        if (next !== value) {
            scripts[name] = next;
        }
        for (const note of result.notes) {
            push(`scripts.${name}`, note);
        }
        if ((0, rewrite_1.isEchoDisabledScript)(next)) {
            neutralized.add(name);
        }
    }
    if (neutralized.size === 0) {
        return;
    }
    /**
     * 第二輪移除對已停用 script 的參照（如 `node --run prepare:fix-ws-links`）：
     * 參照本身已無作用，留著只會在 publish 流程多跑一次空指令
     */
    const referencesNeutralized = (0, rewrite_1.createScriptReferenceMatcher)(neutralized);
    for (const [name, value] of Object.entries(scripts)) {
        if (typeof value !== 'string' || isYarnNamedScript(name)) {
            continue;
        }
        const dropped = (0, rewrite_1.dropCommandSegments)(value, referencesNeutralized);
        if (!dropped.dropped) {
            continue;
        }
        const next = dropped.value === '' ? `echo ${value.trim()}` : dropped.value;
        scripts[name] = next;
        push(`scripts.${name}`, {
            disposition: types_1.EnumConversionDisposition.AUTO,
            message: 'applied: drop-disabled-script-reference',
            before: value.trim(),
            after: next,
        });
    }
}
/**
 * 處理 packageManager 欄位：yarn 直接刪除，其餘值交由人工判定
 *
 * @param data - package.json 內容
 * @param push - 記錄一條發現
 */
function convertPackageManagerField(data, push) {
    const packageManager = data.packageManager;
    if (typeof packageManager !== 'string') {
        return;
    }
    if (packageManager.includes('yarn')) {
        delete data.packageManager;
        push('packageManager', {
            disposition: types_1.EnumConversionDisposition.AUTO,
            message: 'applied: remove-package-manager',
            before: packageManager,
        });
        return;
    }
    if (!packageManager.includes('pnpm')) {
        push('packageManager', {
            disposition: types_1.EnumConversionDisposition.MANUAL,
            message: 'packageManager does not reference yarn; decide whether the field should be removed',
            before: packageManager,
        });
    }
}
/**
 * 轉換 package.json：改寫 scripts 與 packageManager，內容未變動時不標記為已變動
 *
 * @param input - 待轉換的 package.json
 * @returns 轉換結果
 */
function analyzePackageJson(input) {
    return analyzeJsonFile(input, (data, push) => {
        convertPackageJsonScripts(data, collectDeclaredDependencyNames(data), push);
        convertPackageManagerField(data, push);
    });
}
/**
 * 轉換 lerna.json：npmClient 換成 pnpm 並移除 useWorkspaces，其餘 yarn 殘留交由人工判定
 *
 * @param input - 待轉換的 lerna.json
 * @returns 轉換結果
 */
function analyzeLernaJson(input) {
    return analyzeJsonFile(input, (data, push) => {
        if (data.npmClient === 'yarn') {
            data.npmClient = 'pnpm';
            push('npmClient', {
                disposition: types_1.EnumConversionDisposition.AUTO,
                message: 'applied: yarn-npm-client',
                before: 'yarn',
                after: 'pnpm',
            });
        }
        if ('useWorkspaces' in data) {
            const removed = JSON.stringify(data.useWorkspaces);
            delete data.useWorkspaces;
            push('useWorkspaces', {
                disposition: types_1.EnumConversionDisposition.AUTO,
                message: 'applied: remove-use-workspaces',
                before: removed,
            });
        }
        if (JSON.stringify(data).match(rules_1.YARN_COMMAND_PATTERN)) {
            push(FILE_LOCATION, {
                disposition: types_1.EnumConversionDisposition.MANUAL,
                message: rules_1.YARN_LEFTOVER_MESSAGE,
                before: JSON.stringify(data),
            });
        }
    });
}
/**
 * 轉換 CI 工作流程：逐行改寫指令並保留原始換行，註解行不參與改寫
 *
 * @param input - 待轉換的工作流程
 * @returns 轉換結果
 */
function analyzeWorkflowText(input) {
    const findings = [];
    const push = createFindingPusher(input, findings);
    const before = input.content;
    /**
     * 以 `(\r?\n)` 切分讓換行符獨立成項，偶數索引才是可改寫的行，
     * 重組後能完全保留原本的 CRLF / LF 慣例
     */
    const parts = before.split(/(\r?\n)/);
    for (let index = 0; index < parts.length; index += 2) {
        const line = parts[index];
        const location = `line ${index / 2 + 1}`;
        /** 註解行不參與改寫，避免把提到 yarn 的說明文字當成待辦 */
        if (/^\s*#/.test(line)) {
            continue;
        }
        const result = (0, rewrite_1.rewriteCommand)(line);
        if (result.value !== line) {
            parts[index] = result.value;
        }
        for (const note of result.notes) {
            push(location, note);
        }
    }
    const content = parts.join('');
    return {
        kind: input.kind,
        file: input.file,
        changed: content !== before,
        content,
        findings,
    };
}
//# sourceMappingURL=analyze.js.map