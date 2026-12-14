import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { globSync } from 'fast-glob';
import { join } from 'upath2';
import { PackageJsonLoader } from 'npm-package-json-loader';
import { writePackageJSONSync } from '@yarn-tool/write-package-json';
import { wsPkgListable } from 'ws-pkg-list/lib/listable';
import {
	EnumConversionKind,
	IConversionInput,
	IJsonConversionKind,
} from './types';

/**
 * 檔案系統存取介面，測試時可替換成記憶體實作
 */
export interface IConversionIO
{
	/** 檔案是否存在 */
	exists(file: string): boolean;
	/** 讀取純文字檔案內容 */
	readFile(file: string): string;
	/** 寫入純文字檔案 */
	writeFile(file: string, content: string): void;
	/** 寫入 JSON 設定檔，縮排與檔尾換行交給 writePackageJSONSync */
	writeJson(file: string, data: unknown): void;
}

/**
 * 以 node:fs 與 writePackageJSONSync 實作的預設存取介面
 */
export const nodeConversionIO: IConversionIO = {
	exists: (file) => existsSync(file),
	readFile: (file) => readFileSync(file, 'utf8'),
	writeFile: (file, content) =>
	{
		writeFileSync(file, content, 'utf8');
	},
	writeJson: (file, data) =>
	{
		writePackageJSONSync(file, data);
	},
};

/**
 * CI 工作流程的搜尋模式
 */
export const WORKFLOW_GLOB = '.github/workflows/**/*.{yml,yaml}';

/**
 * 收集 workspace 內的轉換目標：根目錄設定、workspace 成員與 CI 工作流程。
 * JSON 設定檔以 PackageJsonLoader 讀成資料，工作流程保留原始字串
 *
 * @param root - workspace 根目錄
 * @param io - 檔案系統存取
 * @param hasWorkspace - 根目錄是否為 workspace
 * @returns 待轉換的檔案內容
 */
export function collectConversionInputs(
	root: string,
	io: IConversionIO,
	hasWorkspace: boolean,
): IConversionInput[]
{
	const inputs: IConversionInput[] = [];
	const seen = new Set<string>();

	/**
	 * 以標準化後的路徑去重，避免根目錄 package.json 被 workspace 清單重複列入
	 */
	const isDuplicate = (file: string): boolean =>
	{
		const key = file.replace(/\\/g, '/');

		if (seen.has(key) || !io.exists(file))
		{
			return true;
		}

		seen.add(key);

		return false;
	};

	const collectJson = (file: string, kind: IJsonConversionKind): void =>
	{
		if (isDuplicate(file))
		{
			return;
		}

		/**
		 * 解析失敗以 parseError 帶給分析器回報，不讓單一檔案中斷整批收集
		 */
		try
		{
			inputs.push({ kind, file, data: new PackageJsonLoader(file).data });
		}
		catch (error)
		{
			inputs.push({ kind, file, data: undefined, parseError: (error as Error).message });
		}
	};

	const collectText = (file: string, kind: EnumConversionKind.WORKFLOW): void =>
	{
		if (isDuplicate(file))
		{
			return;
		}

		inputs.push({ kind, file, content: io.readFile(file) });
	};

	collectJson(join(root, EnumConversionKind.PACKAGE_JSON), EnumConversionKind.PACKAGE_JSON);
	collectJson(join(root, EnumConversionKind.LERNA_JSON), EnumConversionKind.LERNA_JSON);

	if (hasWorkspace)
	{
		for (const row of wsPkgListable(root))
		{
			collectJson(row.manifestLocation, EnumConversionKind.PACKAGE_JSON);
		}
	}

	for (const entry of globSync(WORKFLOW_GLOB, { cwd: root, onlyFiles: true }))
	{
		collectText(join(root, entry), EnumConversionKind.WORKFLOW);
	}

	return inputs;
}
