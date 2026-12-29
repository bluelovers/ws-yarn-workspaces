"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleFindIgnoreFilesOptions = handleFindIgnoreFilesOptions;
exports.findIgnoreFileDirsGenerator = findIgnoreFileDirsGenerator;
exports.findIgnoreFileDirs = findIgnoreFileDirs;
exports.findIgnoreFilesGenerator = findIgnoreFilesGenerator;
exports.findIgnoreFiles = findIgnoreFiles;
/**
 * 向上搜尋 ignore 檔案
 *
 * 「搜尋範圍」由 {@link findIgnoreFileDirsGenerator} 決定（預設停止於目前套件），
 * 「搜尋名稱」由 `fileNames` 決定，兩者各自獨立、可單獨測試。
 */
const fast_glob_1 = require("fast-glob");
const ws_find_up_paths_1 = require("@yarn-tool/ws-find-up-paths");
const types_1 = require("./types");
/**
 * 整理搜尋選項，套用「預設停止於目前套件」
 *
 * `stopAtCurrentPackage` 未指定時取 `true`（停止於目前套件）；
 * 若需開放向上搜尋至工作區，傳入 `stopAtCurrentPackage: false` 即可。
 *
 * @param cwd - 目前工作目錄或選項物件
 * @param opts - 額外的選項，優先於 cwd 物件
 */
function handleFindIgnoreFilesOptions(cwd, opts) {
    var _a;
    const input = typeof cwd === 'string'
        ? { ...opts, cwd }
        : { ...cwd, ...opts };
    return {
        ...input,
        stopAtCurrentPackage: (_a = input.stopAtCurrentPackage) !== null && _a !== void 0 ? _a : true,
    };
}
/**
 * 取得將被搜尋的父層路徑的產生器（由近至遠）
 *
 * 預設最遠只到目前套件目錄；傳入 `stopAtCurrentPackage: false` 時可延伸至工作區根目錄。
 *
 * @param cwd - 目前工作目錄或選項物件
 * @param opts - 額外的選項
 */
function findIgnoreFileDirsGenerator(cwd, opts) {
    return (0, ws_find_up_paths_1.pathParentsWorkspacesGenerator)(handleFindIgnoreFilesOptions(cwd, opts));
}
/**
 * 取得將被搜尋的父層路徑的完整陣列（由近至遠）
 *
 * 為 {@link findIgnoreFileDirsGenerator} 的完整展開。
 *
 * @param cwd - 目前工作目錄或選項物件
 * @param opts - 額外的選項
 */
function findIgnoreFileDirs(cwd, opts) {
    return [...findIgnoreFileDirsGenerator(cwd, opts)];
}
/**
 * 逐層向上搜尋 ignore 檔案的產生器（由近至遠）
 *
 * 每個父層目錄 yield 一次，回傳該層找到的 `{ dir, list }`；
 * 逐層產出讓呼叫端找到目標後即可中斷，不必先建立完整陣列。
 *
 * @param cwd - 目前工作目錄或選項物件
 * @param opts - 搜尋選項，可用 `fileNames` 自訂檔名、`stopAtCurrentPackage` 控制範圍
 */
function* findIgnoreFilesGenerator(cwd, opts) {
    var _a;
    const options = handleFindIgnoreFilesOptions(cwd, opts);
    /**
     * `fileNames` 允許傳入單一字串或陣列，統一攤平為陣列後再交給 fast-glob，
     * 避免以型別轉換掩蓋兩種輸入型別的差異
     */
    const raw = (_a = options.fileNames) !== null && _a !== void 0 ? _a : types_1.DEFAULT_IGNORE_FILE_NAMES;
    const fileNames = typeof raw === 'string' ? [raw] : [...raw];
    for (const dir of findIgnoreFileDirsGenerator(options)) {
        /**
         * `deep: 0` 只搜尋該層目錄本身，不向下自動遍歷；
         * 父層已由 findIgnoreFileDirsGenerator 逐層提供，
         * 故巢狀明確路徑（如 `.git/info/exclude`）仍可被匹配。
         * `suppressErrors` 避免個別不可讀目錄中斷整個搜尋。
         */
        const list = (0, fast_glob_1.sync)(fileNames, {
            cwd: dir,
            deep: 0,
            onlyFiles: true,
            absolute: true,
            dot: true,
            suppressErrors: true,
            objectMode: true,
        })
            .map(entry => {
            return {
                name: entry.name,
                path: entry.path,
            };
        })
            /**
             * 同一層內依 path 排序以確保結果順序穩定
             */
            .sort((a, b) => a.path === b.path ? 0 : a.path < b.path ? -1 : 1);
        yield {
            dir,
            list,
        };
    }
}
/**
 * 逐層向上搜尋 ignore 檔案的完整陣列（由近至遠）
 *
 * 為 {@link findIgnoreFilesGenerator} 的完整展開。
 *
 * @param cwd - 目前工作目錄或選項物件
 * @param opts - 搜尋選項，可用 `fileNames` 自訂檔名、`stopAtCurrentPackage` 控制範圍
 */
function findIgnoreFiles(cwd, opts) {
    return [...findIgnoreFilesGenerator(cwd, opts)];
}
//# sourceMappingURL=find.js.map