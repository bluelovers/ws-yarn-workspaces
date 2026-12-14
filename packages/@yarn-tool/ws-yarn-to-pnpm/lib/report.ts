import { relative as relativePath } from 'node:path';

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
 * 單邊顯示的長度上限，過長的 script 內容截斷，避免一行撐爆報告
 */
const SIDE_LIMIT = 60;

/**
 * 處置說明的長度上限；說明本身就要給出做法，因此給足長度不輕易截斷
 */
const MESSAGE_LIMIT = 160;

/**
 * 將多行片段收斂成單行並截斷到顯示上限
 *
 * @param text - 片段文字
 * @param limit - 顯示上限
 * @returns 單行文字
 */
function singleLine(text: string, limit: number): string
{
	const flat = text.replace(/\s+/g, ' ').trim();

	return flat.length > limit ? `${flat.slice(0, limit - 3)}...` : flat;
}

/**
 * 取相對於 workspace 根目錄的路徑，避免報告充斥重複的完整路徑
 *
 * @param root - workspace 根目錄
 * @param file - 檔案路徑
 * @returns 相對路徑
 */
function toRelativePath(root: string, file: string): string
{
	return relativePath(root, file).replace(/\\/g, '/') || '.';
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
 * 依檔案分組輸出發現：檔案路徑頂格當作模組標頭，模組之間以空行分隔
 *
 * @param lines - 輸出緩衝
 * @param root - workspace 根目錄，用於換算相對路徑
 * @param findings - 發現清單
 */
function appendFindings(lines: string[], root: string, findings: readonly IConversionFinding[]): void
{
	let currentFile: string | undefined;

	for (const finding of findings)
	{
		if (finding.file !== currentFile)
		{
			if (currentFile !== undefined)
			{
				lines.push('');
			}

			currentFile = finding.file;
			lines.push(toRelativePath(root, finding.file));
		}

		lines.push(`  ${finding.location}`);

		/**
		 * 自動改寫直接呈現改寫前後，規則識別只留在 JSON 報告；
		 * 人工待辦先給出原文再給處置說明
		 */
		if (finding.disposition === EnumConversionDisposition.AUTO)
		{
			const after = finding.after === undefined ? '(removed)' : singleLine(finding.after, SIDE_LIMIT);

			lines.push(`    ${singleLine(finding.before, SIDE_LIMIT)} -> ${after}`);
		}
		else
		{
			if (finding.before !== '')
			{
				lines.push(`    ${singleLine(finding.before, SIDE_LIMIT)}`);
			}

			lines.push(`    ! ${singleLine(finding.message, MESSAGE_LIMIT)}`);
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
	const { auto: autoFindings, manual: manualFindings } = partitionFindings(plan);

	const lines: string[] = [
		'yarn -> pnpm conversion',
		`root: ${plan.root}`,
		`mode: ${options.applied ? 'applied' : 'dry-run'}`,
		'',
		`auto-converted (${autoFindings.length})`,
	];

	if (autoFindings.length > 0)
	{
		lines.push('');
		appendFindings(lines, plan.root, autoFindings);
	}

	lines.push('');
	lines.push(`needs manual review (${manualFindings.length})`);

	if (manualFindings.length > 0)
	{
		lines.push('');
		appendFindings(lines, plan.root, manualFindings);
	}

	lines.push('');
	lines.push(
		`summary: ${autoFindings.length} auto, ${manualFindings.length} manual, `
		+ `${options.written.length} written, `
		+ `${plan.files.filter((file) => file.changed).length} changed`,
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
