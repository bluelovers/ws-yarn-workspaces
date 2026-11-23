import { ITSArrayListMaybeReadonly } from 'ts-type/lib/type/base';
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
export declare function _fillDummyScriptsCore<T extends Record<string, string>>(scripts: T, prefix: string, fields: ITSArrayListMaybeReadonly<string>): T;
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
export declare function fillDummyScripts<T extends Record<string, string>>(scripts?: T, prefix?: string): T;
