#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runFnmMigrationCli = runFnmMigrationCli;
exports._mainFnmMigrationCli = _mainFnmMigrationCli;
exports._runFnmMigrationCliMain = _runFnmMigrationCliMain;
const tslib_1 = require("tslib");
const p = tslib_1.__importStar(require("@clack/prompts"));
const yargs_1 = tslib_1.__importDefault(require("yargs"));
const helpers_1 = require("yargs/helpers");
const migrate_1 = require("./cli/migrate");
const yargs_setting_1 = require("./cli/yargs-setting");
/**
 * 以列表選擇版本；符合的別名以 `版本號 (別名)` 呈現，
 * 讓使用者可由別名辨識目前使用的版本
 *
 * @param message - 詢問標題
 * @param versions - 可選的已安裝版本
 * @param aliases - 別名對照，用於標註於版本號後方
 * @param exclude - 需排除的版本（如來源版本不可再當目標）
 * @returns 選取的版本；取消時為 cancel symbol
 */
async function _promptSelectVersion(message, versions, aliases, exclude) {
    const options = versions
        .filter(version => version !== exclude)
        .map((version) => {
        /**
         * 只標註指向該版本的別名；無符合別名時維持純版本號
         */
        const matched = Object.entries(aliases)
            .filter(([, target]) => target === version)
            .map(([name]) => name);
        return {
            value: version,
            label: matched.length ? `${version} (${matched.join(', ')})` : version,
        };
    });
    return p.select({ message, options });
}
/**
 * 以複選列表選擇要遷移的套件：
 * (none) 與「全部」置於清單最前，其餘為版本A已安裝的套件（標籤附安裝版本）
 *
 * @param packages - 版本A的已安裝套件清單
 * @returns 勾選的套件名稱；取消時為 cancel symbol
 */
async function _promptSelectPackages(packages) {
    return p.multiselect({
        message: 'Select packages to migrate',
        required: false,
        options: [
            { value: "(none)" /* EnumFnmMigrationPick.none */, label: "(none)" /* EnumFnmMigrationPick.none */ },
            { value: "all" /* EnumFnmMigrationPick.all */, label: '全部' },
            ...packages.map(pkg => ({ value: pkg.name, label: pkg.spec })),
        ],
    });
}
/**
 * 詢問安裝時是否附帶版本號；
 * 不帶版本號（安裝最新版）置於首位作為預設
 *
 * @returns 選取的選項；取消時為 cancel symbol
 */
async function _promptSelectVersionPin() {
    return p.select({
        message: 'Include package version when installing?',
        options: [
            { value: "without" /* EnumFnmMigrationVersionPin.without */, label: 'without version (install latest)' },
            { value: "with" /* EnumFnmMigrationVersionPin.with */, label: 'with version (pinned as installed)' },
        ],
    });
}
/**
 * 判斷互動是否被取消：
 * 以型別守衛包覆 p.isCancel，讓後續流程能把選取結果收窄為字串
 */
function _isFnmMigrationCancelled(value) {
    return p.isCancel(value);
}
/**
 * 使用者取消互動時的收尾，回傳成功結束碼
 */
function _cancelFnmMigrationCli() {
    p.cancel('Cancelled');
    return 0;
}
/**
 * 不詢問模式的必要參數檢查：
 * 缺少來源、目標或套件範圍（--packages / --all）任一即拋錯，不退回互動詢問
 *
 * @param argv - CLI 參數
 * @throws 缺少必要參數時拋出 Error
 */
function _assertFnmMigrationNoPromptArgs(argv) {
    var _a;
    if (!argv.from) {
        throw new Error('Missing required argument: --from');
    }
    if (!argv.to) {
        throw new Error('Missing required argument: --to');
    }
    if (!((_a = argv.packages) === null || _a === void 0 ? void 0 : _a.length) && !argv.all) {
        throw new Error('Missing required argument: --packages or --all');
    }
}
/**
 * fnm 套件遷移 CLI：詢問版本A → 版本B 與要遷移的套件，
 * 再逐套件安裝到目標版本，結束前查核存在性與版本編號；
 * --dry-run 只列印安裝指令、--no-prompt 不詢問（缺必要參數即拋錯）、
 * --all 整批安裝
 *
 * @param argv - CLI 參數，已提供者略過對應詢問
 * @returns 結束碼：全部成功或未選擇為 0，偵測失敗或有安裝失敗為 1
 */
