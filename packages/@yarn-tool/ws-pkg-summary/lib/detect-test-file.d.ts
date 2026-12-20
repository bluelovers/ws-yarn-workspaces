import { Entry } from 'fast-glob';
import { ITSRecordWithNullFrom } from 'ts-type';
export declare function arrayfromAsync<T>(asyncIterable: AsyncIterable<T>): Promise<T[]>;
/**
 * 測試檔名 pattern 慣例的有限集合 (Enum)，同時是 glob 比對式與分類判定的單一來源 (SSoT)；宣告順序即為結果陣列的排列序。
 */
export declare enum EnumTestFilePattern {
    /** a.test.ts */
    test = "test",
    /** a.spec.ts */
    spec = "spec",
    /** a.node-test.ts */
    nodeTest = "node-test",
    /** a.node-spec.ts */
    nodeSpec = "node-spec",
    /** a.test-d.ts */
    testD = "test-d"
}
/**
 * 單一 pkg 單次取樣的檔案數量上限（測試檔與原始碼共用）；
 * 樣本過大只會增加 I/O 與雜訊，20 筆已足夠判定命名慣例。
 */
export declare const WS_PKG_FILE_SEARCH_LIMIT = 20;
/**
 * 取樣搜尋條件預期的副檔名 (Extension) 集合 (Enum)；
 * 宣告序即為候選副檔名的裁決序（.ts 最優先），
 * 宣告檔 (Declaration) 形式列於末尾、歸入其餘段取樣而不參與裁決。
 */
export declare enum EnumFileExt {
    ts = ".ts",
    mts = ".mts",
    cts = ".cts",
    tsx = ".tsx",
    js = ".js",
    mjs = ".mjs",
    cjs = ".cjs",
    /**
     * 宣告檔形式；同 basename 存在語言副檔名原始檔時即為編譯產物
     */
    dTs = ".d.ts"
}
/**
 * 副檔名 (Extension)：搜尋條件預期者收斂為 EnumFileExt 以保留自動完成提示，
 * 未知副檔名則維持任意 string。
 */
type IFileExt = EnumFileExt | (string & {});
/**
 * 檔名解析結果的共同組成。
 */
interface IFileNameParts {
    /**
     * 副檔名（含前導點，如 .ts；宣告檔為 .d.ts）
     */
    ext: IFileExt;
}
/**
 * 單筆取樣：glob 命中 (Entry) 與其解析結果。
 */
interface IFileSample<T> {
    entry: Entry;
    value: T;
}
/**
 * 單一測試檔拆解出的命名組成。
 */
interface ITestFileNaming extends IFileNameParts {
    /**
     * 檔名中綴 (Infix) 對應的 pattern 慣例
     */
    pattern: EnumTestFilePattern;
}
export interface IWsPkgSourceFileDetectResult extends ITSRecordWithNullFrom<IFileNameParts> {
    /**
     * 是否存在原始檔
     */
    exists: boolean;
    /**
     * 命中的原始檔相對路徑（相對於該次取樣根目錄，最多 WS_PKG_FILE_SEARCH_LIMIT 筆）
     */
    files: string[];
}
export interface IWsPkgTestFileDetectResult extends IWsPkgSourceFileDetectResult {
    /**
     * 取樣中偵測到的檔名 pattern 慣例（依 EnumTestFilePattern 宣告序去重排列），無測試檔時為空陣列
     */
    patterns: EnumTestFilePattern[];
}
export interface IWsPkgTestFileDetectPkgResult {
    /**
     * 該次取樣所屬的套件根目錄 (Package Root)
     */
    pkgRoot: string;
    /**
     * 該 pkg 的 package.json name，由套件清單 (Package List) 提供；
     * 未判定到子套件而走單一目錄取樣時為 null
     */
    name: string | null;
    /**
     * 測試檔偵測結果
     */
    test: IWsPkgTestFileDetectResult;
    /**
     * 原始碼偵測結果
     */
    source: IWsPkgSourceFileDetectResult;
}
/**
 * 取樣用 glob 式組 (Glob Pattern Set)：純 .ts 段與其餘段分開宣告，
 * 使取樣得以先掃純 .ts、之後才掃其餘；宣告檔 (.d.ts) 屬其餘段。
 */
export interface IFileGlobPatterns {
    /**
     * 僅命中純 .ts 的式；取樣優先段與接力段使用，
     * 命中的宣告檔由呼叫端跳過
     */
    ts: string;
    /**
     * 其餘段式：涵蓋完整式扣除純 .ts 後的所有命中，宣告檔 .d.ts 在內
     */
    other: string[];
}
/**
 * 組出同時涵蓋所有 pattern 慣例的單一 glob 式，比對值一律取自 EnumTestFilePattern。
 */
