import { Argv } from 'yargs';
import { IYargsSync, IYargsUnPackArgv, IUnpackYargsSyncPartial, IUnpackYargsSync } from '@yarn-tool/types';
import { ITSOmitIndexSignatures } from 'ts-type';

/**
 * 最終 argv 型別：由 setupToYargs 的回傳型別推導，
 * 選項定義即為型別的產生處，增減選項時此型別隨之變動
 */
export type IWsPkgSummaryArgv = ITSOmitIndexSignatures<IUnpackYargsSync<ReturnType<typeof setupToYargs>>>;

/**
 * 各選項皆可省略的參數形態，供偵測層接收 cli 參數時使用
 */
export type IWsPkgSummaryArgvPartial = Partial<IWsPkgSummaryArgv>;

/**
 * 建立本 cli 的 help 呈現：指令名稱 (Script Name)、用法 (Usage)、
 * 範例 (Example) 與結語 (Epilogue)。
 *
 * 這些欄位描述的是單一 cli 的外觀；若寫在選項定義內，
 * 串接 setupToYargs 的其他 cli 也會被套用同一組名稱與範例，
 * 故獨立成函數、由入口自行決定是否套用。
 */
export function setupWsPkgSummaryUsage<T>(yargs: Argv<T>): Argv<T>
{
	return yargs
		.scriptName('ws-pkg-summary')
		.usage('$0 [options]')
		.example([
			['$0', 'scan the nearest package of the current directory'],
			['$0 --workspaces', 'scan every package of the workspace'],
			['$0 --json', 'print results as JSON instead of a human-readable report'],
			['$0 --cwd path/to/pkg --max-results 5', 'scan a specific directory and report at most 5 packages'],
		])
		.epilogue('detects test file naming conventions, source extensions and common script languages');
}

/**
 * 定義本 cli 的選項 (Option)，回傳可繼續串接的 yargs 實例。
 *
 * 只承載選項，不設定指令名稱與用法等外觀欄位，
 * 使呼叫端可將其嵌入由其他 setupToYargs 組合出的更大的 cli
 */
export function setupToYargs<T>(yargs: Argv<T>)
{
	const _return = yargs
		.option('cwd', {
			type: 'string',
			default: process.cwd(),
			describe: 'directory of the package to detect test files',
		})
		.option('json', {
			type: 'boolean',
			default: false,
			describe: 'print results as JSON instead of a human-readable report',
		})
		.option('workspaces', {
			alias: ['workspace', 'w', 'W'],
			type: 'boolean',
			default: false,
			describe: 'scan every package of the workspace instead of the nearest package',
		})
		.option('cwdFirst', {
			alias: 'cwd-first',
			type: 'boolean',
			default: false,
			describe: 'use cwd directly as the sampling root',
		})
		.option('deep', {
			type: 'number',
			describe: 'limit the directory depth of glob sampling',
		})
		.option('maxResults', {
			alias: ['max-results', 'n'],
			type: 'number',
			describe: 'limit the number of packages to report',
		})
		.option('startFrom', {
			alias: 'start-from',
			type: 'number',
			describe: 'skip the first N packages before reporting',
		})
	;

	/**
	 * yargs 的型別推導不出同步讀取的 argv 形態，
	 * 以 IYargsSync 標註回傳值；實例本身仍是傳入的 yargs，串接行為不受影響
	 */
	return _return as any as IYargsSync<typeof _return>
}
