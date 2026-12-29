/**
 * ignore 檔案的行模型
 *
 * ignore 檔案一律以「行陣列」表示，註解與空行皆為其中的一行，
 * 讀取、編輯、保存都只對行陣列操作，藉此保證註解與空行不會遺失。
 */
import { LF, R_CRLF } from 'crlf-normalize';
import { ITSArrayListMaybeReadonly, ITSValueOrArrayMaybeReadonly } from 'ts-type';
import { _normalizeValueOrArray, _stringifyEndOfLine } from './normalize';
import { _handleValueOrArrayCore, _handleValueOrArrayToMutable } from './util';
import { array_unique_overwrite } from 'array-hyper-unique';
import { precedingPattern2 } from './filter';
import { EnumConst, IFinalizeIgnoreLinesOptions, IIgnoreFileAddOptions, IIgnoreFileOptions } from './types';
import { _handleOptionsEndCountCore, _normalizeAddOptions } from './options';
import { _omitBlankLines, dedupeIgnorePatterns } from './line-filter';
import { lineIsBlank, lineIsPattern } from './line-token';

/**
 * 處理內容為行陣列
 *
 * @param content - 檔案內容
 */
export function processToLines(content: ITSValueOrArrayMaybeReadonly<string>): string[]
{
	content = _handleValueOrArrayCore(content);

	return content.flatMap(value => _normalizeValueOrArray(typeof value === 'string' && value.length
		? value.split(R_CRLF)
		: value));
}

/**
 * 處理內容為行陣列並移除重複行（先出現者被移除）
 *
 * @param content - 檔案內容
 */
export function processToLinesDedupe(content: ITSValueOrArrayMaybeReadonly<string>): string[]
{
	return array_unique_overwrite(processToLines(content), {
		removeFromFirst: true,
	});
}

/**
 * 將行陣列還原為內容（LF 行尾）
 *
 * @param lines - 行陣列
 */
export function serializeLines(lines: ITSArrayListMaybeReadonly<string>): string
{
	return lines.join(LF)
}

/**
 * 將行陣列還原為內容，並在添加指定數量的換行
 *
 * @param lines - 行陣列
 * @param endCount - 結尾換行數量
 */
export function stringifyLines(lines: ITSArrayListMaybeReadonly<string>, options?: IIgnoreFileOptions): string
{
	_handleOptionsEndCountCore(options, {
		lines,
	})

	/**
	 * 兩側刻意不同：`startCount` 收斂（超出範圍的數字夾進範圍），
	 * `endCount` 維持回歸預設值（`_normalizeEndCount` 內建的上限）
	 */
	return _stringifyEndOfLine(options?.startCount, EnumConst.DEFAULT_START_COUNT, true) + serializeLines(lines) + _stringifyEndOfLine(options?.endCount)
}

/**
 * 將檔案抬頭 (file header) 序列化為內容片段（含結尾換行）
 *
 * 空抬頭回傳空字串，未設定抬頭的輸出因此與原實作一致
 *
 * @param lines - 抬頭行陣列
 */
export function serializeHeaderLines(lines: ITSArrayListMaybeReadonly<string>): string
{
	return lines.length ? serializeLines(lines) + LF : ''
}

/**
 * 取得所有規則行（過濾註解與空行）
 *
 * @param lines - 行陣列
 */
export function listPatternsOnly(lines: ITSArrayListMaybeReadonly<string>): string[]
{
	return lines.filter(lineIsPattern)
}

/**
 * 新增多條規則並回傳新陣列
 *
 * 只與「插入位置前方最近的一條規則」比對，相同即略過；
 * 不走訪整份行陣列去重——遠處的重複由 {@link finalizeIgnoreLines} 在輸出前處理。
 *
 * `patternsOnly` 時輸入視為規則清單：同批次的重複項先收斂成一條；
 * 省略時輸入以完整行陣列原樣併入，其註解與空行的區塊結構完整留存。
 * 主動加入的空字串一律產生空行，兩種模式皆然。
 *
 * 註解與空行維持原位不動，新增行一律接在行陣列的最後；
 * 檔案結尾換行不依賴行陣列末項，而由 `IgnoreFile` 的 `endCount` 還原。
 *
 * @param inputLines - 行陣列
 * @param patterns - 一條或多條規則，可含註解與空行
 * @param forceOrOpts - `force` 簡寫或選項物件，見 {@link IIgnoreFileAddOptions}
 */
