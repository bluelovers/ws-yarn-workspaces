/**
 * Created by user on 2020/6/13.
 */

import { readPackageJson } from '@ts-type/package-dts';
import { join } from 'upath2';
import { existsSync, readdirSync } from 'fs-extra';
import { checkPkgJson } from './core';

/**
 * 讀取指定目錄的 package.json，並檢查其所有 bin 檔案是否含 shebang。
 * 預設使用 process.cwd()，讓 CLI 與 API 在未指定路徑時行為一致。
 *
 * @param pkgDir 套件根目錄
 */
export function checkPkgDir(pkgDir: string = process.cwd())
{
	const pkg = readPackageJson(join(pkgDir, 'package.json'));

	const result = checkPkgJson(pkg, pkgDir)

	/**
	 * 警告條件：package.json 未設定 bin，bin/ 底下卻已有 [cm][jt]s 檔案
	 * （.js / .ts / .cjs / .cts / .mjs / .mts），
	 * 代表可執行檔已存在卻漏寫 bin 設定。
	 * 以 reasons 獨立回傳交由 CLI 以黃色警告呈現，不納入 valid 判定與 exit code。
	 */
	const reasons: string[] = [];

	if (!result.length)
	{
		const binDir = join(pkgDir, 'bin');

		if (existsSync(binDir))
		{
			const files = readdirSync(binDir, { withFileTypes: true })
				.filter(entry => entry.isFile() && /\.[cm]?[jt]s$/.test(entry.name))
				.map(entry => entry.name)
			;

			if (files.length)
			{
				reasons.push(`missing package.json "bin": ${files.map(file => `bin/${file}`).join(', ')}`);
			}
		}
	}

	return {
		name: pkg.name as string,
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
	}
}
