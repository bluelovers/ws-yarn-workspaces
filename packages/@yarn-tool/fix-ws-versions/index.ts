/**
 * Workspace 版本修復工具
 *
 * 用於同步和修復 monorepo workspace 中的套件版本依賴
 *
 * 除了 plain 版本範圍，也處理 [Workspace protocol](https://pnpm.io/workspaces#workspace-protocol-workspace)：
 * 預設會把 `workspace:*` / `workspace:^` / `workspace:~` / `workspace:^1.2.3` 轉換為一般版本範圍，
 * 設定 `saveWorkspaceProtocol: true` 則保留既有的 `workspace:` 前綴。
 */

import { wsPkgDepsListable } from 'ws-pkg-list/lib/deps-tree';
import { IListableRow, IListableRowExtraWithDeps } from 'ws-pkg-list/lib/types';
import {
	IPackageJsonDependenciesField,
	packageJsonDependenciesFields,
	IDependency,
} from '@ts-type/package-dts/lib/package-json/types';
import { listableToRecord } from 'ws-pkg-list/lib/util';
import { parseRange } from '@lazy-node/semver-simple-parse';
import { replaceSimpleSemVerVersion } from '@lazy-node/semver-simple-parse/lib/replaceSimpleSemVerVersion';
import { ITSPartialRecord } from 'ts-type/lib/type/record';
import { ITSRequireAtLeastOne } from 'ts-type/lib/type/record';
import { EnumSemverVersion } from '@lazy-node/semver-ampersand/lib/const';
import { EnumOperatorBase } from '@lazy-node/semver-simple-parse/lib/types';

/**
 * 版本修復結果映射介面
 */
export interface IMap<R extends IListableRow>
{
	/** 已變更的套件列表 */
	changed: R[],
	/** 未變更的套件列表 */
	others: R[],
	/** 版本資料映射 */
	data: Record<string, string>,
}

/**
 * 執行時快取介面
 */
export interface ICache<R extends IListableRow = IListableRow>{
	/** 可列出的套件列表 / Listable packages list */
	listable?: R[],
	/** 套件名稱到資料的映射 */
	record?: Record<string, R>,
	/** 套件名稱列表 */
	names?: string[],
	/** 結果映射 */
	map?: IMap<R>,
}

/**
 * 快取輸入類型（至少需要 listable 或 record）
 */
export type ICacheInput<R extends IListableRow = IListableRow> = ITSRequireAtLeastOne<ICache<R>, 'listable' | 'record'>;

/**
 * 預設 Workspace protocol 前綴
 *
 * @see https://pnpm.io/workspaces#workspace-protocol-workspace
 */
export const DEFAULT_WORKSPACE_PROTOCOL = 'workspace:';

/**
 * Workspace protocol 相關選項
 */
export interface IOptionsWorkspaceProtocol
{
	/**
	 * Workspace protocol 前綴，預設 `workspace:`
	 *
	 * 為求未來擴充性可替換成其他 protocol；以字面比對，分隔符（如 `:`）需自行包含在內。
	 */
	protocol?: string;
}

/**
 * 取得目前使用的 Workspace protocol 前綴
 */
export function getWorkspaceProtocol(opts?: IOptionsWorkspaceProtocol): string
{
	return opts?.protocol ?? DEFAULT_WORKSPACE_PROTOCOL;
}

/**
 * 偵測版本字串是否為 Workspace protocol
 */
export function isWorkspaceProtocol(value: unknown, opts?: IOptionsWorkspaceProtocol): value is string
{
	return typeof value === 'string' && value.startsWith(getWorkspaceProtocol(opts));
}

/**
 * 解析 Workspace protocol 的結果
 */
export interface IParsedWorkspaceProtocol
{
	/** 原始字串 */
	value: string;
	/** 偵測到的 protocol 前綴 */
	protocol: string;
	/** 移除 protocol 後的版本範圍 */
	range: string;
}

/**
 * 解析 Workspace protocol，非 Workspace protocol 時回傳 null
 */
export function parseWorkspaceProtocol(value: string, opts?: IOptionsWorkspaceProtocol): IParsedWorkspaceProtocol | null
{
	const protocol = getWorkspaceProtocol(opts);

	if (isWorkspaceProtocol(value, opts))
	{
		return {
			value,
			protocol,
			range: value.slice(protocol.length),
		};
	}

	return null;
}