async function runFnmMigrationCli(argv) {
    var _a, _b, _c;
    /**
     * 不詢問模式先驗證必要參數，缺少任一即拋錯
     */
    if (!argv.prompt) {
        _assertFnmMigrationNoPromptArgs(argv);
    }
    p.intro('fnm package migration');
    const detectMap = (0, migrate_1._getFnmMigrateVersions)();
    if (!detectMap) {
        p.cancel('No fnm installation with installed node versions detected');
        return 1;
    }
    /**
     * 版本清單：default 優先，其餘由新至舊
     */
    const versions = (0, migrate_1._sortFnmMigrateVersions)(Object.keys(detectMap.versions), detectMap.aliases);
    const from = (_a = argv.from) !== null && _a !== void 0 ? _a : await _promptSelectVersion('Select source version (A)', versions, detectMap.aliases);
    if (_isFnmMigrationCancelled(from)) {
        return _cancelFnmMigrationCli();
    }
    /**
     * 以別名或版本號解析安裝目錄，--from 可直接指定 default 等別名
     */
    const sourceRoot = (0, migrate_1._resolveFnmMigratePath)(detectMap, from);
    if (!sourceRoot) {
        p.log.error(`Unknown version or alias: ${from}`);
        return 1;
    }
    /**
     * 選單排除以解析後的版本為準，
     * 否則 --from 傳別名時排除不到對應版本
     */
    const fromVersion = (0, migrate_1._resolveFnmMigrateVersion)(detectMap, from);
    const to = (_b = argv.to) !== null && _b !== void 0 ? _b : await _promptSelectVersion('Select target version (B)', versions, detectMap.aliases, fromVersion);
    if (_isFnmMigrationCancelled(to)) {
        return _cancelFnmMigrationCli();
    }
    const targetRoot = (0, migrate_1._resolveFnmMigratePath)(detectMap, to);
    if (!targetRoot) {
        p.log.error(`Unknown version or alias: ${to}`);
        return 1;
    }
    /**
     * 以解析後的路徑比較：互動選單已排除版本A，
     * 此處防範 --to 以別名與版本號混用指定為同一版本
     */
    if (sourceRoot === targetRoot) {
        p.log.error('Target version must be different from source version');
        return 1;
    }
    /**
     * 待遷移規格的來源優先序：--packages 明確指定、--all 整批，
     * 否則從版本A的安裝目錄列舉後以列表選擇
     */
    let specs;
    if ((_c = argv.packages) === null || _c === void 0 ? void 0 : _c.length) {
        specs = argv.packages;
    }
    else {
        const packages = await (0, migrate_1._listFnmInstalledPackages)(sourceRoot);
        if (!packages.length) {
            p.log.warn(`No packages installed in ${from}`);
            specs = [];
        }
        else {
            /**
             * --all 整批取用清單，不進入列表選擇
             */
            let selected;
            if (argv.all) {
                selected = packages;
            }
            else {
                const picked = await _promptSelectPackages(packages);
                if (_isFnmMigrationCancelled(picked)) {
                    return _cancelFnmMigrationCli();
                }
                selected = (0, migrate_1._pickFnmInstalledPackages)(picked, packages);
            }
            if (selected.length) {
                /**
                 * 不詢問模式沿用預設（不帶版本號），其餘情況詢問；
                 * 帶版本號時沿用版本A安裝的版本，
                 * 否則只給名稱讓 npm 安裝最新版
                 */
                const pin = argv.prompt
                    ? await _promptSelectVersionPin()
                    : "without" /* EnumFnmMigrationVersionPin.without */;
                if (_isFnmMigrationCancelled(pin)) {
                    return _cancelFnmMigrationCli();
                }
                specs = selected.map(pkg => pin === "with" /* EnumFnmMigrationVersionPin.with */ ? pkg.spec : pkg.name);
            }
            else {
                specs = [];
            }
        }
    }
    if (!specs.length) {
        p.outro('No packages selected, nothing to migrate');
        return 0;
    }
    p.log.info(`Migrating ${specs.length} package(s): ${from} → ${to}`);
    let failed = 0;
    /**
     * 逐套件安裝到目標版本；單一失敗不中斷其餘套件，
     * 最後以失敗數決定結束碼
     */
    for (const spec of specs) {
        /**
         * dry-run 只列印將執行的指令，不實際安裝
         */
        if (argv.dryRun) {
            p.log.step(`[dry-run] npm install -g ${spec} (prefix: ${targetRoot})`);
            continue;
        }
        p.log.step(`npm install -g ${spec}`);
        if (!(0, migrate_1._npmInstallGlobalToPrefix)(targetRoot, spec)) {
            failed += 1;
            p.log.error(`Install failed: ${spec}`);
        }
    }
    /**
     * dry-run 未實際安裝，跳過查核；
     * 其餘情況逐套件確認是否已存在於目標版本及其版本編號
     */
    if (!argv.dryRun) {
        const verified = await (0, migrate_1._verifyFnmMigrateSpecs)(specs, targetRoot);
        for (const result of verified) {
            if (result.exists) {
                p.log.step(`Found in ${to}: ${result.name}@${result.version}`);
            }
            else {
                p.log.error(`Not found in ${to}: ${result.name}`);
            }
        }
    }
    p.outro(failed ? `${failed} package(s) failed` : argv.dryRun ? 'Dry run completed' : 'Migration completed');
    return failed ? 1 : 0;
}
/**
 * 解析 CLI 參數並執行遷移流程
 *
 * @returns 結束碼
 */
async function _mainFnmMigrationCli() {
    const argv = (0, yargs_setting_1.setupToYargs)((0, yargs_1.default)((0, helpers_1.hideBin)(process.argv)).help()).argv;
    return runFnmMigrationCli(argv);
}
/**
 * 以進程結束碼回傳執行結果；發生例外時印出並以 1 結束，
 * 供入口檔與 bin 直接呼叫
 */
function _runFnmMigrationCliMain() {
    _mainFnmMigrationCli().then((exitCode) => {
        process.exitCode = exitCode;
    }, (e) => {
        console.error(e);
        process.exitCode = 1;
    });
}
exports.default = _runFnmMigrationCliMain;
//# sourceMappingURL=index.js.map