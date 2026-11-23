import { ITSArrayListMaybeReadonly } from 'ts-type/lib/type/base';
import { _dummyEchoPrefix } from '../../util/scripts/dummy';

/**
 * dummy scripts filler function
 *
 * 為指定的腳本欄位填充 echo 命令作為佔位符
 *
 * @template T - 腳本物件類型
 * @param scripts - 腳本物件
 * @param prefix - echo 前綴文字
 * @param fields - 要填充的腳本名稱陣列
 * @returns 填充後的腳本物件
 *
 * @example
 * ```typescript
 * _fillDummyScriptsCore({}, 'workspaces', ['preversion', 'postversion'])
 * // 返回: { preversion: 'echo workspaces preversion', postversion: 'echo workspaces postversion' }
 * ```
 */
export function _fillDummyScriptsCore<T extends Record<string, string>>(scripts: T, prefix: string, fields: ITSArrayListMaybeReadonly<string>)
{
	/**
	 * 允許不傳入 scripts 時從空物件開始累積，
	 * 讓 `fillDummyScripts()` 可直接取得一份全新預設腳本
	 */
	// @ts-ignore
	scripts ??= {};

	/** 整批腳本共用同一個 echo 前綴，確保輸出訊息可辨識來源套件 */
	let text = _dummyEchoPrefix(prefix);

	/**
	 * 僅填補尚不存在的腳本鍵（`??=`），
	 * 保留使用者已自訂的腳本不被預設佔位符覆蓋
	 */
	fields.forEach(k =>
	{
		// @ts-ignore
		scripts[k] ??= `${text} ${k}`
	});

	return scripts;
}

/**
 * Fill dummy lifecycle scripts
 *
 * 為 package.json 的標準生命週期腳本填充佔位符命令
 *
 * @template T - 腳本物件類型
 * @param scripts - 腳本物件（可選）
 * @param prefix - echo 前綴文字（可選）
 * @returns 填充後的腳本物件
 *
 * @example
 * ```typescript
 * fillDummyScripts({}, 'my-package')
 * // 返回包含所有生命週期腳本的物件
 * ```
 */
export function fillDummyScripts<T extends Record<string, string>>(scripts?: T, prefix?: string)
{
	return _fillDummyScriptsCore(scripts, prefix, [
		// 'preversion',
		// 'version',
		// 'prepublishOnly',
		// 'postversion',
		// 'publish',
		// 'prepublish',
		// 'postpublish',
		// 'postpublishOnly',
		// 'prepare',
		// 'prepack',
		// 'pack',
		// 'postpack',
		// 'pretest',
		'ci:build',
		'ci:install',

		'prepublishOnly:lerna',
	] as const);
}
