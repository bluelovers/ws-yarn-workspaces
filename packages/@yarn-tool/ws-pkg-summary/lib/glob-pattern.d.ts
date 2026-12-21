import { IFileGlobPatterns } from './types';
/**
 * 組出同時涵蓋所有 pattern 慣例的單一 glob 式，比對值一律取自 EnumTestFilePattern。
 */
export declare function buildTestFileGlobPattern(): string;
/**
 * 組出涵蓋所有候選副檔名的原始碼 glob 式，候選集合取自 WS_PKG_FILE_EXT_PRIORITY（單一來源）。
 */
export declare function buildSourceFileGlobPattern(): string;
/**
 * 組出測試檔的取樣式組：純 .ts 段以 pattern 慣例搭配 .ts 後綴，
 * 其餘段沿用完整式並負向排除純 .ts；宣告檔 (.d.ts) 不匹配該負向式，
 * 因此保留於其餘段。
 */
export declare function buildTestFileGlobPatterns(): IFileGlobPatterns;
/**
 * 組出原始碼的取樣式組：其餘段直接列舉除純 .ts 外的已知副檔名（含宣告檔 .d.ts）；
 * 不以負向式切分是因為純 .ts 的式連宣告檔一併命中，
 * 負向排除會把宣告檔一併推出其餘段。
 */
export declare function buildSourceFileGlobPatterns(): IFileGlobPatterns;
/**
 * 組出涵蓋所有一般語言副檔名的單一 glob 式，
 * 候選集合取自 EnumLangFileExt（單一來源）。
 */
export declare function buildLangFileGlobPattern(): string;
