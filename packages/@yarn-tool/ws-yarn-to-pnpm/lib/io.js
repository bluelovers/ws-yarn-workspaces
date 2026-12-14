"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WORKFLOW_GLOB = exports.nodeConversionIO = void 0;
exports.collectConversionInputs = collectConversionInputs;
const node_fs_1 = require("node:fs");
const fast_glob_1 = require("fast-glob");
const upath2_1 = require("upath2");
const npm_package_json_loader_1 = require("npm-package-json-loader");
const write_package_json_1 = require("@yarn-tool/write-package-json");
const listable_1 = require("ws-pkg-list/lib/listable");
const types_1 = require("./types");
/**
 * 以 node:fs 與 writePackageJSONSync 實作的預設存取介面
 */
exports.nodeConversionIO = {
    exists: (file) => (0, node_fs_1.existsSync)(file),
    readFile: (file) => (0, node_fs_1.readFileSync)(file, 'utf8'),
    writeFile: (file, content) => {
        (0, node_fs_1.writeFileSync)(file, content, 'utf8');
    },
    writeJson: (file, data) => {
        (0, write_package_json_1.writePackageJSONSync)(file, data);
    },
};
/**
 * CI 工作流程的搜尋模式
 */
exports.WORKFLOW_GLOB = '.github/workflows/**/*.{yml,yaml}';
/**
 * 收集 workspace 內的轉換目標：根目錄設定、workspace 成員與 CI 工作流程。
 * JSON 設定檔以 PackageJsonLoader 讀成資料，工作流程保留原始字串
 *
 * @param root - workspace 根目錄
 * @param io - 檔案系統存取
 * @param hasWorkspace - 根目錄是否為 workspace
 * @returns 待轉換的檔案內容
 */
function collectConversionInputs(root, io, hasWorkspace) {
    const inputs = [];
    const seen = new Set();
    /**
     * 以標準化後的路徑去重，避免根目錄 package.json 被 workspace 清單重複列入
     */
    const isDuplicate = (file) => {
        const key = file.replace(/\\/g, '/');
        if (seen.has(key) || !io.exists(file)) {
            return true;
        }
        seen.add(key);
        return false;
    };
    const collectJson = (file, kind) => {
        if (isDuplicate(file)) {
            return;
        }
        /**
         * 解析失敗以 parseError 帶給分析器回報，不讓單一檔案中斷整批收集
         */
        try {
            inputs.push({ kind, file, data: new npm_package_json_loader_1.PackageJsonLoader(file).data });
        }
        catch (error) {
            inputs.push({ kind, file, data: undefined, parseError: error.message });
        }
    };
    const collectText = (file, kind) => {
        if (isDuplicate(file)) {
            return;
        }
        inputs.push({ kind, file, content: io.readFile(file) });
    };
    collectJson((0, upath2_1.join)(root, types_1.EnumConversionKind.PACKAGE_JSON), types_1.EnumConversionKind.PACKAGE_JSON);
    collectJson((0, upath2_1.join)(root, types_1.EnumConversionKind.LERNA_JSON), types_1.EnumConversionKind.LERNA_JSON);
    if (hasWorkspace) {
        for (const row of (0, listable_1.wsPkgListable)(root)) {
            collectJson(row.manifestLocation, types_1.EnumConversionKind.PACKAGE_JSON);
        }
    }
    for (const entry of (0, fast_glob_1.globSync)(exports.WORKFLOW_GLOB, { cwd: root, onlyFiles: true })) {
        collectText((0, upath2_1.join)(root, entry), types_1.EnumConversionKind.WORKFLOW);
    }
    return inputs;
}
//# sourceMappingURL=io.js.map