/// <reference types="node" />

import supportsHyperlinks from '@cjser/supports-hyperlinks';
import { createSupportsHyperlinks } from '@cjser/supports-hyperlinks';
import { ITSPartialPick } from 'ts-type';

/**
 * 具備 isTTY 屬性的終端機流 (Stream) 描述，供超連結支援判斷取用
 */
export interface ITerminalProcess extends ITSPartialPick<typeof process["stdin"], "isTTY"> {
	/** 是否為 TTY (TeleTYpewriter) 終端機；非 TTY 環境（管道／重導向）下不存在 */
	isTTY?: boolean;
}
/**
 * 超連結支援判斷所需的終端機環境變數 (Environment Variables) 子集
 */
export interface ITerminalProcessEnv {
	/** 終端機程式名稱；以 string & {} 保留 'vscode' 的自動完成提示，同時允許任意字串值 */
	"TERM_PROGRAM"?: (string & {}) | "vscode";
}
/**
 * 將 TERM_PROGRAM 併入 Node.js 的 process.env 型別，
 * 使全域 process.env 可直接以已知鍵值取得終端機識別資訊
 */
declare global {
	namespace NodeJS {
		interface ProcessEnv extends ITerminalProcessEnv {
		}
	}
}
/**
Object containing hyperlink support status for stdout and stderr.
*/
export type ISupportsHyperlinks = {
	/**
	Whether stdout supports hyperlinks.
	*/
	stdout: boolean;
	/**
	Whether stderr supports hyperlinks.
	*/
	stderr: boolean;
};
/**
 * 判斷指定終端機流是否為 VSCode 終端機
 *
 * @param std - 待檢查的終端機流，預設 process.stdout
 * @param env - 終端機環境變數，預設 process.env
 * @returns 型別守衛 (Type Guard)：為 true 時 env 被收窄為 TERM_PROGRAM 為 'vscode' 的型別
 */
export declare function isVSCodeTerminal(std?: ITerminalProcess, env?: ITerminalProcessEnv): env is ITerminalProcessEnv & {
	"TERM_PROGRAM": "vscode";
};
/**
 * 判斷指定輸出流是否支援終端機超連結 (Hyperlink)
 *
 * @param std - 待檢查的輸出流，預設 process.stdout
 * @param env - 終端機環境變數；未提供時交由 isVSCodeTerminal 取用 process.env
 * @returns 是否支援超連結
 */
export declare function isSupportsHyperlinks(std?: ITerminalProcess, env?: ITerminalProcessEnv): boolean;

export {
	createSupportsHyperlinks,
	supportsHyperlinks,
	supportsHyperlinks as default,
};

export {};