/**
 * 判斷移除 protocol 後的範圍是否為 bare operator（`*` / `^` / `~` / 空字串）
 */
export function isWorkspaceProtocolBareRange(range: string): boolean
{
	return range === EnumSemverVersion.ANY
		|| range === EnumSemverVersion.STAR
		|| range === EnumOperatorBase.CARET
		|| range === EnumOperatorBase.TILDE;
}

/**
 * 以套件實際版本解析 bare operator 的選項
 */
export interface IOptionsWorkspaceProtocolToRange extends IOptionsWorkspaceProtocol
{
	/**
	 * 套件實際版本，用於解析 bare operator（`*` / `^` / `~`）
	 * The actual package version, used to resolve bare operators (`*` / `^` / `~`)
	 */
	version?: string;
}

/**
 * 將 Workspace protocol 轉換為一般版本範圍
 *
 * @example
 * workspaceProtocolToRange('workspace:*', { version: '1.5.0' })       // '1.5.0'
 * workspaceProtocolToRange('workspace:~', { version: '1.5.0' })       // '~1.5.0'
 * workspaceProtocolToRange('workspace:^', { version: '1.5.0' })       // '^1.5.0'
 * workspaceProtocolToRange('workspace:^1.5.0', { version: '1.5.0' })  // '^1.5.0'
 *
 * 非 Workspace protocol 時原樣回傳。
 * Returned as-is when it is not a Workspace protocol.
 */
export function workspaceProtocolToRange(value: string, opts?: IOptionsWorkspaceProtocolToRange): string
{
	const parsed = parseWorkspaceProtocol(value, opts);

	if (!parsed)
	{
		return value;
	}

	const { range } = parsed;
	const version = opts?.version;

	// `workspace:*` / `workspace:` → 套件實際版本
	// `workspace:*` / `workspace:` → the actual package version
	if (range === EnumSemverVersion.ANY || range === EnumSemverVersion.STAR)
	{
		return version ?? EnumSemverVersion.STAR;
	}

	// `workspace:^` / `workspace:~` → 保留 operator 並補上實際版本
	// `workspace:^` / `workspace:~` → keep the operator and append the actual version
	if (range === EnumOperatorBase.CARET || range === EnumOperatorBase.TILDE)
	{
		return typeof version === 'string' ? range + version : value;
	}

	// `workspace:^1.5.0` → `^1.5.0`（版本是否同步由呼叫端決定）
	// `workspace:^1.5.0` → `^1.5.0` (whether the version is synced is up to the caller)
	return range;
}

/**
 * 將一般版本範圍轉回 Workspace protocol（逆向轉換），並可更換輸出的 protocol
 *
 * @example
 * rangeToWorkspaceProtocol('^1.5.0')                                   // 'workspace:^1.5.0'
 * rangeToWorkspaceProtocol('workspace:^1.5.0')                         // 'workspace:^1.5.0'（冪等）
 * rangeToWorkspaceProtocol('workspace:^1.5.0', { protocol: 'custom:' }) // 'custom:^1.5.0'
 *
 * 純版本範圍不會包含 `:`，因此既有的 protocol 前綴會被移除後再接上目標 protocol，
 * 除了避免重複疊加，也能藉由 `protocol` 更換輸出的 protocol。
 */
export function rangeToWorkspaceProtocol(value: string, opts?: IOptionsWorkspaceProtocol): string
{
	const protocol = getWorkspaceProtocol(opts);

	const idx = value.indexOf(':');
	const range = idx === -1 ? value : value.slice(idx + 1);

	return protocol + range;
}

export interface IOptionsFixWsVersions extends IOptionsWorkspaceProtocol
{
	/**
	 * 是否保留 Workspace protocol（`workspace:*` 等）
	 *
	 * 為 falsy 時（預設），Workspace protocol 會被轉換為一般版本。
	 *
	 * 此選項只「保留」既有的 `workspace:` 前綴，不會反過來替原本沒有 protocol 的引用補上前綴；
	 * 也無法修復 bare operator（`workspace:*` / `^` / `~`），因為其本身沒有版本可修復。
	 *
	 * @see https://pnpm.io/workspaces#workspace-protocol-workspace
	 */
	saveWorkspaceProtocol?: boolean;
	/**
	 * 當前工作目錄
	 */
	cwd?: string;
}

