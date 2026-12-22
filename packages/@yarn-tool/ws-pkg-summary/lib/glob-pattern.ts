import {
	EnumFileExt,
	EnumLangFileExt,
	EnumTestFileConfig,
	EnumTestFilePattern,
	WS_PKG_FILE_EXT_OTHER,
	WS_PKG_FILE_EXT_PRIORITY,
	WS_PKG_LANG_PROJECT_FILES,
} from './const';
import { IFileGlobPatterns } from './types';

/**
 * 組出以大括號展開副檔名的 glob 式（如 `{ts,js}` 展開），比對值與後綴由呼叫端給定。
 */
function buildBraceGlobPattern(values: readonly string[], suffix: string): string
{
	return `**/*.{${values.join(',')}}${suffix}`;
}

/**
 * 組出同時涵蓋所有 pattern 慣例的單一 glob 式，比對值一律取自 EnumTestFilePattern。
 */
export function buildTestFileGlobPattern(): string
{
	return buildBraceGlobPattern(Object.values(EnumTestFilePattern), '.*');
}

/**
 * 組出涵蓋所有測試設定檔 (Test Config) 的 glob 式清單：此類檔案以完整 basename 命中
 * （如 playwright.config.ts），不具中綴 pattern，故不併入 buildTestFileGlobPattern 的大括號式；
 * 逐一以任意目錄前綴搭配 basename 展開，不依賴單元素大括號的展開行為。
 */
export function buildTestConfigFileGlobPatterns(): string[]
{
	return Object.values(EnumTestFileConfig).map(config => `**/${config}.*`);
}

/**
 * 組出涵蓋所有候選副檔名的原始碼 glob 式，候選集合取自 WS_PKG_FILE_EXT_PRIORITY（單一來源）。
 */
export function buildSourceFileGlobPattern(): string
{
	return buildBraceGlobPattern(WS_PKG_FILE_EXT_PRIORITY.map(ext => ext.slice(1)), '');
}

/**
 * 組出測試檔的取樣式組：純 .ts 段以 pattern 慣例搭配 .ts 後綴，
 * 其餘段沿用完整式、加上測試設定檔 (Test Config) 式並負向排除純 .ts；
 * 宣告檔 (.d.ts) 不匹配該負向式，因此保留於其餘段。
 */
export function buildTestFileGlobPatterns(): IFileGlobPatterns
{
	const ts = buildBraceGlobPattern(
		Object.values(EnumTestFilePattern),
		`.${EnumFileExt.ts.slice(1)}`,
	);

	return {
		ts,
		other: [buildTestFileGlobPattern(), ...buildTestConfigFileGlobPatterns(), `!${ts}`],
	};
}

/**
 * 組出原始碼的取樣式組：其餘段直接列舉除純 .ts 外的已知副檔名（含宣告檔 .d.ts）；
 * 不以負向式切分是因為純 .ts 的式連宣告檔一併命中，
 * 負向排除會把宣告檔一併推出其餘段。
 */
export function buildSourceFileGlobPatterns(): IFileGlobPatterns
{
	return {
		ts: `**/*${EnumFileExt.ts}`,
		other: [buildBraceGlobPattern(WS_PKG_FILE_EXT_OTHER.map(ext => ext.slice(1)), '')],
	};
}

/**
 * 組出涵蓋所有一般語言副檔名的單一 glob 式，
 * 候選集合取自 EnumLangFileExt（單一來源）。
 */
export function buildLangFileGlobPattern(): string
{
	return buildBraceGlobPattern(Object.values(EnumLangFileExt).map(ext => ext.slice(1)), '');
}

/**
 * 組出 languages 取樣的 glob 式清單：語言副檔名式，加上語言專案設定檔 (Project Config)
 * 逐一展開的完整 basename 式（如 pyproject.toml），候選皆取自 WS_PKG_LANG_PROJECT_FILES。
 */
export function buildLangFileGlobPatterns(): string[]
{
	return [
		buildLangFileGlobPattern(),
		...Object.keys(WS_PKG_LANG_PROJECT_FILES).map(file => `**/${file}`),
	];
}
