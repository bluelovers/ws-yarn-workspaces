"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectTestFileAt = detectTestFileAt;
exports.detectSourceFileAt = detectSourceFileAt;
exports.detectLangFileAt = detectLangFileAt;
exports.detectWsPkgTestFile = detectWsPkgTestFile;
const tslib_1 = require("tslib");
const find_root_1 = require("@yarn-tool/find-root");
const path_in_dir_1 = require("path-in-dir");
const path_is_same_1 = require("path-is-same");
const upath2_1 = tslib_1.__importDefault(require("upath2"));
const listable_1 = require("ws-pkg-list/lib/listable");
const const_1 = require("./const");
const collect_file_samples_1 = require("./collect-file-samples");
const glob_pattern_1 = require("./glob-pattern");
const parse_file_name_1 = require("./parse-file-name");
const read_manifest_1 = require("./read-manifest");
const resolve_file_1 = require("./resolve-file");
/**
 * 偵測 API：常數與 Enum 於 const、型別於 types、glob 式於 glob-pattern、
 * 檔名拆解於 parse-file-name、判定與裁決於 resolve-file、取樣串流於 collect-file-samples，
 * 此處只保留 detect*。
 */
/**
 * 於指定套件根目錄 (Package Root) 取樣並判定測試檔命名慣例與是否存在。
 */
async function detectTestFileAt(root, options) {
    const { limit, deep } = options;
    const samples = await (0, collect_file_samples_1.collectFileSamples)({
        root,
        patterns: (0, glob_pattern_1.buildTestFileGlobPatterns)(),
        ignore: const_1.WS_PKG_FILE_IGNORE_NODE_MODULES,
        limit,
        parse: parse_file_name_1.parseTestFileName,
        deep,
    });
    const originals = (0, collect_file_samples_1.pickOriginalSamples)(root, samples);
    return {
        exists: originals.length > 0,
        patterns: (0, resolve_file_1.resolveTestFilePatterns)(originals.map(({ value }) => value)),
        ext: (0, resolve_file_1.resolveFileExt)(originals.map(({ value }) => value.ext)),
        files: originals.map(({ entry }) => entry.path),
    };
}
/**
 * 於指定套件根目錄 (Package Root) 取樣原始碼副檔名與檔案清單，判定邏輯與測試檔相同。
 */
async function detectSourceFileAt(root, options) {
    const { limit, deep } = options;
    const samples = await (0, collect_file_samples_1.collectFileSamples)({
        root,
        patterns: (0, glob_pattern_1.buildSourceFileGlobPatterns)(),
        ignore: [...const_1.WS_PKG_FILE_IGNORE_NODE_MODULES, ...const_1.WS_PKG_SOURCE_FILE_IGNORE],
        limit,
        parse: parse_file_name_1.parseSourceFileName,
        deep,
    });
    const originals = (0, collect_file_samples_1.pickOriginalSamples)(root, samples);
    return {
        exists: originals.length > 0,
        ext: (0, resolve_file_1.resolveFileExt)(originals.map(({ value }) => value.ext)),
        files: originals.map(({ entry }) => entry.path),
    };
}
/**
 * 判斷 target 與 dir 相同或位於其內；
 * pathInsideDirectory 只認嚴格位於內部（不含相同目錄），
 * 故需以 pathIsSame 補上兩者相同的情況（如未啟動選項時 root 即為 rootData.pkg）。
 */
function isLocatedIn(target, dir) {
    return !!dir && ((0, path_is_same_1.pathIsSame)(target, dir) || (0, path_in_dir_1.pathInsideDirectory)(target, dir));
}
/**
 * 推導 root 所屬的 manifest 路徑：root 與最近的套件目錄相同或位於其內時取自該套件，
 * 否則與專案根目錄相同或位於其內時取自專案根目錄；
 * 兩者皆不符合、或向上找不到根目錄資料時回傳 null。
 */
function resolveManifestLocation(root, rootData) {
    const base = isLocatedIn(root, rootData === null || rootData === void 0 ? void 0 : rootData.pkg)
        ? rootData === null || rootData === void 0 ? void 0 : rootData.pkg
        : isLocatedIn(root, rootData === null || rootData === void 0 ? void 0 : rootData.root)
            ? rootData === null || rootData === void 0 ? void 0 : rootData.root
            : null;
    return base ? `${base}/package.json` : null;
}
/**
 * 於 root 做單一目錄取樣，並依 root 的所屬位置補上 name 與 manifestLocation；
 * 兩者皆無法判定時維持 null，與未判定到子套件的語意一致。
 */
async function detectSingleDirAt(root, rootData, options) {
    const manifestLocation = resolveManifestLocation(root, rootData);
    return {
        root,
        name: (0, read_manifest_1.readManifestName)(manifestLocation),
        manifestLocation,
        test: await detectTestFileAt(root, options),
        source: await detectSourceFileAt(root, options),
        languages: await detectLangFileAt(root, options),
    };
}
/**
 * 於指定套件根目錄 (Package Root) 取樣一般語言／腳本檔案與語言專案設定檔 (Project Config)，
 * 依 EnumLangFileExt 宣告序分組回傳各語言取樣到的檔案；無則回傳空陣列。
 */