export function addPatterns(inputLines: ITSArrayListMaybeReadonly<string>,
	patterns: ITSValueOrArrayMaybeReadonly<string>,
	forceOrOpts?: boolean | IIgnoreFileAddOptions,
): string[]
{
	const { force, patternsOnly } = _normalizeAddOptions(forceOrOpts);

	const lines = _handleValueOrArrayToMutable(inputLines);

	/**
	 * 非 `patternsOnly` 的輸入是含註解與空行的整份行陣列：
	 * 同批次去重會收合其中的空行與重複註解、破壞輸入的區塊結構，故原樣併入
	 */
	const _patterns = patternsOnly
		? processToLinesDedupe(patterns)
		: processToLines(patterns);

	for (const value of _patterns)
	{
		if (!force && precedingPattern2(lines, lines.length, _patterns, value))
		{
			continue
		}

		lines.push(value)
	}

	// console.dir({
	// 	fn: 'addPatterns',
	// 	patterns,
	// 	lines,
	// }, { depth: null })

	return lines
}

/**
 * 移除多條規則並回傳新陣列；註解與空行一律保留
 *
 * @param inputLines - 行陣列
 * @param patterns - 一條或多條規則
 */
export function removePatterns(inputLines: ITSArrayListMaybeReadonly<string>,
	patterns: ITSValueOrArrayMaybeReadonly<string>,
): string[]
{
	const lines = _handleValueOrArrayToMutable(inputLines);
	patterns = processToLinesDedupe(patterns);

	for (let i = lines.length - 1; i >= 0; i--)
	{
		const line = lines[i]
		if (patterns.includes(line))
		{
			lines.splice(i, 1)
		}
	}

	return lines
}

/**
 * 將超過上限的連續空行縮減到上限
 *
 * 每一段連續空行各自計算：被註解或規則分隔的空行不會跨段收合；
 * 超過 {@link EnumConst.MAX_BLANK_LINES} 的部分一律丟棄，包含末項的空字串。
 * 檔案結尾換行不存於行陣列，而由 `IgnoreFile` 的 `endCount` 還原，
 * 因此收合末項空行不會影響實際輸出的結尾換行。
 *
 * @param lines - 行陣列
 * @param options - 預留參數：本函式不依賴任何選項，
 * 型別與其他整理步驟一致，只是為了能整袋 {@link IFinalizeIgnoreLinesOptions} 直接傳入
 */
export function collapseIgnoreBlankLines(lines: ITSArrayListMaybeReadonly<string>, options?: IFinalizeIgnoreLinesOptions): string[]
{
	const next: string[] = []
	let run = 0

	for (const line of lines)
	{
		if (lineIsBlank(line))
		{
			run++

			if (run > EnumConst.MAX_BLANK_LINES)
			{
				continue
			}
		}
		else if (run > 0)
		{
			run = 0
		}

		next.push(line)
	}

	return next
}

/**
 * {@link collapseIgnoreBlankLines} 的字串版本：直接對內容收合連續換行
 *
 * 上限與 {@link EnumConst.MAX_BLANK_LINES} 一致（收合成 3 個換行）；
 * 行模型版本較精確，一般情況優先使用 {@link collapseIgnoreBlankLines}。
 */
export function collapseIgnoreBlankLinesFromString(content: string): string
{
	return content.replace(/\n{4,}/g, '\n\n\n')
}

/**
 * 輸出前整理：移除重複的規則與重複的註解（皆只保留最後一筆）、收合超過上限的空行並移除首尾空行
 *
 * 規則行與註解行預設一起去重（重複的註解只留下最後一筆），
 * 傳 `disableDedupePatternsComment: true` 可只對規則行去重；
 * 空行永遠允許重複，其收合與移除首尾各自獨立處理。
 *
 * @param lines - 行陣列
 * @param options - 整理選項，四項皆預設執行，傳 `true` 才停用個別項目
 */
export function finalizeIgnoreLines(lines: ITSArrayListMaybeReadonly<string>,
	options?: IFinalizeIgnoreLinesOptions,
): string[]
{
	const { disableDedupePatterns, disableCollapseBlankLines, disableOmitBlankLines } = options ?? {};

	let next = [...lines];

	if (!disableDedupePatterns)
	{
		next = dedupeIgnorePatterns(next, options);
	}

	if (!disableCollapseBlankLines)
	{
		next = collapseIgnoreBlankLines(next, options);
	}

	if (disableOmitBlankLines)
	{
		return next;
	}

	return _omitBlankLines(next, options).lines;
}
