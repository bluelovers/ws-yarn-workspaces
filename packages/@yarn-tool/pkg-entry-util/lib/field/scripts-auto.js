"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeNoTestSpecifiedScript = removeNoTestSpecifiedScript;
exports.fixPkgScriptsAuto = fixPkgScriptsAuto;
exports.fixWsRootScriptsAuto = fixWsRootScriptsAuto;
exports.createWorkspaceRootScripts = createWorkspaceRootScripts;
exports.createSharedScriptsAuto = createSharedScriptsAuto;
exports.fillNewPackageScriptsAuto = fillNewPackageScriptsAuto;
const scripts_1 = require("./scripts");
const dummy_1 = require("../util/scripts/dummy");
const pkg_scripts_1 = require("../preset/scripts/pkg-scripts");
const root_scripts_1 = require("../preset/scripts/root-scripts");
const ws_root_scripts_1 = require("../preset/scripts/ws-root-scripts");
const dummy_2 = require("../preset/scripts/dummy");
/**
 * 統一處理 noFillScripts 與 scripts 初始化：
 * noFillScripts 時略過補齊、僅確保 scripts 物件存在，
 * 否則建立已初始化的 scripts 後交由 fill 補齊缺失腳本
 */
function _fixScriptsAuto(scripts, options, fill) {
    if (options === null || options === void 0 ? void 0 : options.noFillScripts) {
        return scripts !== null && scripts !== void 0 ? scripts : {};
    }
    const _scripts = scripts !== null && scripts !== void 0 ? scripts : {};
    fill(_scripts);
    return _scripts;
}
/**
 * 以 source 補齊尚不存在的腳本鍵（??=），不覆寫既有值
 */
function _fillMissingScripts(scripts, source) {
    Object
        .entries(source)
        .forEach(([key, value]) => {
        var _a;
        (_a = scripts[key]) !== null && _a !== void 0 ? _a : (scripts[key] = value);
    });
    return scripts;
}
/**
 * 取得 workspace 根目錄的預設腳本並補上 dummy 佔位生命週期腳本，
 * prefix 作為 echo 前綴，用於區分腳本的來源
 */
function _workspaceRootScripts(prefix) {
    return (0, dummy_2.fillDummyScripts)((0, ws_root_scripts_1.defaultWorkspaceRootScripts)(), prefix);
}
/**
 * 移除「未指定測試」的佔位 test 腳本
 *
 * 佔位訊息代表測試尚未設定，留著會掩蓋後續補上的真實測試腳本
 *
 * @param scripts - package.json 的 scripts 欄位
 * @returns 原地修改後的 scripts
 */
function removeNoTestSpecifiedScript(scripts) {
    if (scripts && (0, scripts_1.scriptsEntryIsNoTestSpecified)(scripts.test)) {
        delete scripts.test;
    }
    return scripts;
}
/**
 * 依 rootData 補齊一般套件的預設腳本並修復 preversion
 *
 * @param scripts - package.json 的 scripts 欄位
 * @param rootData - 根目錄資訊，用於判定是否為根套件
 * @param options - 補齊選項
 * @returns 補齊後的 scripts
 */
function fixPkgScriptsAuto(scripts, rootData, options) {
    return _fixScriptsAuto(scripts, options, (_scripts) => {
        var _a;
        /**
         * 預設腳本僅補上尚不存在的鍵，
         * 讓使用者自訂的同名腳本不被預設值覆蓋
         */
        _fillMissingScripts(_scripts, (0, pkg_scripts_1.defaultPkgScripts)());
        /**
         * 非根套件：preversion 缺失或僅是 dummy echo 時，
         * 補上會實際執行測試的 preversion，避免發布前未經驗證
         */
        if (!rootData.isRoot && !((_a = _scripts['_preversion']) === null || _a === void 0 ? void 0 : _a.length) && (0, dummy_1.isDummyEchoMaybeOrEmpty)(_scripts.preversion)) {
            _scripts.preversion = "pnpm run test" /* EnumScriptsEntry.preversion */;
        }
    });
}
/**
 * 補齊 workspace 根目錄的預設腳本
 *
 * 只填補尚不存在的腳本，不覆寫使用者自訂的同名腳本
 *
 * @param scripts - package.json 的 scripts 欄位
 * @param options - 補齊選項
 * @returns 補齊後的 scripts
 */
