"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports._handler = _handler;
exports._runFixPackagesCore = _runFixPackagesCore;
exports._runEachPackagesAsync = _runEachPackagesAsync;
exports._initPkgListableByRootData = _initPkgListableByRootData;
const tslib_1 = require("tslib");
/**
 * package.json 自動修復處理模組：處理 workspace 中每個套件的迭代與修復
 */
const ws_pkg_list_1 = require("ws-pkg-list");
const find_root_1 = require("@yarn-tool/find-root");
const npm_package_json_loader_1 = require("npm-package-json-loader");
const pkg_entry_util_1 = require("@yarn-tool/pkg-entry-util");
const lazy_aggregate_error_1 = require("lazy-aggregate-error");
// @ts-ignore
const bluebird_1 = tslib_1.__importDefault(require("bluebird"));
const cli_progress_1 = require("../util/cli-progress");
const logger_1 = require("debug-color2/logger");
const debug_color2_1 = require("debug-color2");
const pkg_hosted_info_1 = require("@yarn-tool/pkg-hosted-info");
const sort_package_json3_1 = require("sort-package-json3");
const fix_ws_versions_1 = require("@yarn-tool/fix-ws-versions");
const types_1 = require("@ts-type/package-dts/lib/package-json/types");
const normalize_deps_value_1 = require("@yarn-tool/normalize-deps-value");
const copyStaticFilesByRootData_1 = require("@yarn-tool/static-file/lib/copyStaticFilesByRootData");
const static_file_1 = require("@yarn-tool/static-file");
const mergeIgnoreFiles_1 = require("@yarn-tool/static-file/lib/mergeIgnoreFiles");
const scripts_auto_1 = require("@yarn-tool/pkg-entry-util/lib/field/scripts-auto");
const is_tsdx_1 = require("@yarn-tool/setup-module-env/lib/preset/tsdx/is-tsdx");
const fix_1 = require("@yarn-tool/setup-module-env/lib/preset/tsdx/fix");
const reset_1 = require("../file/reset");
const staticFiles_1 = require("../file/staticFiles");
const upath2_1 = require("upath2");
const fs_extra_1 = require("fs-extra");
const writeReadme_1 = require("@yarn-tool/pkg-readme-tpl/lib/writeReadme");
/**
 * 處理套件列表項目的 handler 函數
 *
 * @param {string} cwd - 當前工作目錄
 * @param {Parameters<IOptionsPkgListable["handler"]>} argv - handler 參數
 * @returns {object} 處理後的項目物件
 */
function _handler(cwd, ...argv) {
    return {
        ...(0, ws_pkg_list_1.normalizeListableRowExtra)(argv[0], cwd),
        pkg: argv[1],
    };
}
/**
 * 執行單一套件修復的核心函數
 *
 * 此函數負責對單一套件執行完整的修復流程，包括：
 * 1. 重置靜態檔案（如啟用）
 * 2. 複製靜態檔案到套件目錄（依 addStaticFiles / noStaticFiles / resetStaticFiles 判定）
 * 3. 驗證套件匯出
 * 4. 填充託管 git 資訊
 * 5. 修復 tsdx 套件（如適用）
 * 6. 修復依賴版本
 * 7. 標準化依賴值
 * 8. 設定預設腳本
 * 9. 排序並寫入 package.json
 *
 * @param {IEntry} row - 套件項目資料
 * @param {IOptionsRunEachPackages} options - 修復操作的選項
 * @param {ICacheInput<IEntry>} cache - 依賴版本修復的快取
 * @param {AggregateErrorExtra} err - 錯誤聚合器
 */
