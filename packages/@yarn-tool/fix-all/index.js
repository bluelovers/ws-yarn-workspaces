"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.npmAutoFixAll = npmAutoFixAll;
const tslib_1 = require("tslib");
/**
 * 自動檢查和修復 workspaces/package 的工具，
 * 支援 git 資訊更新、靜態檔案複製與版本修正
 */
const find_root_1 = require("@yarn-tool/find-root");
const pkg_git_info_1 = require("@yarn-tool/pkg-git-info");
const index_1 = require("./lib/root/index");
const index_2 = require("./lib/pkg/index");
const logger_1 = require("debug-color2/logger");
const bluebird_1 = tslib_1.__importDefault(require("bluebird"));
const static_file_1 = require("@yarn-tool/static-file");
const mergeIgnoreFiles_1 = require("@yarn-tool/static-file/lib/mergeIgnoreFiles");
const copyStaticFilesByRootData_1 = require("@yarn-tool/static-file/lib/copyStaticFilesByRootData");
const lerna_1 = require("./lib/ws/lerna");
const reset_1 = require("./lib/file/reset");
const staticFiles_1 = require("./lib/file/staticFiles");
/**
 * 自動修復 workspaces/package 的主要函數
 *
 * 執行以下操作：
 * 1. 尋找工作區根目錄
 * 2. 複製靜態檔案（.gitignore, .npmignore 等，依 addStaticFiles / noStaticFiles / resetStaticFiles 判定）
 * 3. 更新 git 相關資訊（homepage, repository, bugs）
 * 4. 修復 lerna.json 配置
 * 5. 遍歷所有套件進行修復
 *
 * @param {string} cwd - 當前工作目錄
 * @param {INpmAutoFixAll} options - 選項
 * @returns {Bluebird<void>} Promise 物件
 *
 * @example
 * // 在當前目錄執行
 * await npmAutoFixAll(process.cwd());
 *
 * @example
 * // 帶選項執行
 * await npmAutoFixAll(process.cwd(), {
 *   overwriteHostedGitInfo: true,
 *   branch: 'main',
 *   addStaticFiles: true,
 *   noStaticFiles: false,
 *   resetStaticFiles: true,
 * });
 */
function npmAutoFixAll(cwd, options) {
    return bluebird_1.default.resolve().then(async () => {
        /** 設定預設工作目錄 */
        cwd !== null && cwd !== void 0 ? cwd : (cwd = process.cwd());
        logger_1.consoleLogger.info(`cwd: ${cwd}`);
        /** 尋找工作區根目錄 */
        let rootData = (0, find_root_1.findRootLazy)({
            cwd,
        });
        /**
         * 驗證是否為有效的工作區或套件
         *
         * 必須存在 root 屬性才視為有效專案
         */
        if (!(rootData === null || rootData === void 0 ? void 0 : rootData.root)) {
            throw new Error(`Invalid workspaces / package: ${cwd}`);
        }
        /**
         * 若在 workspace 根目錄但不在子套件中，重新尋找根目錄
         *
         * 這確保我們總是從正確的位置開始處理
         */
        if (rootData.hasWorkspace && !rootData.isWorkspace) {
            rootData = (0, find_root_1.findRoot)({
                cwd: rootData.root,
            });
        }
        console.log(`root:`, rootData.root);
        console.log(`hasWorkspace:`, rootData.hasWorkspace);
        /** 解構選項 */
        let { branch, overwriteHostedGitInfo, resetStaticFiles, addStaticFiles, noStaticFiles, noMergeIgnoreFiles, mergeIgnoreFilesDirection, noFillScripts, } = options !== null && options !== void 0 ? options : {};
        cwd = rootData.cwd;
        /**
         * 在 reset 之前讀取現有 ignore 檔案並建立快照
         *
         * resetStaticFiles 會刪除 .gitignore / .npmignore 等檔案，
         * 因此必須先取樣，稍後複製完成時才能把既有規則合併回去。
         *
         * 取樣目錄與後續複製的目標一致（workspace 取 ws，單一套件取 root）。
         */
        const ignoreFilesSnapshot = noMergeIgnoreFiles
            ? undefined
            : (0, mergeIgnoreFiles_1._readIgnoreFilesSnapshot)(rootData.hasWorkspace ? rootData.ws : rootData.root);
        /** 重置靜態檔案（若選項啟用） */
        if (resetStaticFiles) {
            (0, reset_1._resetStaticFiles)(rootData.root, {
                rootData,
            });
        }
        /**
         * 是否要自動偵測並加入靜態檔案
         *
         * 統一由底層公用邏輯判定 noStaticFiles / addStaticFiles / resetStaticFiles
         */
        const _addStaticFiles = (0, staticFiles_1._isAddStaticFilesOrReset)(options);
        /**
         * 複製靜態檔案到 workspace 或根目錄
         *
         * 僅在判定結果為 true 時才自動偵測並加入
         *
         * 根據專案類型（workspace 或單一套件）複製對應的模板檔案
         */
        if (_addStaticFiles) {
            /**
             * 依 rootData 決定目標與清單：workspace 取 ws 與 workspace 清單，單一套件取 root 與套件清單
             */
            (0, static_file_1.copyStaticFiles)((0, copyStaticFilesByRootData_1.getCopyStaticFilesOptionsByRootData)(rootData, {
                ignoreFilesSnapshot,
                mergeIgnoreFilesDirection,
                isRoot: true,
            }));
        }
        logger_1.consoleLogger.info(`check git info`);
        /** 取得 hosted git 資訊 */
        const hostedGitInfo = (0, pkg_git_info_1.npmHostedGitInfoLazy)(cwd);
        console.log(`homepage:`, hostedGitInfo.homepage);
        console.log(`repository:`, hostedGitInfo.repository);
        logger_1.consoleLogger.info(`auto fix root of workspaces / package`);
        console.log(`root:`, rootData.root);
        /**
         * 修復根目錄 package.json
         *
         * 根據專案類型選擇對應的修復策略
         */
        if (rootData.hasWorkspace) {
            /** Workspace 模式：修復 workspace 根目錄的 package.json */
            (0, index_1._fixWsRoot)({
                rootData,
                hostedGitInfo,
                branch,
                overwriteHostedGitInfo,
                noFillScripts,
            });
        }
        else {
            /** 單一套件模式：修復套件根目錄的 package.json */
            (0, index_1._fixRoot)({
                rootData,
                hostedGitInfo,
                branch,
                overwriteHostedGitInfo,
                targetDir: rootData.root,
            });
        }
        /**
         * 修復 lerna.json 配置
         *
         * 確保 lerna 配置與 workspace 設定一致
         */
        (0, lerna_1._fixLernaJson)({
            rootData,
        });
        /**
         * 初始化套件列表並遍歷修復
         *
         * 對每個子套件執行自動修復操作
         */
        const list = (0, index_2._initPkgListableByRootData)(rootData);
        return (0, index_2._runEachPackagesAsync)(list, {
            rootData,
            overwriteHostedGitInfo,
            branch,
            hostedGitInfo,
            resetStaticFiles,
            addStaticFiles,
            noStaticFiles,
            noMergeIgnoreFiles,
            mergeIgnoreFilesDirection,
            noFillScripts,
        });
    }).then(() => void 0);
}
exports.default = npmAutoFixAll;
//# sourceMappingURL=index.js.map