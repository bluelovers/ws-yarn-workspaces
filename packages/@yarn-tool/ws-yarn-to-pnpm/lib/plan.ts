import {
	EnumConversionDisposition,
	EnumConversionKind,
	IConversionFinding,
	IConversionInput,
	IConversionPlan,
	IConvertedFile,
} from './types';
import {
	analyzeLernaJson,
	analyzePackageJson,
	analyzeWorkflowText,
} from './analyze';

/**
 * 依輸入種類分派給對應的轉換器
 *
 * @param input - 待轉換的檔案內容
 * @returns 轉換結果
 */
function convertInput(input: IConversionInput): IConvertedFile
{
	if (input.kind === EnumConversionKind.WORKFLOW)
	{
		return analyzeWorkflowText(input);
	}

	return input.kind === EnumConversionKind.LERNA_JSON
		? analyzeLernaJson(input)
		: analyzePackageJson(input);
}

/**
 * 依輸入內容建立轉換計畫，純計算不碰檔案系統
 *
 * @param root - workspace 根目錄
 * @param inputs - 待轉換的檔案內容
 * @returns 轉換計畫
 */
export function buildConversionPlan(root: string, inputs: readonly IConversionInput[]): IConversionPlan
{
	return {
		root,
		files: inputs.map(convertInput),
	};
}

/**
 * 攤平計畫中的所有發現
 *
 * @param plan - 轉換計畫
 * @returns 發現清單
 */
export function listConversionFindings(plan: IConversionPlan): IConversionFinding[]
{
	return plan.files.flatMap((file) => file.findings);
}

/**
 * 依處置方式統計發現
 *
 * @param plan - 轉換計畫
 * @param disposition - 處置方式
 * @returns 數量
 */
export function countConversionFindings(plan: IConversionPlan, disposition: EnumConversionDisposition): number
{
	return plan.files.reduce(
		(total, file) => total + file.findings.filter((finding) => finding.disposition === disposition).length,
		0,
	);
}
