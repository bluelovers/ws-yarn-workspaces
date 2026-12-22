/**
 * 測試檔名 pattern 慣例的有限集合 (Enum)，同時是 glob 比對式與分類判定的單一來源 (SSoT)；宣告順序即為結果陣列的排列序。
 */
export enum EnumTestFilePattern
{
	/** a.test.ts */
	test = 'test',
	/** a.spec.ts */
	spec = 'spec',
	/** a.node-test.ts */
	nodeTest = 'node-test',
	/** a.node-spec.ts */
	nodeSpec = 'node-spec',
	/** a.test-d.ts */
	testD = 'test-d',
}

/**
 * 測試設定檔 (Test Config) 的完整 basename 集合 (Enum)：
 * 此類檔案不以中綴 (Infix) 命名，卻屬測試相關檔案而納入測試檔偵測；
 * 宣告序即為偵測結果的排列序，同時是 glob 比對式與分類判定的單一來源 (SSoT)。
 */
export enum EnumTestFileConfig
{
	/** playwright.config.ts */
	playwrightConfig = 'playwright.config',
}

/**
 * 單一 pkg 單次取樣的檔案數量上限（測試檔與原始碼共用）；
 * 樣本過大只會增加 I/O 與雜訊，20 筆已足夠判定命名慣例。
 */
export const WS_PKG_FILE_SEARCH_LIMIT = 20;

/**
 * 取樣搜尋條件預期的副檔名 (Extension) 集合 (Enum)；
 * 宣告序即為候選副檔名的裁決序（.ts 最優先），
 * 宣告檔 (Declaration) 形式列於末尾、歸入其餘段取樣而不參與裁決。
 */
export enum EnumFileExt
{
	ts = '.ts',
	mts = '.mts',
	cts = '.cts',
	tsx = '.tsx',
	js = '.js',
	mjs = '.mjs',
	cjs = '.cjs',
	/**
	 * 宣告檔形式；同 basename 存在語言副檔名原始檔時即為編譯產物
	 */
	dTs = '.d.ts',
}

/**
 * 副檔名 (Extension) 優先序：出現次數相同時的裁決序，未知副檔名排最後；
 * 取自 EnumFileExt 宣告序，宣告檔形式不列入候選。
 */
export const WS_PKG_FILE_EXT_PRIORITY: readonly string[] = Object.values(EnumFileExt)
	.filter(ext => ext !== EnumFileExt.dTs);

/**
 * 其餘段列舉的副檔名：EnumFileExt 扣除純 .ts，宣告檔 .d.ts 隨之納入其餘段。
 */
export const WS_PKG_FILE_EXT_OTHER: readonly string[] = Object.values(EnumFileExt)
	.filter(ext => ext !== EnumFileExt.ts);

/**
 * 第一階段 .ts 優先取樣的筆數上限；先取得足夠的 .ts 樣本再交棒其餘段。
 */
export const WS_PKG_FILE_TS_FIRST_LIMIT = 5;

/**
 * 一般常見的語言／腳本副檔名 (Enum)：用於偵測非 JS/TS 的其他語言；
 * 宣告序即為偵測結果的排列序，同時是 glob 比對式的單一來源 (SSoT)。
 */
export enum EnumLangFileExt
{
	py = '.py',
	rs = '.rs',
	ps1 = '.ps1',
	bat = '.bat',
	cmd = '.cmd',
	php = '.php',
	rb = '.rb',
	sh = '.sh',
	pl = '.pl',
	lua = '.lua',
	go = '.go',
	java = '.java',
	c = '.c',
	h = '.h',
	cpp = '.cpp',
	cs = '.cs',
	swift = '.swift',
	kt = '.kt',
	scala = '.scala',
	dart = '.dart',
	hs = '.hs',
	ex = '.ex',
	sql = '.sql',
	r = '.r',
	m = '.m',
}

/**
 * 語言專案設定檔 (Project Config) → 所屬語言副檔名 (EnumLangFileExt) 的對照：
 * 此類檔案不以語言副檔名命名，卻是該語言專案的識別檔，納入 languages 偵測後
 * 歸入所屬語言分組；鍵為完整 basename、值為所屬語言，
 * 同時是 glob 比對式與分組歸屬的單一來源 (SSoT)。
 */
export const WS_PKG_LANG_PROJECT_FILES: Readonly<Record<string, EnumLangFileExt>> = {
	'pyproject.toml': EnumLangFileExt.py,
};

/**
 * 兩類取樣皆排除 node_modules，避免相依套件的檔案污染該 pkg 的判定。
 */
export const WS_PKG_FILE_IGNORE_NODE_MODULES = ['**/node_modules/**'];

/**
 * 原始碼取樣排除的路徑：測試目錄、設定檔與建置產物，使取樣只反映套件自有原始碼。
 * 宣告檔不在 glob 階段排除，交由 isCompiledArtifact 判定。
 */
export const WS_PKG_SOURCE_FILE_IGNORE = [
	'**/__root*',
	'**/__root*/**',
	'**/test/**',
	'**/__test__/**',
	'**/tests/**',
	'**/__tests__/**',
	'**/*.config.*',
	'**/*rc.*',
	'**/dist/**',
	'**/out/**',
	'**/output/**',
	'**/coverage/**',
];