function _runFixPackagesCore(row, options, cache, err) {
    const { rootData, overwriteHostedGitInfo, hostedGitInfo, branch, resetStaticFiles, } = options;
    /**
     * 是否自動偵測並加入靜態檔案
     *
     * 統一由底層公用邏輯判定 noStaticFiles / addStaticFiles / resetStaticFiles
     */
    const _addStaticFiles = (0, staticFiles_1._isAddStaticFilesOrReset)(options);
    /** 為套件建立假的根資料 */
    const _rootDataFake = (0, find_root_1.newFakeRootData)(rootData, {
        pkg: row.location,
    });
    const { isRoot } = _rootDataFake;
    /** 載入 package.json */
    const pkg = new npm_package_json_loader_1.PackageJsonLoader(row.manifestLocation);
    /**
     * 在 reset 之前讀取現有 ignore 檔案並建立快照
     *
     * resetStaticFiles 會刪除 .gitignore / .npmignore 等檔案，
     * 因此必須先取樣，稍後複製完成時才能把既有規則合併回去。
     */
    const ignoreFilesSnapshot = options.noMergeIgnoreFiles
        ? undefined
        : (0, mergeIgnoreFiles_1._readIgnoreFilesSnapshot)(row.location);
    /** 若選項啟用則重置靜態檔案 */
    if (resetStaticFiles) {
        (0, reset_1._resetStaticFiles)(_rootDataFake.pkg, {
            rootData: _rootDataFake,
        });
    }
    /** 檢查 README.md 是否存在或檔案過小，若符合條件則標記需要生成 */
    const mdFile = (0, upath2_1.join)(row.location, 'README.md');
    let shouldWriteReadme = false;
    if (!(0, fs_extra_1.existsSync)(mdFile)) {
        /** README.md 不存在，需要生成 */
        shouldWriteReadme = true;
    }
    else {
        /** 檢查檔案大小，若小於 1KB 則重新生成 */
        const stats = (0, fs_extra_1.statSync)(mdFile);
        if (stats.size < 1024) {
            shouldWriteReadme = true;
        }
    }
    /**
     * 複製靜態檔案到套件目錄
     *
     * 僅在判定結果為 true 時才自動偵測並加入
     */
    if (_addStaticFiles) {
        /**
         * 覆寫 cwd 為套件目錄，file_map 依 _rootDataFake 的旗標以套件模式判定
         * （newFakeRootData 已依 pkg 重算 isPkg）
         */
        (0, static_file_1.copyStaticFiles)((0, copyStaticFilesByRootData_1.getCopyStaticFilesOptionsByRootData)(_rootDataFake, {
            cwd: row.location,
            ignoreFilesSnapshot,
            mergeIgnoreFilesDirection: options.mergeIgnoreFilesDirection,
        }));
    }
    /** 若 README.md 不存在或小於 1KB 則自動生成 */
    if (shouldWriteReadme) {
        (0, writeReadme_1.writeReadme)({
            file: mdFile,
            variable: pkg.data,
        });
    }
    /** 驗證套件匯出 */
    try {
        (0, pkg_entry_util_1.pkgExportsVerify)(pkg.data, {
            cwd: row.location,
        });
    }
    catch (e) {
        // @ts-ignore
        err.push(e);
    }
    /** 填充託管 git 資訊（homepage, repository, bugs） */
    (0, pkg_hosted_info_1.fillPkgHostedInfo)(pkg.data, {
        targetDir: row.location,
        overwriteHostedGitInfo,
        hostedGitInfo,
        branch,
    });
    (0, scripts_auto_1.removeNoTestSpecifiedScript)(pkg.data.scripts);
    /** 若適用則修復 tsdx 套件 */
    if ((0, is_tsdx_1.isTsdxPackage)(pkg.data)) {
        (0, fix_1.fixTsdxPackage)(pkg.data, {
            rootData: _rootDataFake,
        });
    }
    /** 修復依賴版本 */
    (0, fix_ws_versions_1.fixPkgDepsVersionsCore)(pkg.data, cache);
    /** 標準化依賴值 */
    types_1.packageJsonDependenciesFields
        .forEach(field => {
        var _a;
        Object.keys((_a = pkg.data[field]) !== null && _a !== void 0 ? _a : {})
            .forEach(name => {
            const _value = (0, normalize_deps_value_1.normalizeDepsValue)(pkg.data[field][name]);
            pkg.data[field][name] = _value;
        });
    });
    /**
     * 依 rootData 角色補齊預設腳本並修復非根套件的 preversion
     */
    pkg.data.scripts = (0, scripts_auto_1.fixPkgScriptsAuto)(pkg.data.scripts, _rootDataFake, options);
    /**
     * 非根套件：移除只在專案根目錄有意義的 packageManager 欄位
     */
    if (!isRoot && pkg.data['packageManager']) {
        delete pkg.data['packageManager'];
    }
    /** 排序並寫入 package.json */
    pkg.data = (0, sort_package_json3_1.sortPackageJson)(pkg.data);
    pkg.autofix();
    pkg.write();
}
/**
 * 非同步執行每個套件的修復操作
 *
 * 對每個套件執行以下操作：
 * 1. 驗證套件匯出
 * 2. 填充託管 git 資訊
 * 3. 修復 tsdx 套件（如適用）
 * 4. 修復依賴版本
 * 5. 標準化依賴值
 * 6. 設定預設腳本
 * 7. 排序並寫入 package.json
 *
 * @param {IEntry[]} list - 套件項目列表
 * @param {IOptionsRunEachPackages} options - 修復操作的選項
 * @returns {Bluebird<void>} Promise 物件
 */
function _runEachPackagesAsync(list, options) {
    let logger;
    /** 依賴版本修復的快取 */
    let cache = {};
    return bluebird_1.default.resolve(list)
        .tap((listable) => {
        /** 建立進度估計器 */
        logger = (0, cli_progress_1.createProgressEstimator)(options.rootData.root);
        logger_1.consoleLogger.info(`auto check/fix packages`);
        cache.listable = listable;
    })
        .mapSeries(async (row) => {
        /** 錯誤收集器 */
        const err = new lazy_aggregate_error_1.AggregateErrorExtra();
        const promiseLogger = logger((async () => {
            _runFixPackagesCore(row, options, cache, err);
        })().catch(e => {
            e.row = row;
            // @ts-ignore
            err.push(e);
        }), row.name);
        return promiseLogger
            .catch(e => {
            e.row = row;
            // @ts-ignore
            err.push(e);
        })
            .then(() => {
            /** 若有錯誤則記錄 */
            // @ts-ignore
            if (err.length) {
                debug_color2_1.console.error(err);
            }
        });
    });
}
/**
 * 從根資料初始化套件列表
 *
 * 根據 workspace 或單一套件模式返回要處理的套件列表
 *
 * @param {Pick<IFindRootReturnType, 'root' | 'hasWorkspace'>} rootData - 根資料物件
 * @returns {IEntry[]} 套件項目列表
 */
function _initPkgListableByRootData(rootData) {
    let cwd = rootData.root;
    /** Workspace 模式：取得 workspace 中的所有套件 */
    if (rootData.hasWorkspace) {
        return (0, ws_pkg_list_1.wsPkgListable)(cwd, {
            handler(...argv) {
                return _handler(cwd, ...argv);
            },
        });
    }
    /** 單一套件模式：僅返回根套件 */
    return (0, ws_pkg_list_1.wsPkgListableFromPaths)([
        cwd,
    ], cwd, {
        handler(...argv) {
            return _handler(cwd, ...argv);
        },
    });
}
//# sourceMappingURL=index.js.map