async function detectLangFileAt(root, options) {
    var _a;
    const { limit, deep } = options;
    const samples = await (0, collect_file_samples_1.collectFileSamplesByPattern)({
        root,
        pattern: (0, glob_pattern_1.buildLangFileGlobPatterns)(),
        ignore: [...const_1.WS_PKG_FILE_IGNORE_NODE_MODULES, ...const_1.WS_PKG_SOURCE_FILE_IGNORE],
        limit,
        parse: parse_file_name_1.parseLangFileName,
        deep,
    });
    const byExt = new Map();
    for (const { entry, value } of samples) {
        const files = (_a = byExt.get(value.ext)) !== null && _a !== void 0 ? _a : [];
        files.push(entry.path);
        byExt.set(value.ext, files);
    }
    /**
     * 依 EnumLangFileExt 宣告序輸出；取樣到但不屬該集合的副檔名略過
     */
    const results = [];
    for (const ext of Object.values(const_1.EnumLangFileExt)) {
        const files = byExt.get(ext);
        if (files) {
            results.push({ ext, files });
        }
    }
    return results;
}
/**
 * 偵測指定路徑所屬套件群組的測試檔（pattern 慣例、是否存在、檔案清單）
 * 與原始碼（副檔名、是否存在、檔案清單），連同輸入路徑與根目錄解析結果一併回傳。
 *
 * --cwd-first 直接以 cwd 為取樣邊界；
 * --workspaces 啟動且處於 workspace 時，由套件清單列出子套件並逐 pkg 獨立取樣；
 * 未啟動時只以最近的 package root 為邊界做單一目錄取樣。
 */
async function detectWsPkgTestFile(cwd, options, limit = const_1.WS_PKG_FILE_SEARCH_LIMIT) {
    var _a, _b, _c, _d;
    /**
     * 統一路徑風格：輸入可能為反斜線，先以 upath2 正規化再解析與回傳，
     * 使回傳的 cwd、root 與 rootData 的路徑格式一致
     */
    const normalizedCwd = upath2_1.default.normalize(cwd);
    /**
     * 解析套件根目徑與 workspace 狀態，使輸入為子目錄時仍在正確邊界取樣；
     * 向上找不到可辨識的 package root 時 rootData 為 null，各分支退回 cwd 本身。
     */
    const rootData = (0, find_root_1.findRootLazy)({ cwd: normalizedCwd });
    /**
     * 取樣邊界依選項分流：--cwd-first 直接以 cwd 為邊界；
     * 否則 --workspaces 以 workspace 根目錄為邊界交由套件清單展開，
     * 未啟動時以最近的 package root 只回報該 pkg
     */
    const root = (options === null || options === void 0 ? void 0 : options.cwdFirst)
        ? normalizedCwd
        : (options === null || options === void 0 ? void 0 : options.workspaces)
            ? (_a = rootData === null || rootData === void 0 ? void 0 : rootData.root) !== null && _a !== void 0 ? _a : normalizedCwd
            : (_b = rootData === null || rootData === void 0 ? void 0 : rootData.pkg) !== null && _b !== void 0 ? _b : normalizedCwd;
    const ws = rootData === null || rootData === void 0 ? void 0 : rootData.ws;
    /**
     * 套件清單視窗：--start-from 跳過前幾筆、--max-results 限制筆數（預設 10），
     * 使大量 pkg 不必一次取樣與顯示
     */
    const startFrom = (_c = options === null || options === void 0 ? void 0 : options.startFrom) !== null && _c !== void 0 ? _c : 0;
    const maxResults = (_d = options === null || options === void 0 ? void 0 : options.maxResults) !== null && _d !== void 0 ? _d : 10;
    /**
     * 判斷清單序號是否落在視窗內
     */
    const inWindow = (index) => index >= startFrom && index - startFrom < maxResults;
    /**
     * 僅 --workspaces 啟動且處於 workspace 時才列出子套件；
     * --cwd-first 要求直接取樣 cwd，不向套件清單展開，
     * 其餘情形視為無子套件，走 root 的單一路徑取樣
     */
    const rows = (options === null || options === void 0 ? void 0 : options.workspaces) && !(options === null || options === void 0 ? void 0 : options.cwdFirst) && ws
        ? (0, listable_1.wsPkgListable)(root)
        : [];
    /**
     * 視窗展開前的清單總筆數：workspace 分組為套件清單筆數，
     * 單一目錄取樣（rows 為空）時該分支恆產生 1 筆
     */
    const total = rows.length || 1;
    /**
     * 取樣旋鈕：樣本上限與 glob 深度，供各段取樣共用
     */
    const sampleOptions = {
        limit,
        deep: options === null || options === void 0 ? void 0 : options.deep,
    };
    let results = [];
    if (!rows.length) {
        /**
         * 單一目錄取樣視為清單的第 0 筆，視窗同樣適用
         */
        if (inWindow(0)) {
            results = [await detectSingleDirAt(root, rootData, sampleOptions)];
        }
    }
    else {
        /**
         * 只取落在視窗內的列再取樣，區間外的 pkg 不耗費取樣成本；
         * 各子套件獨立取樣，避免跨 pkg 的測試檔混合判定，
         * 路徑與 name 一律取自套件清單欄位。
         */
        for (const row of rows.filter((_, index) => inWindow(index))) {
            results.push({
                root: upath2_1.default.normalize(row.location),
                name: row.name,
                manifestLocation: row.manifestLocation,
                test: await detectTestFileAt(row.location, sampleOptions),
                source: await detectSourceFileAt(row.location, sampleOptions),
                languages: await detectLangFileAt(row.location, sampleOptions),
            });
        }
    }
    return {
        cwd: normalizedCwd,
        root,
        rootData,
        workspaces: !!(options === null || options === void 0 ? void 0 : options.workspaces),
        startFrom,
        total,
        count: results.length,
        truncated: results.length < total,
        results,
    };
}
//# sourceMappingURL=detect-test-file.js.map