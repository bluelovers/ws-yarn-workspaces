"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runConversion = runConversion;
const find_root_1 = require("@yarn-tool/find-root");
const types_1 = require("./types");
const plan_1 = require("./plan");
const io_1 = require("./io");
/**
 * 執行一次轉換：收集目標 → 建立計畫 → 依選項寫入
 *
 * @param options - 執行選項
 * @returns 執行結果
 */
function runConversion(options = {}) {
    var _a, _b, _c;
    const io = (_a = options.io) !== null && _a !== void 0 ? _a : io_1.nodeConversionIO;
    const collect = (_b = options.collect) !== null && _b !== void 0 ? _b : io_1.collectConversionInputs;
    const rootData = (0, find_root_1.findRootLazy)({ cwd: (_c = options.cwd) !== null && _c !== void 0 ? _c : process.cwd() });
    const root = rootData.root;
    const plan = (0, plan_1.buildConversionPlan)(root, collect(root, io, rootData.hasWorkspace));
    /**
     * 只寫入有安全改寫的檔案；人工待辦一律不落盤，交由使用者判斷
     */
    const written = [];
    if (options.write) {
        for (const file of plan.files) {
            if (!file.changed) {
                continue;
            }
            if (file.kind === types_1.EnumConversionKind.WORKFLOW) {
                io.writeFile(file.file, file.content);
            }
            else {
                io.writeJson(file.file, file.data);
            }
            written.push(file.file);
        }
    }
    return { plan, written, root };
}
//# sourceMappingURL=run.js.map