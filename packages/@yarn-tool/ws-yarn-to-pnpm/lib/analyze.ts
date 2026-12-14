import {
	EnumConversionDisposition,
	IConversionFinding,
	IConversionJsonInput,
	IConversionTextInput,
	IConvertedJsonFile,
	IConvertedTextFile,
	IRewriteNote,
} from './types';
import {
	createScriptReferenceMatcher,
	dropCommandSegments,
	rewriteCommand,
} from './rewrite';
import {
	FIX_WS_LINKS_SKIP_SCRIPT,
	YARN_COMMAND_PATTERN,
} from './rules';

/**
 * 解析後的 JSON 物件
 */
type IJsonObject = Record<string, unknown>;

/**
 * package.json 中宣告依賴的欄位
 */
const DEPENDENCY_FIELDS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'] as const;

/**
 * 將改寫紀錄轉為發現項目
 *
 * @param kind - 目標檔案類型
 * @param file - 檔案路徑
 * @param location - 檔案內位置
 * @param note - 改寫紀錄
 * @returns 發現項目
 */
export function toConversionFinding(
	kind: IConversionFinding['kind'],
	file: string,
	location: string,
	note: IRewriteNote,
): IConversionFinding
{
	return {
		kind,
		file,
		location,
		disposition: note.disposition,
		message: note.message,
		before: note.before,
		after: note.after,
	};
}

/**
 * 判斷值是否為 JSON 物件根節點
 *
 * @param value - 待判斷的值
 * @returns 是否為物件
 */
