import { IFinalizeIgnoreLinesOptions } from './types';
import { ITSArrayListMaybeReadonly } from 'ts-type';
/**
 * 取得移除開頭與結尾空行後的行陣列，並回報兩側各移除的行數
 *
 * 不修改傳入的 `lines`（以遞減的 `len` 排除結尾空行、
 * 以 `slice(startCount)` 取出中段），回傳的兩個計數即為
 * `IgnoreFile` 還原檔案結尾換行所需的 `startCount` / `endCount`。
 *
 * @param lines - 行陣列
 * @param options - 預留參數：本函式不依賴任何選項，
 * 型別與其他整理步驟一致，只是為了能整袋 {@link IFinalizeIgnoreLinesOptions} 直接傳入
 */
export declare function _omitBlankLines(lines: ITSArrayListMaybeReadonly<string>, options?: IFinalizeIgnoreLinesOptions): {
    lines: string[];
    startCount: number;
    endCount: number;
};
/**
 * 移除重複的行，只保留最後一筆
 *
 * 以「遇到重複時移除先出現者」的方式達成，三種行各有不同規則：
 * - 規則行（Pattern）：同名規則只留下最後出現的那一列，其餘同名列一律捨棄
 * - 註解行（Comment）：預設與規則行一同去重；傳
 *   `disableDedupePatternsComment: true` 時不參與去重，數量與位置都不變
 * - 空行（Blank）：永遠允許重複（`allowDuplicate`），收合與移除首尾交由
 *   `collapseIgnoreBlankLines` / `_omitBlankLines` 另行處理
 *
 * @param lines - 行陣列
 * @param options - 整理選項，見 {@link IFinalizeIgnoreLinesOptions}
 */
export declare function dedupeIgnorePatterns(lines: ITSArrayListMaybeReadonly<string>, options?: IFinalizeIgnoreLinesOptions): string[];
