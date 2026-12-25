/**
 * 靜態檔案選項的底層公用判定邏輯
 *
 * 統一處理 StaticFiles 系列參數的優先順序，
 * 供 fix-all 與其他套件（npm-init2、create-yarn-workspaces 等）共用
 */
import { INpmAutoFixAll } from '../../index';

/** 靜態檔案相關選項（可只帶其中部分欄位） */
export type IStaticFilesOptionsLike = Pick<INpmAutoFixAll, 'addStaticFiles' | 'noStaticFiles' | 'resetStaticFiles'>;

/**
 * 判定 noStaticFiles 與 addStaticFiles 的結果
 *
 * - noStaticFiles = true 時，addStaticFiles 視為 false
 * - 兩者皆未指定時，退回 defaultValue
 *
 * @param {IStaticFilesOptionsLike} [options] - 選項物件
 * @param {boolean} [defaultValue=false] - addStaticFiles 未指定時的預設值
 * @returns {boolean} 是否要加入靜態檔案
 */
export function _isAddStaticFiles(options?: IStaticFilesOptionsLike, defaultValue?: boolean)
{
	if (options?.noStaticFiles)
	{
		return false;
	}

	return options?.addStaticFiles ?? defaultValue;
}

/**
 * 判定 resetStaticFiles 與以上組合的結果
 *
 * resetStaticFiles = true 時會強制觸發加入（優先於 noStaticFiles / addStaticFiles）
 *
 * @param {IStaticFilesOptionsLike} [options] - 選項物件
 * @param {boolean} [defaultValue=false] - addStaticFiles 未指定時的預設值
 * @returns {boolean} 是否要加入靜態檔案
 */
export function _isAddStaticFilesOrReset(options?: IStaticFilesOptionsLike, defaultValue: boolean = false)
{
	return !!options?.resetStaticFiles || _isAddStaticFiles(options, defaultValue);
}
