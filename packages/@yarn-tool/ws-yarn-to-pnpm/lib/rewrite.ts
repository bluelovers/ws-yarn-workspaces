import {
	EnumConversionDisposition,
	IRewriteNote,
} from './types';
import {
	FIX_WS_LINKS_MESSAGE,
	FIX_WS_LINKS_SKIP_SCRIPT,
	FIX_WS_LINKS_TOKEN,
	IGNORE_ENGINES_MESSAGE,
	IGNORE_ENGINES_PATTERN,
	NPX_DIRECT_COMMANDS,
	NPX_LEFTOVER_MESSAGE,
	NPX_PATTERN,
	YNPX_RUNNER,
	PNPM_WORKSPACE_ROOT_FLAG,
	YARN_BUILTIN_MANUAL,
	YARN_COMMAND_PATTERN,
	YARN_COMMAND_RULES,
	YARN_RUN_PATTERN,
	YARN_SHORTHAND_PATTERN,
	YARN_TOOL_ROOT_MESSAGE,
	YARN_TOOL_ROOT_PATTERN,
	YARN_WORKSPACE_ROOT_PATTERN,
	describeYarnLeftover,
	isFixWsLinksInvocation,
	resolveScriptRun,
} from './rules';

/**
 * 指令段與其間的分隔符
 */
export interface ICommandSegmentText
{
	/** false 代表 `&&`、`||`、`;`、`|` 分隔符 */
	isCommand: boolean;
	/** 原文，保留所有空白以確保重新組合後與原文一致 */
	text: string;
}

/**
 * 改寫選項
 */
export interface IRewriteCommandOptions
{
	/** 是否允許移除整段指令；YAML 等純文字行應關閉 */
	structural?: boolean;
	/** 已宣告的依賴名稱；npm scripts 會把 node_modules/.bin 放進 PATH，已宣告者可直接呼叫 */
	dependencies?: ReadonlySet<string>;
}

/**
 * 改寫結果
 */
export interface IRewriteCommandResult
{
	/** 改寫後文字 */
	value: string;
	/** 改寫與待辦紀錄，自動改寫排在人工待辦之前 */
	notes: IRewriteNote[];
}

/**
 * 以 `&&`、`||`、`;`、`|` 拆分指令，分隔符獨立保留
 *
 * @param input - 指令文字
 * @returns 指令段與分隔符
 */
export function splitCommandSegments(input: string): ICommandSegmentText[]
{
	return input.split(/(&&|\|\||;|\|)/).map((text, index) => ({
		isCommand: index % 2 === 0,
		text,
	}));
}

/**
 * 依原順序組回指令文字
 *
 * @param segments - 指令段與分隔符
 * @returns 指令文字
 */
export function joinCommandSegments(segments: readonly ICommandSegmentText[]): string
{
	return segments.map((segment) => segment.text).join('');
}

/**
 * 移除符合條件的指令段，並清掉因此懸空的分隔符
 *
 * @param input - 指令文字
 * @param shouldDrop - 判斷該指令段是否移除
 * @returns 結果文字與是否有段落被移除
 */
export function dropCommandSegments(
	input: string,
	shouldDrop: (command: string) => boolean,
): { value: string; dropped: boolean; }
{
	const segments = splitCommandSegments(input);
	let dropped = false;

	const kept = segments.filter((segment) =>
	{
		if (segment.isCommand && shouldDrop(segment.text))
		{
			dropped = true;
			return false;
		}

		return true;
	});

	if (!dropped)
	{
		return { value: input, dropped: false };
	}

	/**
	 * 移除開頭、結尾與連續的分隔符，否則 `A && B` 移除 B 後會留下 `A &&`
	 */
	const cleaned: ICommandSegmentText[] = [];

	for (const segment of kept)
	{
		if (!segment.isCommand)
		{
			const last = cleaned[cleaned.length - 1];

			if (cleaned.length === 0 || !last.isCommand)
			{
				continue;
			}
		}

		cleaned.push(segment);
	}

	while (cleaned.length > 0 && !cleaned[cleaned.length - 1].isCommand)
	{
		cleaned.pop();
	}

	return { value: joinCommandSegments(cleaned).trim(), dropped: true };
}

/**
 * 建立 script 參照檢查：`node --run <name>` 與 `run <name>` 都算參照
 *
 * @param names - script 名稱集合
 * @returns 判斷單一指令段是否參照了其中一個 script
 */
export function createScriptReferenceMatcher(names: Iterable<string>): (command: string) => boolean
{
	const alternatives = [...names].map(escapeRegExp).join('|');

	if (alternatives === '')
	{
		return () => false;
	}

	const pattern = new RegExp(
		String.raw`(?:^|[\s;&|])(?:node\s+)?(?:--run|run)\s+(?:${alternatives})(?![\w-])`,
	);

	return (command: string) => pattern.test(command);
}

/**
 * 判斷文字是否含有 yarn 指令
 *
 * @param text - 待檢查文字
 * @returns 是否含有 yarn 指令
 */
export function hasYarnCommand(text: string): boolean
{
	return text.match(YARN_COMMAND_PATTERN) !== null;
}

/**
 * 改寫單一指令文字：可安全的項目直接改寫，不確定的項目只回報不修改
 *
 * @param input - 原始指令文字
 * @param options - 改寫選項
 * @returns 改寫後文字與紀錄
 */