function fixWsRootScriptsAuto(scripts, options) {
    return _fixScriptsAuto(scripts, options, (_scripts) => {
        _fillMissingScripts(_scripts, createWorkspaceRootScripts());
        if ((0, dummy_1.isDummyEchoMaybe)(scripts === null || scripts === void 0 ? void 0 : scripts.version)) {
            _scripts.version = "node --run prepublishOnly:lerna" /* EnumScriptsEntry.VERSION_LERNA */;
        }
    });
}
/**
 * 建立新 workspace 根目錄專用的預設 scripts
 *
 * 以 workspace 根目錄預設腳本為底，再補上 dummy 佔位的生命週期腳本，
 * 已存在的腳本不會被覆蓋
 *
 * @returns 可直接寫入 package.json 的 scripts
 */
function createWorkspaceRootScripts() {
    return _workspaceRootScripts('workspaces');
}
/**
 * 建立專案初始化流程共用的 scripts 模板
 *
 * 依 rootData 的角色補上對應腳本：
 *
 * - 單一專案根目錄：合併根目錄專用的發布與版本腳本
 * - workspaces 根目錄：腳本交由 workspaces 設定管理，不額外追加
 * - 一般套件：維持共用模板
 *
 * @param rootData - 根目錄資訊
 * @returns 共用 scripts 模板
 */
function createSharedScriptsAuto(rootData) {
    var _a, _b;
    /** 預設測試腳本：尚無測試時以佔位訊息提示 */
    let sharedScript = {
        // "test": EnumScriptsEntry.NO_TEST_SPECIFIED,
        "test": "node --run test:node --" /* EnumScriptsEntry.DEFAULT_TEST */,
    };
    /** 補上 dummy 佔位的生命週期腳本 */
    (0, dummy_2.fillDummyScripts)(sharedScript);
    /**
     * 單一專案根目錄：prepublishOnly 接續 preversion，
     * 讓發布前先跑一次版本遞增流程
     */
    if (rootData.isRoot && !rootData.isWorkspace) {
        if ((0, dummy_1.isDummyEchoMaybe)(sharedScript.prepublishOnly)) {
            delete sharedScript.prepublishOnly;
        }
        (_a = sharedScript.prepublishOnly) !== null && _a !== void 0 ? _a : (sharedScript.prepublishOnly = "node --run preversion && node --run prepublishOnly:check-bin" /* EnumScriptsEntry.RUN_PREVERSION */);
    }
    if (rootData.hasWorkspace) {
        if (rootData.isPkg) {
            if ((0, dummy_1.isDummyEchoMaybe)(sharedScript.version)) {
                delete sharedScript.version;
            }
            (_b = sharedScript.version) !== null && _b !== void 0 ? _b : (sharedScript.version = "node --run prepublishOnly:lerna" /* EnumScriptsEntry.VERSION_LERNA */);
        }
    }
    else if (rootData.isRoot) {
        sharedScript = {
            ...sharedScript,
            ...(0, root_scripts_1.defaultRootScripts)(),
        };
    }
    /**
     * preversion 先保留 echo 提示，再接上會實際執行測試的指令
     */
    sharedScript.preversion = [
        "echo preversion",
        "pnpm run test" /* EnumScriptsEntry.preversion */,
    ].join(' && ');
    return sharedScript;
}
/**
 * 為新建立的套件補上完整預設腳本
 *
 * 以新套件專用的完整預設腳本為底，套用共用模板，僅補上尚不存在的腳本
 *
 * @param scripts - package.json 的 scripts 欄位
 * @param sharedScript - 共用 scripts 模板
 * @returns 補齊後的 scripts
 */
function fillNewPackageScriptsAuto(scripts, sharedScript) {
    return _fillMissingScripts(scripts !== null && scripts !== void 0 ? scripts : {}, {
        ...(0, pkg_scripts_1.defaultPkgNotOldExists)(),
        ...sharedScript,
    });
}
//# sourceMappingURL=scripts-auto.js.map