export declare function buildTestFileGlobPattern(): string;
/**
 * 組出涵蓋所有候選副檔名的原始碼 glob 式，候選集合取自 WS_PKG_FILE_EXT_PRIORITY（單一來源）。
 */
export declare function buildSourceFileGlobPattern(): string;
/**
 * 拆解檔名片段並取副檔名（含前導點），無延伸段時 ext 為 null；
 * 宣告檔的 .d 與語言副檔名合併為單一副檔名（如 index.d.ts → .d.ts）。
 */
export declare function splitFileName(name: string): {
    segments: string[];
    ext: IFileExt | null;
};
/**
 * 拆解測試檔名為 pattern 慣例與副檔名；
 * 檔名須具備 名稱.中綴.副檔名 三段且中綴屬已知慣例，否則回傳 null。
 */
export declare function parseTestFileName(entry: Entry): ITestFileNaming | null;
/**
 * 判斷是否為編譯產物 (Build Artifact)：
 * 宣告檔 (Declaration)（ext 形如 .d.ts）僅在同目錄存在同語言副檔名原始檔（index.ts）時排除；
 * 其餘檔案在同 basename 存在優先序更高的原始檔副檔名時排除
 * （如 options.spec.ts 存在時的 options.spec.js）。
 * 最高優先序（.ts）與未知副檔名永遠視為原始檔，不發起檔案系統檢查。
 */
export declare function isCompiledArtifact(root: string, entry: Entry, ext: IFileExt): boolean;
/**
 * 收集取樣中出現過的 pattern 慣例並依 EnumTestFilePattern 宣告序去重排列；
 * 多種慣例並存時全部回傳，交由呼叫端自行裁決。
 */
export declare function resolveTestFilePatterns(parsed: readonly ITestFileNaming[]): EnumTestFilePattern[];
/**
 * 取樣中若存在 .ts 一律優先採用；其餘候選依出現次數最多者判定，
 * 次數相同才依 WS_PKG_FILE_EXT_PRIORITY 序裁決，未知副檔名排最後。
 */
export declare function resolveFileExt(exts: readonly IFileExt[]): IFileExt | null;
/**
 * 串流取樣：依純 .ts 段與其餘段的式逐筆解析並收集前 limit 筆有效命中，取滿即中止串流，避免掃描整個目錄樹。
 *
 * 取樣依序推進三個階段：genTs 先取 WS_PKG_FILE_TS_FIRST_LIMIT 筆 .ts 樣本；
 * genOther 與 genTs 輪流各取一筆直到 stop()；最後由 genTs 接力至延伸上限。
 */
export declare function collectFileSamplesGenerator<T extends IFileNameParts>(root: string, patterns: IFileGlobPatterns, ignore: readonly string[], limit: number, parse: (entry: Entry) => T | null): AsyncGenerator<IFileSample<T>, void, unknown>;
/**
 * 串流取樣：依純 .ts 段與其餘段的式逐筆解析並收集前 limit 筆有效命中，取滿即中止串流，避免掃描整個目錄樹。
 */
export declare function collectFileSamples<T extends IFileNameParts>(root: string, patterns: IFileGlobPatterns, ignore: readonly string[], limit: number, parse: (entry: Entry) => T | null): Promise<IFileSample<T>[]>;
/**
 * 於指定套件根目錄 (Package Root) 取樣並判定測試檔命名慣例與是否存在。
 */
export declare function detectTestFileAt(root: string, limit: number): Promise<IWsPkgTestFileDetectResult>;
/**
 * 於指定套件根目錄 (Package Root) 取樣原始碼副檔名與檔案清單，判定邏輯與測試檔相同。
 */
export declare function detectSourceFileAt(root: string, limit: number): Promise<IWsPkgSourceFileDetectResult>;
/**
 * 偵測指定路徑所屬套件群組的測試檔（pattern 慣例、是否存在、檔案清單）
 * 與原始碼（副檔名、是否存在、檔案清單）。
 *
 * findRootLazy 與 wsPkgListable 判定出子套件時逐 pkg 獨立取樣並各回傳一筆結果；
 * 未判定到子套件時退回單一目錄取樣，不區分 pkg（回傳單一元素陣列）。
 */
export declare function detectWsPkgTestFile(cwd: string, limit?: number): Promise<IWsPkgTestFileDetectPkgResult[]>;
export {};
