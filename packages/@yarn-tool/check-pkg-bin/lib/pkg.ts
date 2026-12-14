/**
 * Created by user on 2020/6/13.
 */

import { readPackageJson } from '@ts-type/package-dts';
import { join } from 'upath2';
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

	return {
		name: pkg.name as string,
		pkg,
		pkgDir,
		result,
		/**
		 * valid 只描述「已存在的 bin 是否皆通過」；
		 * 沒有任何 bin 時 result 為空、every 回傳 true，
		 * 由呼叫方以 result.length 決定是否顯示為 none。
		 */
		valid: result.every(r => r.hasShebang),
	}
}
