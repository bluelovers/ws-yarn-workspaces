"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnumScriptsEntry = void 0;
exports.scriptsEntryIsNoTestSpecified = scriptsEntryIsNoTestSpecified;
/**
 * 常用腳本命令字串列舉
 *
 * 集中管理預設腳本的命令內容，讓各預設腳本模組引用同一份字串，
 * 避免命令在多處重複定義後逐漸不一致
 */
var EnumScriptsEntry;
(function (EnumScriptsEntry) {
    /** 以 Jest 執行測試，且在沒有測試檔時仍視為成功 */
    EnumScriptsEntry["JEST_TEST"] = "jest --passWithNoTests";
    /** 以 Node.js 原生 test runner（經 tsx）執行測試並更新快照 */
    EnumScriptsEntry["NODE_TEST"] = "node --run test:node:bin -- **/*.node-spec.ts **/*.node-test.ts **/*.spec.ts **/*.test.ts";
    /** 預設測試命令 */
    EnumScriptsEntry["DEFAULT_TEST"] = "node --run test:node --";
    /**
     * TypeScript 型別檢查：以 `&` 連結 echo，讓檢查完成後仍有成功訊息
     */
    EnumScriptsEntry["TSC_TEST"] = "tsc --noEmit & echo Type checking completed (main)";
    EnumScriptsEntry["TSC_TEST2"] = "cd test && tsc --noEmit & echo Type checking completed (test)";
    /** 未指定測試的預設錯誤訊息（不中斷流程）*/
    EnumScriptsEntry["NO_TEST_SPECIFIED"] = "echo \"Error: no test specified\"";
    /** 同上，但以 `exit 1` 讓腳本以失敗結束 */
    EnumScriptsEntry["NO_TEST_SPECIFIED_EXIT"] = "echo \"Error: no test specified\" && exit 1";
    /** 以 dts-bundle-generator 產生打包型別檔 */
    EnumScriptsEntry["BUILD_DTS_BUNDLE"] = "ynpx @bluelovers/dts-bundle-generator -o ./dist/index.d.ts ./src/index.ts --no-banner --inline-declare-global & echo build:dts:bundle";
    /** 複製已存在的型別檔到 dist（Windows copy 指令） */
    EnumScriptsEntry["BUILD_DTS_COPY"] = "copy .\\src\\index.d.ts .\\dist\\index.d.ts & echo build:dts";
    /** 僅輸出型別宣告檔 */
    EnumScriptsEntry["BUILD_DTS_TSC_EMIT"] = "tsc --emitDeclarationOnly --declaration --noEmit false";
    /** 完整型別建構：先 emit 再複製 */
    EnumScriptsEntry["BUILD_DTS_TSC"] = "node --run build:dts:tsc:emit & node --run build:dts:copy";
    /** 以 TSDX 建構 JS bundle */
    EnumScriptsEntry["BUILD_TSDX"] = "ynpx @bluelovers/tsdx build --target node --name index";
    /** 建構 JS 與打包型別檔（兩者依序執行） */
    EnumScriptsEntry["BUILD_TSDX_AND_DTS"] = "node --run build:tsdx && node --run build:dts:bundle";
    /** 版本遞增前先跑測試，避免發布未經驗證的版本 */
    EnumScriptsEntry["preversion"] = "pnpm run test";
    /** 發布前檢查套件二進位檔是否可執行 */
    EnumScriptsEntry["PREPUBLISH_ONLY_CHECK_BIN"] = "ynpx --quiet @yarn-tool/check-pkg-bin";
    /** 顯示目前生效的 TypeScript 設定 */
    EnumScriptsEntry["TSC_SHOW_CONFIG"] = "ynpx get-current-tsconfig -p";
    /** 更新所有依賴至最新版 */
    EnumScriptsEntry["NCU"] = "yarn-tool ncu -u";
    /** 排序 package.json 欄位 */
    EnumScriptsEntry["SORT_PACKAGE_JSON"] = "yarn-tool sort";
    /** Lerna 版本管理 */
    EnumScriptsEntry["VERSION_LERNA"] = "node --run prepublishOnly:lerna";
    /** 執行 preversion 腳本 */
    EnumScriptsEntry["RUN_PREVERSION"] = "node --run preversion && node --run prepublishOnly:check-bin";
})(EnumScriptsEntry || (exports.EnumScriptsEntry = EnumScriptsEntry = {}));
/**
 * 判斷腳本命令是否為「未指定測試」的佔位訊息
 *
 * 同時涵蓋會中斷（`exit 1`）與不會中斷兩種變體，
 * 讓呼叫端不必自行比較兩組字串
 *
 * @param value - 要檢查的腳本命令
 * @returns 是否為未指定測試的佔位訊息
 */
function scriptsEntryIsNoTestSpecified(value) {
    return value === "echo \"Error: no test specified\" && exit 1" /* EnumScriptsEntry.NO_TEST_SPECIFIED_EXIT */ || value === "echo \"Error: no test specified\"" /* EnumScriptsEntry.NO_TEST_SPECIFIED */;
}
//# sourceMappingURL=scripts.js.map