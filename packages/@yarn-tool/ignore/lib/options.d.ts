import { IHandleOptionsEndCountOptions, IIgnoreFileAddOptions, IIgnoreFileOptions } from './types';
/**
 * 判斷 `count` 是否為「可用的數字計數」
 *
 * @param count - 要判斷的值
 * @param clamp - 內部參數：`true` 時只檢查「是數字且非 `NaN`」、不檢查範圍，
 *   超出範圍的部分交給呼叫端收合（`_normalizeEndCount` 結尾的 `Math.min/Math.max`）；
 *   省略時維持原本的 `0 ~ MAX_BLANK_LINES` 範圍檢查
 *
 * @returns `true` 代表「是可用的數字」；帶 `clamp` 時不保證落在範圍內
 */
export declare function _isEndCount(count?: IIgnoreFileOptions['endCount'], clamp?: boolean): count is number;
/**
 * 把計數整理成 `0 ~ MAX_BLANK_LINES` 內的值
 *
 * @param count - 要整理的計數
 * @param defaultCount - `count` 不可用時採用的預設值
 * @param clamp - 內部參數：`true` 時「是數字但超出範圍」的輸入不採用 `defaultCount`，
 *   改由結尾的 `Math.min/Math.max` 收斂到範圍內；`undefined` / `false` / `NaN`
 *   不是可用的數字，無論是否收斂都仍走 `defaultCount`
 */
export declare function _normalizeEndCount(count?: IIgnoreFileOptions['endCount'], defaultCount?: IIgnoreFileOptions['endCount'], clamp?: boolean): number;
/**
 * 整理 options 的兩側換行計數；任一側不可用時才重整兩側
 *
 * @param options - 實例設定，就地寫回整理後的 `startCount` / `endCount`
 * @param optionsEndCount - 從行陣列取得的初始計數，作為預設值來源
 */
export declare function _handleOptionsEndCountCore(options?: IIgnoreFileOptions, optionsEndCount?: Partial<IHandleOptionsEndCountOptions>): {
    startCount: number;
    endCount: number;
};
/**
 * 先移除行陣列首尾空行取得初始計數，再交由 {@link _handleOptionsEndCountCore} 整理兩側設定
 *
 * @param options - 實例設定
 * @param optionsEndCount - 行陣列，用於計算首尾空行數量
 */
export declare function _handleOptionsEndCount(options?: IIgnoreFileOptions, optionsEndCount?: Pick<IHandleOptionsEndCountOptions, 'lines'>): {
    lines: string[];
    startCount: number;
    endCount: number;
};
/**
 * 整理新增選項：布林值視為 `force` 簡寫，其餘原樣通過
 *
 * 只統一參數格式、不重建物件也不補預設值：
 * 缺省狀態交由實際操作分支以 falsy 判定，
 * 物件上的其餘屬性也就不會在此被靜默捨棄
 *
 * @param options - `force` 簡寫或選項物件
 * @returns 選項物件；未傳入時為空物件
 */
export declare function _normalizeAddOptions(options?: boolean | IIgnoreFileAddOptions): IIgnoreFileAddOptions;
