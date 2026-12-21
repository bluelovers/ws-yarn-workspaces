import type { IFindRootReturnType } from '@yarn-tool/find-root';
import { Entry } from 'fast-glob';
import { ITSRecordWithNullFrom } from 'ts-type';
import { EnumFileExt, EnumTestFilePattern } from './const';

/**
 * 副檔名 (Extension)：搜尋條件預期者收斂為 EnumFileExt 以保留自動完成提示，
 * 未知副檔名則維持任意 string。
 */
export type IFileExt = EnumFileExt | (string & {});

/**
 * 檔名解析結果的共同組成。
 */
export interface IFileNameParts
{
	/**
	 * 副檔名（含前導點，如 .ts；宣告檔為 .d.ts）
	 */
	ext: IFileExt;
}

/**
 * 單筆取樣：glob 命中 (Entry) 與其解析結果。
 */
export interface IFileSample<T>
{
	entry: Entry;
	value: T;
}

/**
 * 自取樣串流拉取單筆的結果。
 */
export interface IPullSampleResult<T>
{
	/**
	 * 有效樣本；串流已耗盡，或 stop() 命中而無樣本時為 null
	 */
	sample: IFileSample<T> | null;
	/**
	 * 串流是否已耗盡
	 */
	done: boolean;
}

/**
 * 單一測試檔拆解出的命名組成。
 */
export interface ITestFileNaming extends IFileNameParts
{
	/**
	 * 檔名中綴 (Infix) 對應的 pattern 慣例
	 */
	pattern: EnumTestFilePattern;
}

export interface IWsPkgSourceFileDetectResult extends ITSRecordWithNullFrom<IFileNameParts>
{
	/**
	 * 是否存在原始檔
	 */
	exists: boolean;
	/**
	 * 命中的原始檔相對路徑（相對於該次取樣根目錄，最多 WS_PKG_FILE_SEARCH_LIMIT 筆）
	 */
	files: string[];
}

export interface IWsPkgTestFileDetectResult extends IWsPkgSourceFileDetectResult
{
	/**
	 * 取樣中偵測到的檔名 pattern 慣例（依 EnumTestFilePattern 宣告序去重排列），無測試檔時為空陣列
	 */
	patterns: EnumTestFilePattern[];
}

export interface IWsPkgTestFileDetectPkgResult
{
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
	 * 該 pkg 的 package.json 路徑 (Manifest Location)，由套件清單 (Package List) 提供；
	 * 未判定到子套件而走單一目錄取樣時為 null
	 */
	manifestLocation: string | null;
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
 * 偵測回傳：輸入路徑、根目錄解析結果與逐 pkg 偵測結果。
 */
export interface IWsPkgSummaryDetectResult
{
	/**
	 * 本次取樣的輸入路徑 (Cwd)
	 */
	cwd: string;
	/**
	 * findRootLazy 解析出的根目錄資料；向上找不到可辨識的根目錄時為 null
	 */
	rootData: IFindRootReturnType | null;
	/**
	 * 逐 pkg 的偵測結果
	 */
	results: IWsPkgTestFileDetectPkgResult[];
}

/**
 * 取樣用 glob 式組 (Glob Pattern Set)：純 .ts 段與其餘段分開宣告，
 * 使取樣得以先掃純 .ts、之後才掃其餘；宣告檔 (.d.ts) 屬其餘段。
 */
export interface IFileGlobPatterns
{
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
 * 取樣旋鈕：樣本上限與 glob 深度，沿偵測 → 取樣逐層傳遞；
 * 新增旋鈕時擴充此型別即可，不再增加位置參數。
 */
export interface IFileSamplingOptions
{
	/**
	 * 樣本數量上限
	 */
	limit: number;
	/**
	 * glob 目錄深度上限；未設定時由 glob 採用其預設值
	 */
	deep?: number;
}

/**
 * 取樣呼叫的完整參數：取樣旋鈕加上取樣目標與解析策略。
 */
export interface ICollectFileSamplesOptions<T extends IFileNameParts> extends IFileSamplingOptions
{
	/**
	 * 取樣根目錄
	 */
	root: string;
	/**
	 * 取樣用 glob 式組
	 */
	patterns: IFileGlobPatterns;
	/**
	 * 排除的路徑
	 */
	ignore: readonly string[];
	/**
	 * 命中解析器；回傳 null 表示該筆不採計
	 */
	parse: (entry: Entry) => T | null;
}