/**
 * 正規化 fix 系列函式的參數組合
 *
 * 支援三種呼叫型態：單一字串 `cwd`、單一選項物件，或「前項 + 附加選項」。
 *
 * @param {string | IOptionsFixWsVersions} [cwd] - 工作目錄字串或選項物件
 * @param {IOptionsFixWsVersions} [opts] - 附加選項，同名欄位以 `opts` 為準
 * @returns {IOptionsFixWsVersions} 正規化後的選項，保證不是 undefined
 *
 * @example
 * handleOptionsFixWsVersions('D:/ws')                                  // { cwd: 'D:/ws' }
 * handleOptionsFixWsVersions({ cwd: 'D:/ws' }, { saveWorkspaceProtocol: true })
 * // { cwd: 'D:/ws', saveWorkspaceProtocol: true }
 * handleOptionsFixWsVersions()                                          // {}
 */
export function handleOptionsFixWsVersions(cwd?: string | IOptionsFixWsVersions, opts?: IOptionsFixWsVersions): IOptionsFixWsVersions
{
	let options: IOptionsFixWsVersions = {};

	if (typeof cwd === 'object')
	{
		options = cwd ?? {};
	}
	else if (typeof cwd === 'string' && cwd.length > 0)
	{
		options = {
			cwd,
		};
	}

	if (opts)
	{
		if (!options)
		{
			options = opts;
		}
		else
		{
			options = {
				...options,
				...opts,
			};
		}
	}

	return options ?? {};
}

/**
 * 處理執行時快取，初始化所有必要欄位
 *
 * @param {ICacheInput<R>} cache - 輸入快取物件
 * @returns {Required<ICache<R>>} 完整快取物件
 */
export function handleRuntimeCache<R extends IListableRow>(cache: ICacheInput<R>)
{
	// 將套件列表轉換為以名稱為鍵的映射
	cache.record ??= listableToRecord(cache.listable);
	// 提取所有套件名稱
	cache.names ??= Object.keys(cache.record);

	// 初始化結果映射
	cache.map ??= {} as IMap<R>;

	// 初始化變更相關陣列
	cache.map.changed ??= [];
	cache.map.others ??= [];
	cache.map.data ??= {};

	return cache as Required<ICache<R>>
}

/**
 * 修復套件依賴版本的核心函數
 *
 * 將 workspace 內部套件的依賴版本更新為當前實際版本
 *
 * `saveWorkspaceProtocol` 為 falsy 時（預設），`workspace:*` 等 Workspace protocol 會被轉換為一般版本範圍。
 * 反之為 truthy 時只會「保留」既有的 `workspace:` 前綴；原本沒有 protocol 的 plain 引用不會被加上前綴。
 *
 * @param {T} row - 套件 package.json 的依賴欄位（就地修改）
 * @param {ICacheInput<R>} cache - 快取資料
 * @param {IOptionsFixWsVersions} [opts] - 修復選項
 * @returns {Object} 修復結果；`changed` 僅在真的有改寫時才會被賦值，否則為 undefined
 */
