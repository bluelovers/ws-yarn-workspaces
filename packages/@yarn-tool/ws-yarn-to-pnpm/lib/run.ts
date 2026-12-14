import { findRootLazy } from '@yarn-tool/find-root';
import {
	EnumConversionKind,
	IConversionInput,
	IConversionPlan,
} from './types';
import {
	buildConversionPlan,
} from './plan';
import {
	IConversionIO,
	collectConversionInputs,
	nodeConversionIO,
} from './io';

/**
 * 收集轉換目標的函式
 */
type IConversionCollector = (root: string, io: IConversionIO, hasWorkspace: boolean) => IConversionInput[];

/**
 * 轉換執行選項
 */
export interface IRunConversionOptions
{
	/** 起始目錄，預設為目前目錄 */
	cwd?: string;
	/** 是否寫入安全改寫，預設只回報 */
	write?: boolean;
	/** 檔案系統存取，測試時可替換 */
	io?: IConversionIO;
	/** 目標收集方式，測試時可替換 */
	collect?: IConversionCollector;
}

/**
 * 轉換執行結果
 */
export interface IRunConversionResult
{
	/** 轉換計畫 */
	plan: IConversionPlan;
	/** 寫入的檔案清單，未寫入時為空 */
	written: string[];
	/** workspace 根目錄 */
	root: string;
}

/**
 * 執行一次轉換：收集目標 → 建立計畫 → 依選項寫入
 *
 * @param options - 執行選項
 * @returns 執行結果
 */
export function runConversion(options: IRunConversionOptions = {}): IRunConversionResult
{
	const io = options.io ?? nodeConversionIO;
	const collect = options.collect ?? collectConversionInputs;

	const rootData = findRootLazy({ cwd: options.cwd ?? process.cwd() });
	const root = rootData.root;

	const plan = buildConversionPlan(root, collect(root, io, rootData.hasWorkspace));

	/**
	 * 只寫入有安全改寫的檔案；人工待辦一律不落盤，交由使用者判斷
	 */
	const written: string[] = [];

	if (options.write)
	{
		for (const file of plan.files)
		{
			if (!file.changed)
			{
				continue;
			}

			if (file.kind === EnumConversionKind.WORKFLOW)
			{
				io.writeFile(file.file, file.content);
			}
			else
			{
				io.writeJson(file.file, file.data);
			}

			written.push(file.file);
		}
	}

	return { plan, written, root };
}
