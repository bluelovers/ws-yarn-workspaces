import {
	EnumConversionDisposition,
	IConversionFinding,
	IConversionPlan,
} from './types';
import {
	countConversionFindings,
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
			lines.push(`      ${singleLine(finding.before ?? '')} -> ${singleLine(finding.after)}`);
		}
		else if (finding.before !== undefined && finding.before !== '')
		{
			lines.push(`      before: ${singleLine(finding.before)}`);
		}
	}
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
	const findings = listConversionFindings(plan);
	const autoFindings = findings.filter((finding) => finding.disposition === EnumConversionDisposition.AUTO);
	const manualFindings = findings.filter((finding) => finding.disposition === EnumConversionDisposition.MANUAL);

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
	return JSON.stringify({
		root: plan.root,
		applied: options.applied,
		written: options.written,
		auto: countConversionFindings(plan, EnumConversionDisposition.AUTO),
		manual: countConversionFindings(plan, EnumConversionDisposition.MANUAL),
		files: plan.files.map((file) => ({
			kind: file.kind,
			file: file.file,
			changed: file.changed,
			findings: file.findings,
		})),
	}, null, 2);
}
