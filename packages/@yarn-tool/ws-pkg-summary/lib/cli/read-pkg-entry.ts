import { readJSONSync } from '@bluelovers/fs-json';
import { isDummyEchoMaybeOrEmpty } from '@yarn-tool/pkg-entry-util/lib/util/scripts/dummy';

/**
 * CLI 報告列出的 script 名稱白名單；其餘 script 不列入報告。
 */
const WS_PKG_CLI_SCRIPT_ALLOW: readonly string[] = [
	'pretest',
	'test',
	'posttest',
	'test:node',
];

/**
 * 成對的替代 script：左者偵測到時右者不顯示，左者缺失（或為無效項目）才回退到右者。
 */
const WS_PKG_CLI_SCRIPT_PAIRS: readonly (readonly [preferred: string, fallback: string])[] = [
	['test:tsc:all', 'test:tsc'],
	['bin:self:ts', 'bin:self'],
];

/**
 * pkg 的 scripts 與 bin 摘要：欄位取自 package.json，
 * 無效項目（dummy 指令、echo、空值）已排除。
 */
export interface IPkgCliEntry
{
	/**
	 * 通過白名單與成對優先序的 script 名稱與指令
	 */
	scripts: [string, string][];
	/**
	 * bin 名稱與路徑
	 */
	bin: [string, string][];
}

/**
 * 讀取指定套件的 package.json（路徑取自 manifestLocation），取出 CLI 報告要用的 scripts 與 bin；
 * 未取得 manifest 路徑或檔案無法讀取時視為沒有該等欄位。
 */
export function readPkgCliEntry(manifestLocation: string | null): IPkgCliEntry
{
	if (!manifestLocation)
	{
		return { scripts: [], bin: [] };
	}

	const pkg = readPackageJson(manifestLocation);

	return {
		scripts: pickScripts(pkg['scripts']),
		bin: pickBin(pkg['bin'], pkg['name']),
	};
}

/**
 * 讀取 package.json 物件；路徑為空、檔案不存在、解析失敗或非物件內容時回傳空物件。
 */
function readPackageJson(manifestLocation: string): Record<string, unknown>
{
	try
	{
		const parsed: unknown = readJSONSync(manifestLocation);

		return parsed && typeof parsed === 'object' ? parsed as Record<string, unknown> : {};
	}
	catch
	{
		return {};
	}
}

/**
 * 取出要顯示的 script：先排除無效指令，再套白名單、成對優先序與引用抑制。
 */
function pickScripts(scripts: unknown): [string, string][]
{
	if (!scripts || typeof scripts !== 'object')
	{
		return [];
	}

	const entries = Object.entries(scripts as Record<string, unknown>)
		.filter((entry): entry is [string, string] =>
			typeof entry[1] === 'string' && !isDummyEchoMaybeOrEmpty(entry[1]),
		);

	const shown = new Set(WS_PKG_CLI_SCRIPT_ALLOW);

	for (const [preferred, fallback] of WS_PKG_CLI_SCRIPT_PAIRS)
	{
		if (entries.some(([name]) => name === preferred))
		{
			shown.add(preferred);
		}
		else if (entries.some(([name]) => name === fallback))
		{
			shown.add(fallback);
		}
	}

	const command = (name: string) => entries.find(([script]) => script === name)?.[1];

	/**
	 * `test` 的指令已直接呼叫 test:node 時，test:node 不再重複顯示
	 */
	if (command('test')?.includes('test:node'))
	{
		shown.delete('test:node');
	}

	/**
	 * `pretest` 的指令已呼叫 test:tsc 系列時，test:tsc:all 與 test:tsc 皆不顯示
	 */
	if (command('pretest')?.includes('test:tsc'))
	{
		shown.delete('test:tsc:all');
		shown.delete('test:tsc');
	}

	return entries.filter(([name]) => shown.has(name));
}

/**
 * 取出要顯示的 bin：字串形式以 package name 作為名稱，無效路徑不列入。
 */
function pickBin(bin: unknown, name: unknown): [string, string][]
{
	if (typeof bin === 'string')
	{
		return isDummyEchoMaybeOrEmpty(bin)
			? []
			: [[typeof name === 'string' ? name : 'bin', bin]];
	}

	if (!bin || typeof bin !== 'object')
	{
		return [];
	}

	return Object.entries(bin as Record<string, unknown>)
		.filter((entry): entry is [string, string] =>
			typeof entry[1] === 'string' && !isDummyEchoMaybeOrEmpty(entry[1]),
		);
}
