import { ITSValueOrArrayMaybeReadonly } from "ts-type";
import { _readonlyArrayToMutable } from './util';
import { LF } from "crlf-normalize";
import { EnumConst, IExcludeReadonlyArray, IIgnoreFileOptions } from "./types";
import { _normalizeEndCount } from "./options";

/**
 * 去除頭尾空白，讓行與規則的比對不受多餘空白影響
 */
export function _normalize(line: string)
{
	return line.trim();
}

/**
 * 逐行去除頭尾空白，直接覆寫原陣列後回傳（不另建新陣列）
 */
export function _normalizeLines(lines: string[]): string[]
{
	for (let i = 0; i < lines.length; i++)
	{
		lines[i] = _normalize(lines[i]);
	}
	return lines;
}

/**
 * 正規化字串或行陣列：字串回傳去除頭尾空白後的字串，
 * 陣列預設映射出新陣列，`overwrite` 為 `true` 時就地改寫原陣列
 */
export function _normalizeValueOrArray<T extends ITSValueOrArrayMaybeReadonly<string>>(patterns: T,
	overwrite?: boolean,
): IExcludeReadonlyArray<T>
{
	if (typeof patterns === 'string')
	{
		return _normalize(patterns) as IExcludeReadonlyArray<T>;
	}
	else if (overwrite)
	{
		return _normalizeLines(_readonlyArrayToMutable(patterns)) as IExcludeReadonlyArray<T>;
	}

	return patterns.map(_normalize) as IExcludeReadonlyArray<T>;
}

/**
 * 依計數還原行尾換行字串
 *
 * @param count - 要還原的換行數量
 * @param defaultCount - `count` 不可用時採用的預設值
 * @param clamp - 內部參數，轉交 `_normalizeEndCount`：`true` 時超出範圍的數字
 *   不改採預設值，而由 `_normalizeEndCount` 收斂到範圍內
 */
export function _stringifyEndOfLine(count?: IIgnoreFileOptions['endCount'],
	defaultCount?: IIgnoreFileOptions['endCount'],
	clamp?: boolean,
)
{
	count = _normalizeEndCount(count, defaultCount, clamp);

	return LF.repeat(count);
}