export function rewriteCommand(input: string, options: IRewriteCommandOptions = {}): IRewriteCommandResult
{
	const structural = options.structural ?? false;
	const manual: IRewriteNote[] = [];
	const applied: string[] = [];

	/** 整段改寫前的 yarn 訊號，用於判斷 `-W` 是否還能安全換算 */
	const hadYarn = hasYarnCommand(input) || input.match(YARN_TOOL_ROOT_PATTERN) !== null || input.includes(FIX_WS_LINKS_TOKEN);

	let value = input;

	if (value.includes(FIX_WS_LINKS_TOKEN))
	{
		/**
		 * fix-ws-links 屬 yarn 專屬工具：直接執行的段落整段停用；
		 * `node --run <script>` 這類參照留給呼叫端處理，避免誤刪仍有效的 script
		 */
		if (structural)
		{
			const dropped = dropCommandSegments(value, isFixWsLinksInvocation);

			if (dropped.dropped)
			{
				value = dropped.value === '' ? FIX_WS_LINKS_SKIP_SCRIPT : dropped.value;
				applied.push('fix-ws-links-disable');
			}
		}
		else if (splitCommandSegments(value).some((segment) => segment.isCommand && isFixWsLinksInvocation(segment.text)))
		{
			manual.push({
				disposition: EnumConversionDisposition.MANUAL,
				message: FIX_WS_LINKS_MESSAGE,
				before: value.trim(),
			});
		}
	}

	/**
	 * script 執行寫法：名稱含符號且原指令帶 `--` 走 node --run（該寫法需 `--` 分隔參數），
	 * 其餘一律 pnpm run 並移除分隔符。此步驟須早於通用 yarn 指令規則
	 */
	const runResult = value.replace(YARN_RUN_PATTERN, (_match, name: string, args: string | undefined) =>
	{
		return resolveScriptRun(name, args);
	});

	if (runResult !== value)
	{
		value = runResult;
		applied.push('yarn-run');
	}

	/**
	 * 依規則表改寫 yarn 指令，逐條套用並記錄實際生效的規則
	 */
	for (const rule of YARN_COMMAND_RULES)
	{
		const next = value.replace(rule.pattern, rule.replacement);

		if (next !== value)
		{
			value = next;
			applied.push(rule.id);
		}
	}

	/**
	 * script 簡寫直接換成同名 pnpm 指令；內建子指令缺少同名對應者只回報不修改
	 */
	value = value.replace(YARN_SHORTHAND_PATTERN, (match, word: string) =>
	{
		if (YARN_BUILTIN_MANUAL.has(word))
		{
			return match;
		}

		applied.push('yarn-shorthand');

		return `pnpm ${word}`;
	});

	if (hasYarnCommand(value))
	{
		manual.push({
			disposition: EnumConversionDisposition.MANUAL,
			message: describeYarnLeftover(value),
			before: value.trim(),
		});
	}

	if (value.match(YARN_TOOL_ROOT_PATTERN) !== null)
	{
		manual.push({
			disposition: EnumConversionDisposition.MANUAL,
			message: YARN_TOOL_ROOT_MESSAGE,
			before: value.trim(),
		});
	}

	/**
	 * `-W` 是 yarn 的 workspace root 參數，pnpm 只認小寫 `-w`；
	 * 僅在整段已不再依賴 yarn 時才換算，避免破壞尚未轉換的 yarn 指令
	 */
	if (hadYarn && !hasYarnCommand(value))
	{
		const next = value.replace(YARN_WORKSPACE_ROOT_PATTERN, PNPM_WORKSPACE_ROOT_FLAG);

		if (next !== value)
		{
			value = next;
			applied.push('workspace-root-flag');
		}
	}

	/**
	 * npx 執行器：jest / tsc / yarn-tool 與已宣告的依賴直接呼叫，其餘改用 ynpx。
	 * 改寫與「是否保留執行器」的判定互不衝突，因此改寫後仍回報人工待辦，
	 * 交由使用者在保留與直接執行之間取捨
	 */
	let keptNpx: string | undefined;

	value = value.replace(NPX_PATTERN, (match, word: string) =>
	{
		if (NPX_DIRECT_COMMANDS.has(word) || options.dependencies?.has(word))
		{
			applied.push('npx-direct');

			return word;
		}

		applied.push('npx-ynpx');
		keptNpx = match;

		return `${YNPX_RUNNER} ${word}`;
	});

	if (keptNpx !== undefined)
	{
		manual.push({
			disposition: EnumConversionDisposition.MANUAL,
			message: NPX_LEFTOVER_MESSAGE,
			before: keptNpx,
		});
	}

	const ignoreEngines = value.match(IGNORE_ENGINES_PATTERN);

	if (ignoreEngines)
	{
		manual.push({
			disposition: EnumConversionDisposition.MANUAL,
			message: IGNORE_ENGINES_MESSAGE,
			before: ignoreEngines[0],
		});
	}

	const notes: IRewriteNote[] = [];

	if (value !== input)
	{
		notes.push({
			disposition: EnumConversionDisposition.AUTO,
			message: applied.length > 0 ? `applied: ${[...new Set(applied)].join(', ')}` : 'rewritten',
			before: input.trim(),
			after: value.trim(),
		});
	}

	notes.push(...manual);

	return { value, notes };
}

/**
 * 轉義正規表示式的特殊字元
 *
 * @param input - 原始字串
 * @returns 可安全置入正則的字串
 */
function escapeRegExp(input: string): string
{
	return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