function isJsonObject(value: unknown): value is IJsonObject
{
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 解析失敗時的結果：內容不動，只掛上一則人工待辦
 *
 * @param input - 待轉換的 JSON 設定檔
 * @param problem - 失敗原因
 * @returns 未變動的轉換結果
 */
function unparseableJsonFile(input: IConversionJsonInput, problem: string): IConvertedJsonFile
{
	return {
		kind: input.kind,
		file: input.file,
		changed: false,
		data: input.data,
		findings: [
			toConversionFinding(input.kind, input.file, '(file)', {
				disposition: EnumConversionDisposition.MANUAL,
				message: `unparseable JSON: ${problem}`,
				before: '',
			}),
		],
	};
}

/**
 * 取得可修改的 JSON 根節點；解析失敗即走回報路徑
 *
 * @param input - 待轉換的 JSON 設定檔
 * @returns 根節點，失敗時回傳 undefined
 */
function openJsonObject(input: IConversionJsonInput): IJsonObject | undefined
{
	if (input.parseError !== undefined)
	{
		return undefined;
	}

	return isJsonObject(input.data) ? input.data : undefined;
}

/**
 * 收集已宣告的依賴名稱：npm scripts 會把 node_modules/.bin 放進 PATH，
 * 因此已宣告的依賴不必再經 npx 這類執行器
 *
 * @param data - package.json 內容
 * @returns 依賴名稱集合
 */
function collectDeclaredDependencyNames(data: IJsonObject): ReadonlySet<string>
{
	const names = new Set<string>();

	for (const field of DEPENDENCY_FIELDS)
	{
		const value = data[field];

		if (isJsonObject(value))
		{
			for (const name of Object.keys(value))
			{
				names.add(name);
			}
		}
	}

	return names;
}

/**
 * 改寫 package.json 的 scripts：先逐項改寫指令，再移除對已停用 script 的參照
 *
 * @param data - package.json 內容
 * @param dependencies - 已宣告的依賴名稱
 * @param push - 記錄一條發現
 */
function convertPackageJsonScripts(
	data: IJsonObject,
	dependencies: ReadonlySet<string>,
	push: (location: string, note: IRewriteNote) => void,
): void
{
	const scripts = data.scripts;

	if (!isJsonObject(scripts))
	{
		return;
	}

	/**
	 * 第一輪改寫各 script：fix-ws-links 的直接執行整段停用，
	 * 停用後變空的 script 以固定字串取代，並記入待處理清單供第二輪比對
	 */
	const neutralized = new Set<string>();

	for (const [name, value] of Object.entries(scripts))
	{
		if (typeof value !== 'string')
		{
			continue;
		}

		const result = rewriteCommand(value, { structural: true, dependencies });
		const next = result.value === '' && value.trim() !== '' ? FIX_WS_LINKS_SKIP_SCRIPT : result.value;

		if (next !== value)
		{
			scripts[name] = next;
		}

		for (const note of result.notes)
		{
			push(`scripts.${name}`, note);
		}

		if (next === FIX_WS_LINKS_SKIP_SCRIPT && value !== FIX_WS_LINKS_SKIP_SCRIPT)
		{
			neutralized.add(name);
		}
	}

	if (neutralized.size === 0)
	{
		return;
	}

	/**
	 * 第二輪移除對已停用 script 的參照（如 `node --run prepare:fix-ws-links`）：
	 * 參照本身已無作用，留著只會在 publish 流程多跑一次空指令
	 */
	const referencesNeutralized = createScriptReferenceMatcher(neutralized);

	for (const [name, value] of Object.entries(scripts))
	{
		if (typeof value !== 'string')
		{
			continue;
		}

		const dropped = dropCommandSegments(value, referencesNeutralized);

		if (!dropped.dropped)
		{
			continue;
		}

		const next = dropped.value === '' ? FIX_WS_LINKS_SKIP_SCRIPT : dropped.value;

		scripts[name] = next;
		push(`scripts.${name}`, {
			disposition: EnumConversionDisposition.AUTO,
			message: 'applied: drop-disabled-script-reference',
			before: value.trim(),
			after: next,
		});
	}
}

/**
 * 處理 packageManager 欄位：yarn 直接刪除，其餘值交由人工判定
 *
 * @param data - package.json 內容
 * @param push - 記錄一條發現
 */
function convertPackageManagerField(
	data: IJsonObject,
	push: (location: string, note: IRewriteNote) => void,
): void
{
	const packageManager = data.packageManager;

	if (typeof packageManager !== 'string')
	{
		return;
	}

	if (packageManager.includes('yarn'))
	{
		delete data.packageManager;
		push('packageManager', {
			disposition: EnumConversionDisposition.AUTO,
			message: 'applied: remove-package-manager',
			before: packageManager,
		});

		return;
	}

	if (!packageManager.includes('pnpm'))
	{
		push('packageManager', {
			disposition: EnumConversionDisposition.MANUAL,
			message: 'packageManager does not reference yarn; decide whether the field should be removed',
			before: packageManager,
		});
	}
}

/**
 * 轉換 package.json：改寫 scripts 與 packageManager，內容未變動時不標記為已變動
 *
 * @param input - 待轉換的 package.json
 * @returns 轉換結果
 */
export function analyzePackageJson(input: IConversionJsonInput): IConvertedJsonFile
{
	const data = openJsonObject(input);

	if (!data)
	{
		return unparseableJsonFile(input, input.parseError ?? 'unexpected JSON root');
	}

	const original = JSON.stringify(data);
	const findings: IConversionFinding[] = [];

	const push = (location: string, note: IRewriteNote) =>
	{
		findings.push(toConversionFinding(input.kind, input.file, location, note));
	};

	convertPackageJsonScripts(data, collectDeclaredDependencyNames(data), push);
	convertPackageManagerField(data, push);

	return {
		kind: input.kind,
		file: input.file,
		changed: JSON.stringify(data) !== original,
		data,
		findings,
	};
}

/**
 * 轉換 lerna.json：npmClient 換成 pnpm 並移除 useWorkspaces，其餘 yarn 殘留交由人工判定
 *
 * @param input - 待轉換的 lerna.json
 * @returns 轉換結果
 */
export function analyzeLernaJson(input: IConversionJsonInput): IConvertedJsonFile
{
	const data = openJsonObject(input);

	if (!data)
	{
		return unparseableJsonFile(input, input.parseError ?? 'unexpected JSON root');
	}

	const original = JSON.stringify(data);
	const findings: IConversionFinding[] = [];

	const push = (location: string, note: IRewriteNote) =>
	{
		findings.push(toConversionFinding(input.kind, input.file, location, note));
	};

	if (data.npmClient === 'yarn')
	{
		data.npmClient = 'pnpm';
		push('npmClient', {
			disposition: EnumConversionDisposition.AUTO,
			message: 'applied: yarn-npm-client',
			before: 'yarn',
			after: 'pnpm',
		});
	}

	if ('useWorkspaces' in data)
	{
		const removed = JSON.stringify(data.useWorkspaces);

		delete data.useWorkspaces;
		push('useWorkspaces', {
			disposition: EnumConversionDisposition.AUTO,
			message: 'applied: remove-use-workspaces',
			before: removed,
		});
	}

	const leftover = JSON.stringify(data).match(YARN_COMMAND_PATTERN);

	if (leftover)
	{
		push('(file)', {
			disposition: EnumConversionDisposition.MANUAL,
			message: 'unmapped yarn usage inside lerna.json; map it to the pnpm equivalent manually',
			before: JSON.stringify(data),
		});
	}

	return {
		kind: input.kind,
		file: input.file,
		changed: JSON.stringify(data) !== original,
		data,
		findings,
	};
}

/**
 * 轉換 CI 工作流程：逐行改寫指令並保留原始換行，註解行不參與改寫
 *
 * @param input - 待轉換的工作流程
 * @returns 轉換結果
 */
export function analyzeWorkflowText(input: IConversionTextInput): IConvertedTextFile
{
	const findings: IConversionFinding[] = [];
	const before = input.content;

	/**
	 * 以 `(\r?\n)` 切分讓換行符獨立成項，偶數索引才是可改寫的行，
	 * 重組後能完全保留原本的 CRLF / LF 慣例
	 */
	const parts = before.split(/(\r?\n)/);

	for (let index = 0; index < parts.length; index += 2)
	{
		const line = parts[index];
		const location = `line ${index / 2 + 1}`;

		/** 註解行不參與改寫，避免把提到 yarn 的說明文字當成待辦 */
		if (/^\s*#/.test(line))
		{
			continue;
		}

		const result = rewriteCommand(line, { structural: false });

		if (result.value !== line)
		{
			parts[index] = result.value;
		}

		for (const note of result.notes)
		{
			findings.push(toConversionFinding(input.kind, input.file, location, note));
		}
	}

	const content = parts.join('');

	return {
		kind: input.kind,
		file: input.file,
		changed: content !== before,
		content,
		findings,
	};
}
