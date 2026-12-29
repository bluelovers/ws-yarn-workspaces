
import {
	EnumConst,
	IHandleOptionsEndCountOptions,
	IIgnoreFileAddOptions,
	IIgnoreFileOptions,
} from './types';
import { _omitBlankLines } from './line-filter';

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
export function _isEndCount(count?: IIgnoreFileOptions['endCount'], clamp?: boolean): count is number
{
	if (typeof count !== 'number' || Number.isNaN(count))
	{
		return false;
	}

	return clamp || (count >= 0 && count <= EnumConst.MAX_BLANK_LINES)
}

/**
 * 把計數整理成 `0 ~ MAX_BLANK_LINES` 內的值
 *
 * @param count - 要整理的計數
 * @param defaultCount - `count` 不可用時採用的預設值
 * @param clamp - 內部參數：`true` 時「是數字但超出範圍」的輸入不採用 `defaultCount`，
 *   改由結尾的 `Math.min/Math.max` 收斂到範圍內；`undefined` / `false` / `NaN`
 *   不是可用的數字，無論是否收斂都仍走 `defaultCount`
 */
export function _normalizeEndCount(count?: IIgnoreFileOptions['endCount'],
	defaultCount?: IIgnoreFileOptions['endCount'],
	clamp?: boolean,
): number
{
	/**
	 * 收斂模式下「是數字但超出範圍」的輸入會通過 `_isEndCount(count, clamp)`，
	 * 整段預設值替換因此被跳過，原值留給結尾的 `Math.min/Math.max` 夾進範圍
	 * （7 → 3、-1 → 0），也就不用再多一段提前回傳；
	 * `undefined` / `false` / `NaN` 不會通過，照原樣回歸 `defaultCount`
	 */
	if (!_isEndCount(count, clamp))
	{
		if (!_isEndCount(defaultCount))
		{
			defaultCount = void 0;
		}

		count = count !== false ? (defaultCount ?? EnumConst.MAX_BLANK_LINES) : 0
	}

	return Math.min(EnumConst.MAX_BLANK_LINES, Math.max(0, count as number))
}

/**
 * 整理 options 的兩側換行計數；任一側不可用時才重整兩側
 *
 * @param options - 實例設定，就地寫回整理後的 `startCount` / `endCount`
 * @param optionsEndCount - 從行陣列取得的初始計數，作為預設值來源
 */
export function _handleOptionsEndCountCore(options?: IIgnoreFileOptions,
	optionsEndCount?: Partial<IHandleOptionsEndCountOptions>,
)
{
	options ??= {};

	if (!_isEndCount(options?.endCount) || !_isEndCount(options?.startCount))
	{
		optionsEndCount ??= {} as any;

		/**
		 * 兩側刻意不同：`startCount` 收斂（超出範圍的數字夾進範圍），
		 * `endCount` 維持回歸預設值（`_normalizeEndCount` 內建的上限）
		 */
		options.startCount = _normalizeEndCount(options.startCount, optionsEndCount.startCount ?? EnumConst.DEFAULT_START_COUNT, true)
		options.endCount = _normalizeEndCount(options.endCount, optionsEndCount.endCount!)
	}

	return {
		startCount: options.startCount,
		endCount: options!.endCount,
	} satisfies Partial<IHandleOptionsEndCountOptions>;
}

/**
 * 先移除行陣列首尾空行取得初始計數，再交由 {@link _handleOptionsEndCountCore} 整理兩側設定
 *
 * @param options - 實例設定
 * @param optionsEndCount - 行陣列，用於計算首尾空行數量
 */
export function _handleOptionsEndCount(options?: IIgnoreFileOptions,
	optionsEndCount?: Pick<IHandleOptionsEndCountOptions, 'lines'>,
)
{
	const opts = _omitBlankLines(optionsEndCount?.lines ?? [])

	return {
		..._handleOptionsEndCountCore(options, opts),
		lines: opts.lines,
	} satisfies IHandleOptionsEndCountOptions;
}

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
export function _normalizeAddOptions(options?: boolean | IIgnoreFileAddOptions): IIgnoreFileAddOptions
{
	return typeof options === 'boolean'
		? { force: options }
		: options ?? {};
}
