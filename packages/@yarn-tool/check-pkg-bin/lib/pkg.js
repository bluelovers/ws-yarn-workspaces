"use strict";
/**
 * Created by user on 2020/6/13.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkPkgDir = checkPkgDir;
const package_dts_1 = require("@ts-type/package-dts");
const upath2_1 = require("upath2");
const fs_extra_1 = require("fs-extra");
const core_1 = require("./core");
/**
 * 讀取指定目錄的 package.json，並檢查其所有 bin 檔案是否含 shebang。
 * 預設使用 process.cwd()，讓 CLI 與 API 在未指定路徑時行為一致。
 *
 * @param pkgDir 套件根目錄
 */
function checkPkgDir(pkgDir = process.cwd()) {
    const pkg = (0, package_dts_1.readPackageJson)((0, upath2_1.join)(pkgDir, 'package.json'));
    const result = (0, core_1.checkPkgJson)(pkg, pkgDir);
    /**
     * 警告條件：package.json 未設定 bin，bin/ 底下卻已有 [cm][jt]s 檔案
     * （.js / .ts / .cjs / .cts / .mjs / .mts），
     * 代表可執行檔已存在卻漏寫 bin 設定。
     * 以 reasons 獨立回傳交由 CLI 以黃色警告呈現，不納入 valid 判定與 exit code。
     */
    const reasons = [];
    if (!result.length) {
        const binDir = (0, upath2_1.join)(pkgDir, 'bin');
        if ((0, fs_extra_1.existsSync)(binDir)) {
            const files = (0, fs_extra_1.readdirSync)(binDir, { withFileTypes: true })
                .filter(entry => entry.isFile() && /\.[cm]?[jt]s$/.test(entry.name))
                .map(entry => entry.name);
            if (files.length) {
                reasons.push(`missing package.json "bin": ${files.map(file => `bin/${file}`).join(', ')}`);
            }
        }
    }
    return {
        name: pkg.name,
        pkg,
        pkgDir,
        result,
        reasons,
        /**
         * valid 只描述「已存在的 bin 是否皆通過」；
         * 沒有任何 bin 時 result 為空、every 回傳 true，
         * 由呼叫方以 result.length 決定是否顯示為 none。
         */
        valid: result.every(r => r.hasShebang),
    };
}
//# sourceMappingURL=pkg.js.map