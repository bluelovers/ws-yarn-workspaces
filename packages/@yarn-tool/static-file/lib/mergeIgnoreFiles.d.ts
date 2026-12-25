import { ICopyStaticFilesOptionsRuntime, IIgnoreFilesSnapshot } from './types';
import type { ITSPickAndPartialOther } from 'ts-type';
/**
 * 需要參與自動合併的 ignore 檔案名稱
 *
 * 只列「忽略規則」類型的檔案；一般設定檔（如 .editorconfig）不適用行合併語意。
 *
 * @see _isIgnoreFileForMerge
 */
export declare const defaultMergeIgnoreFiles: readonly [".gitignore", ".npmignore", ".eslintignore", ".nowignore"];
/**
 * 判斷目標檔案是否為需要合併的 ignore 檔案
 *
 * 以 basename 比對，讓位於子目錄（如 test/.gitignore）的 ignore 檔同樣被涵蓋。
 *
 * @param targetFile - 目標檔案路徑（相對於 cwd）
 * @returns 是否需要合併
 */
export declare function _isIgnoreFileForMerge(targetFile: string): boolean;
/**
 * 在 reset 之前讀取現有 ignore 檔案並建立快照
 *
 * 快照以記憶體中的 IgnoreFile 保存，後續即使檔案被刪除也不受影響；
 * 檔案不存在時不列入快照，合併階段會因此略過該檔案。
 *
 * @param cwd - 目標目錄
 * @returns 以相對目標路徑為鍵的快照
 *
 * @see mergeIgnoreFiles
 */
export declare function _readIgnoreFilesSnapshot(cwd: string): IIgnoreFilesSnapshot;
/**
 * 將快照內容合併回複製後的 ignore 檔
 *
 * 合併方向 (Merge Direction) 由 mergeIgnoreFilesDirection 決定，兩種方向都同時保留樣板規則與既有規則，
 * 差別在重複規則由哪一方優先：
 * - EnumMergeIgnoreFilesDirection.PREFER_SNAPSHOT（預設）：重複規則由既有規則勝出
 * - EnumMergeIgnoreFilesDirection.PREFER_TEMPLATE：重複規則由樣板規則勝出
 *
 * ignore 規則以排在後方者優先，且輸出前的去重對重複規則只保留最後一筆，因此排在後方的來源即為勝出方。
 */
export declare function mergeIgnoreFiles<K extends string = string>(options: ITSPickAndPartialOther<ICopyStaticFilesOptionsRuntime<K>, 'cwd' | 'file_map'>): void;
