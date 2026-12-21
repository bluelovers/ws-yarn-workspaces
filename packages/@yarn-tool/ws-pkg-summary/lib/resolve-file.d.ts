import { Entry } from 'fast-glob';
import { IFileExt, ITestFileNaming } from './types';
/**
 * 判斷是否為編譯產物 (Build Artifact)：
 * 宣告檔 (Declaration)（ext 形如 .d.ts）僅在同目錄存在同語言副檔名原始檔（index.ts）時排除；
 * 其餘檔案在同 basename 存在優先序更高的原始檔副檔名時排除
 * （如 options.spec.ts 存在時的 options.spec.js）。
 * 最高優先序（.ts）與未知副檔名永遠視為原始檔，不發起檔案系統檢查。
 */
export declare function isCompiledArtifact(root: string, entry: Entry, ext: IFileExt): boolean;
/**
 * 收集取樣中出現過的命名慣例並去重：中綴 pattern 慣例依 EnumTestFilePattern 宣告序、
 * 測試設定檔 (Test Config) 依 EnumTestFileConfig 宣告序，兩類前後分段排列；
 * 多種慣例並存時全部回傳，交由呼叫端自行裁決。
 */
export declare function resolveTestFilePatterns(parsed: readonly ITestFileNaming[]): ITestFileNaming['pattern'][];
/**
 * 取樣中若存在 .ts 一律優先採用；其餘候選依出現次數最多者判定，
 * 次數相同才依 WS_PKG_FILE_EXT_PRIORITY 序裁決，未知副檔名排最後。
 */
export declare function resolveFileExt(exts: readonly IFileExt[]): IFileExt | null;
