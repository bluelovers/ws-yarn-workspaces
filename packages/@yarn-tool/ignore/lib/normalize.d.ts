import { ITSValueOrArrayMaybeReadonly } from "ts-type";
import { IExcludeReadonlyArray, IIgnoreFileOptions } from "./types";
/**
 * 去除頭尾空白，讓行與規則的比對不受多餘空白影響
 */
export declare function _normalize(line: string): string;
/**
 * 逐行去除頭尾空白，直接覆寫原陣列後回傳（不另建新陣列）
 */
export declare function _normalizeLines(lines: string[]): string[];
/**
 * 正規化字串或行陣列：字串回傳去除頭尾空白後的字串，
 * 陣列預設映射出新陣列，`overwrite` 為 `true` 時就地改寫原陣列
 */
export declare function _normalizeValueOrArray<T extends ITSValueOrArrayMaybeReadonly<string>>(patterns: T, overwrite?: boolean): IExcludeReadonlyArray<T>;
/**
 * 依計數還原行尾換行字串
 *
 * @param count - 要還原的換行數量
 * @param defaultCount - `count` 不可用時採用的預設值
 * @param clamp - 內部參數，轉交 `_normalizeEndCount`：`true` 時超出範圍的數字
 *   不改採預設值，而由 `_normalizeEndCount` 收斂到範圍內
 */
export declare function _stringifyEndOfLine(count?: IIgnoreFileOptions['endCount'], defaultCount?: IIgnoreFileOptions['endCount'], clamp?: boolean): string;
