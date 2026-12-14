import {
	EnumConversionDisposition,
	IConversionFinding,
	IConversionPlan,
} from './types';
import {
	listConversionFindings,
} from './plan';

/**
 * 報告格式化選項
 */
export interface IFormatConversionOptions
{
	/** 是否已寫入檔案 */
	applied: boolean;
	/** 寫入的檔案清單 */
	written: readonly string[];
}

/**
 * 將多行片段收斂成單行，避免 script 內容把報告撐成數段
 *
 * @param text - 片段文字
 * @returns 單行文字
 */
function singleLine(text: string): string
{
	return text.replace(/\s+/g, ' ').trim();
}

/**
 * 依檔案分組輸出發現，同一檔案只標示一次路徑
 *
 * @param lines - 輸出緩衝
 * @param findings - 發現清單
 */
function appendFindings(lines: string[], findings: readonly IConversionFinding[]): void
{
	let currentFile: string | undefined;

	for (const finding of findings)
	{
		if (finding.file !== currentFile)
		{
			currentFile = finding.file;
			lines.push(`  ${finding.file}`);
		}

		lines.push(`    [${finding.location}] ${finding.message}`);

		if (finding.after !== undefined)
		{
			lines.push(`      ${singleLine(finding.before)} -> ${singleLine(finding.after)}`);
		}
		else if (finding.before !== '')
		{
			lines.push(`      before: ${singleLine(finding.before)}`);
		}
	}
}

/**
 * 依處置方式把發現分成兩組，文字與 JSON 報告共用同一份分組
 *
 * @param plan - 轉換計畫
 * @returns 自動改寫與人工待辦兩組發現
 */
function partitionFindings(plan: IConversionPlan): { auto: IConversionFinding[]; manual: IConversionFinding[]; }
{
	const findings = listConversionFindings(plan);

	return {
		auto: findings.filter((finding) => finding.disposition === EnumConversionDisposition.AUTO),
		manual: findings.filter((finding) => finding.disposition === EnumConversionDisposition.MANUAL),
	};
}

/**
 * 產生文字報告：安全改寫與人工待辦分段列出
 *
 * @param plan - 轉換計畫
 * @param options - 報告格式化選項
 * @returns 報告文字
 */
export function formatConversionReport(plan: IConversionPlan, options: IFormatConversionOptions): string
{
	const { auto: autoFindings, manual: manualFindings } = partitionFindings(plan);

	const lines: string[] = [
		`yarn -> pnpm conversion (${plan.root})`,
		`mode: ${options.applied ? 'applied' : 'dry-run'}`,
		'',
		`auto-converted (${autoFindings.length})`,
	];

	appendFindings(lines, autoFindings);

	lines.push('');
	lines.push(`needs manual review (${manualFindings.length})`);
	appendFindings(lines, manualFindings);

	lines.push('');
	lines.push(
		`summary: ${autoFindings.length} auto, ${manualFindings.length} manual, `
		+ `${options.written.length} file(s) written, `
		+ `${plan.files.filter((file) => file.changed).length} file(s) changed`,
	);

	return lines.join('\n');
}

/**
 * 產生 JSON 報告，供腳本後續處理
 *
 * @param plan - 轉換計畫
 * @param options - 報告格式化選項
 * @returns JSON 文字
 */
export function formatConversionJson(plan: IConversionPlan, options: IFormatConversionOptions): string
{
	const { auto, manual } = partitionFindings(plan);

	return JSON.stringify({
		root: plan.root,
		applied: options.applied,
		written: options.written,
		auto: auto.length,
		manual: manual.length,
		files: plan.files.map((file) => ({
			kind: file.kind,
			file: file.file,
			changed: file.changed,
			findings: file.findings,
		})),
	}, null, 2);
}