export function fixPkgDepsVersionsCore<T extends ITSPartialRecord<IPackageJsonDependenciesField, IDependency>, R extends IListableRow>(row: T, cache: ICacheInput<R>, opts?: IOptionsFixWsVersions)
{
	const options = handleOptionsFixWsVersions(opts);
	const { record, names, map } = handleRuntimeCache(cache);

	/** 標記是否有版本變更 */
	let changed: boolean;

	// 遍歷所有依賴欄位（dependencies, devDependencies, peerDependencies 等）
	packageJsonDependenciesFields
		.forEach(field =>
		{
			if (row[field])
			{

				names
					.forEach(name =>
					{
						// 取得舊版本號
						const old = row[field][name];

						// 跳過未定義或萬用字元版本
						if (typeof old !== 'undefined' && old !== EnumSemverVersion.STAR)
						{
							// 取得套件當前版本
							const version = record[name].version;

							/** Workspace protocol 的解析結果；非 Workspace protocol 時為 null */
							const wsProtocol = isWorkspaceProtocol(old, options) ? parseWorkspaceProtocol(old, options) : null;

							/** 實際要修復的版本範圍（已移除 workspace protocol） */
							let range: string;
							/** 若需保留 Workspace protocol，則記錄要加回的前綴 */
							let protocol: string | undefined;

							if (wsProtocol)
							{
								if (options.saveWorkspaceProtocol)
								{
									/**
									 * bare operator（* / ^ / ~）沒有版本可修復，維持原樣
									 */
									if (isWorkspaceProtocolBareRange(wsProtocol.range))
									{
										return;
									}

									range = wsProtocol.range;
									protocol = wsProtocol.protocol;
								}
								else
								{
									/**
									 * Workspace protocol → 一般版本範圍
									 */
									range = workspaceProtocolToRange(old, {
										protocol: wsProtocol.protocol,
										version,
									});
								}
							}
							else
							{
								range = old;
							}

							/** 解析版本範圍 */
							const parsed = parseRange(range);

							/** 替換版本號並生成完整版本字串 */
							const semver = (protocol ?? EnumSemverVersion.ANY) + replaceSimpleSemVerVersion(parsed[0] as any, version).toFullString();

							/** 如果版本有變更則更新 */
							if (semver !== old)
							{
								row[field][name] = semver;
								changed = true;
								map.data[name] = version;
							}
						}

					})
				;

			}
		})
	;

	return {
		row,
		map,
		changed,
		cache: cache as ICache<R>,
	}
}

/**
 * 修復 Workspace 版本的核心函數
 *
 * 遍歷所有 workspace 套件並同步其內部依賴版本；未設定 `saveWorkspaceProtocol` 時，
 * `workspace:*` 等 Workspace protocol 也會一併轉換為一般版本範圍。
 *
 * @param {R[]} listable - 可列出的套件列表
 * @param {string | IOptionsFixWsVersions} [cwd] - 當前工作目錄字串，或直接傳入選項物件
 * @param {IOptionsFixWsVersions} [opts] - 附加選項，`cwd` 為字串時才需要
 * @returns {Object} 修復結果：變更與未變更的套件，以及 `record` / `names` / `data` 映射
 *
 * @example
 * fixWsVersionsCore(listable, 'D:/ws');
 * fixWsVersionsCore(listable, { cwd: 'D:/ws', saveWorkspaceProtocol: true });
 */
export function fixWsVersionsCore<R extends IListableRowExtraWithDeps>(listable: R[], cwd?: string | IOptionsFixWsVersions, opts?: IOptionsFixWsVersions)
{
	const options = handleOptionsFixWsVersions(cwd, opts);

	/** 初始化快取 */
	const cache = handleRuntimeCache({
			listable,
	});

	/* 使用 reduce 遍歷所有套件並修復版本 */
	const result = listable.reduce((map, row) =>
	{
		let changed: boolean;

		/** 執行版本修復並解構結果 */
		({
			changed,
			map,
		} = fixPkgDepsVersionsCore(row, cache, options));

		/** 根據是否變更分類套件 */
		if (changed)
		{
			map.changed.push(row);
		}
		else
		{
			map.others.push(row);
		}

		return map
	}, cache.map);

	return {
		cwd: options.cwd,
		listable,
		record: cache.record,
		names: cache.names,
		...result,
	}
}

/**
 * 修復 Workspace 版本的主要入口函數
 *
 * 自動偵測 workspace 中的所有套件並同步版本
 *
 * @param {string | IOptionsFixWsVersions} [cwd] - 當前工作目錄字串或選項物件，預設 process.cwd()
 * @param {IOptionsFixWsVersions} [opts] - 附加選項，會與 `cwd` 合併
 * @returns {Object} 修復結果
 *
 * @example
 * // 修復當前目錄的 workspace 版本
 * const result = fixWsVersions();
 * console.log(`Changed: ${result.changed.length} packages`);
 *
 * @example
 * // 保留 Workspace protocol
 * fixWsVersions(process.cwd(), { saveWorkspaceProtocol: true });
 */
export function fixWsVersions(cwd?: string | IOptionsFixWsVersions, opts?: IOptionsFixWsVersions)
{
	const options = handleOptionsFixWsVersions(cwd, opts);
	return fixWsVersionsCore(wsPkgDepsListable(options.cwd), options);
}

export default fixWsVersions
