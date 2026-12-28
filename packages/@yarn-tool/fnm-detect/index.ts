/**
 * Created by user on 2024/5/31.
 *
 * fnm (Fast Node Manager) 環境偵測模組：判斷當前 Node.js 程序是否在 fnm 管理的環境中執行，
 * 並提取相關路徑資訊。
 */

import { dirname, join, normalize } from "upath2";
import { ITSMergeBoth, ITSOverwrite, ITSPartialPick, ITSPartialRecord, ITSTypeAndStringLiteral } from 'ts-type';
import { pathExists, pathExistsSync, readdirSync, realpathSync } from "fs-extra";
import { sortObjectKeys } from 'sort-object-keys2';

/**
 * fnm 偵測用的環境變數型別，收錄 fnm 管理 Node.js 版本時設定的環境變數：
 *
 * - FNM_DIR：fnm 主目錄，存放 node 版本與別名
 * - FNM_MULTISHELL_PATH：當前 multishell 路徑（臨時符號連結目錄）
 */
export type IDetectFnmByEnv = Record<string, string> & ITSPartialRecord<'FNM_DIR' | 'FNM_MULTISHELL_PATH', string>

/**
 * 偵測 fnm 環境的兩種方式：
 *
 * - execpath：經由 process.execPath（Node.js 執行檔路徑）偵測
 * - env：經由環境變數 FNM_DIR、FNM_MULTISHELL_PATH 偵測
 */
const enum EnumDetectFnmBy
{
	/** 經由 process.execPath 偵測 */
	execpath = 'execpath',
	/** 經由環境變數偵測 */
	env = 'env',
}

/**
 * 偵測方法的型別別名，允許額外的字串字面量 (String Literal)
 */
export type IEnumDetectFnmBy = ITSTypeAndStringLiteral<EnumDetectFnmBy>

/**
 * fnm 偵測結果的基礎介面 (Base Interface)：所有 fnm 偵測函數的共同回傳結構
 *
 * @template T - 偵測方法型別
 */
export interface IDetectFnmByResult<T extends EnumDetectFnmBy = EnumDetectFnmBy>
{
	/**
	 * 是否偵測到 fnm 環境；當前程序在 fnm 管理下執行時為 true
	 */
	isFnm: boolean;

	/**
	 * 解析後的路徑是否存在；
	 * 比 isFnm 更能確認 fnm 環境真實存在（路徑已失效時為 false）
	 */
	exists?: boolean;

	/**
	 * 偵測來源標記，指示使用的偵測方式（execpath 或 env）
	 */
	detectedBy: ITSTypeAndStringLiteral<T>;

	/**
	 * 偵測到的 fnm 路徑類型：fnm_multishells、aliases 或 node-versions
	 */
	fnmPathType?: EnumDetectFnmPathType;

	/**
	 * 偵測到的 fnm 路徑
	 */
	fnmPath?: string;

	/**
	 * 以 realpathSync 解析符號連結後的實際路徑
	 */
	fnmPathReal?: string;

	/**
	 * FNM_DIR 環境變數值：fnm 主目錄路徑，存放 node 版本與別名。
	 * 例：'C:/Users/User/AppData/Roaming/fnm'
	 */
	fnmDir?: string;

	/**
	 * 解析出的 multishell 路徑，fnm 為當前 shell 工作階段建立的臨時符號連結目錄
	 */
	multishellPath?: string;

	/**
	 * multishell 基礎目錄路徑
	 */
	multishellDir?: string;

	/**
	 * multishell 鍵值，即工作階段識別碼 (session identifier)
	 */
	multishellKey?: string;

	/**
	 * 預設別名 (default alias) 路徑
	 */
	aliasesDefaultPath?: string;

	/**
	 * 預設別名的真實路徑
	 */
	aliasesDefaultPathReal?: string;

	/**
	 * 此路徑是否與預設別名為相同路徑
	 */
	isSameAsAliasDefault?: boolean;

	/**
	 * fnm aliases 目錄路徑
	 */
	aliasesPath?: string;

	/**
	 * 別名名稱 (alias name)
	 */
	aliasesName?: string;

	/**
	 * Node 版本字串
	 */
	version?: string;

	/**
	 * 對應 Node.js 版本的安裝目錄路徑（node-versions installation）
	 */
	installationPath?: string;

	/**
	 * aliases 根目錄路徑：{fnmDir}/aliases
	 */
	aliasesRootPath?: string;

	/**
	 * node-versions 根目錄路徑：{fnmDir}/node-versions
	 */
	nodeVersionsRootPath?: string;
}

/**
 * execpath 方式的偵測結果；detectedBy 固定為 execpath
 */
export interface IDetectFnmByExecPathResult extends IDetectFnmByResult<EnumDetectFnmBy.execpath>
{

}

/**
 * env 方式的偵測結果；detectedBy 固定為 env
 */
export interface IDetectFnmByEnvResult extends IDetectFnmByResult<EnumDetectFnmBy.env>
{
}

/**
 * 結合 execpath 與 env 兩種方式的綜合偵測結果
 *
 * @example
 * ```json
 * {
 * 	isFnm: true,
 * 	fnmPathType: 'fnm_multishells',
 * 	exists: true,
 * 	isSameAsAliasDefault: true,
 * 	fnmPath: 'C:/Users/User/AppData/Local/fnm_multishells/20128_1771488837711',
 * 	fnmPathReal: 'C:/Users/User/AppData/Roaming/fnm/node-versions/v24.13.1/installation',
 * 	fnmDir: 'C:/Users/User/AppData/Roaming/fnm',
 * 	aliasesDefaultPath: 'C:/Users/User/AppData/Roaming/fnm/aliases/default',
 * 	aliasesDefaultPathReal: 'C:/Users/User/AppData/Roaming/fnm/node-versions/v24.13.1/installation',
 * 	aliasesRootPath: 'C:/Users/User/AppData/Roaming/fnm/aliases',
 * 	nodeVersionsRootPath: 'C:/Users/User/AppData/Roaming/fnm/node-versions',
 * 	installationPath: 'C:/Users/User/AppData/Roaming/fnm/node-versions/v24.13.1/installation',
 * 	multishellDir: 'C:/Users/User/AppData/Local/fnm_multishells',
 * 	multishellKey: '20128_1771488837711',
 * 	multishellPath: 'C:/Users/User/AppData/Local/fnm_multishells/20128_1771488837711',
 * 	version: 'v24.13.1'
 * }
 * ```
 */
export interface IDetectFnmByAllResult extends Omit<IDetectFnmByResult, 'detectedBy'>
{
	/**
	 * 偵測來源陣列：所有成功偵測到 fnm 的偵測方式
	 */
	detectedBy: IEnumDetectFnmBy[];
}

/**
 * fnm 使用的三種路徑形態：multishell 臨時目錄、別名目錄與 node 版本安裝目錄
 */
export const enum EnumDetectFnmPathType
{
	/** multishell 臨時目錄 */
	fnm_multishells = 'fnm_multishells',
	/** 別名目錄 */
	aliases = 'aliases',
	/** node 版本安裝目錄 */
	node_versions = 'node-versions',
}

/**
 * 偵測 fnm 路徑類型的核心函數：依路徑特徵比對，
 * 判斷是否為 fnm_multishells、aliases 或 node-versions 路徑
 *
 * @param normalizedFnmPath - 已正規化的 fnm 路徑
 * @param inDeep - 是否深入偵測（保留參數）
 * @returns 對應的路徑類型資訊；三種模式皆不符時回傳 undefined
 *
 * @example
 * ```ts
 * // fnm_multishells 路徑
 * _detectFnmPathTypeCore('C:/Users/User/AppData/Local/fnm_multishells/20128_1771488837711')
 * // 回傳：{ fnmPathType: 'fnm_multishells', fnmPath: '...', multishellKey: '20128_1771488837711', ... }
 * ```
 */
export function _detectFnmPathTypeCore(normalizedFnmPath: string, inDeep?: boolean)
{
	/**
	 * 空字串或 undefined 略過比對並回傳 undefined，
	 * 讓呼叫端能以 falsy 判斷「非 fnm 路徑」
	 */
	if (normalizedFnmPath?.length)
	{
		/**
		 * 以條件式賦值保存比對結果，捕獲組 (capture group) 可直接用於回傳值
		 */
		let m: RegExpMatchArray;

		/**
		 * 比對 fnm_multishells 路徑模式：.../fnm_multishells/{key}
		 */
		if (m = normalizedFnmPath.match(/((.+\/fnm_multishells)\/([^/]+))/))
		{
			return {
				fnmPathType: EnumDetectFnmPathType.fnm_multishells as const,
				fnmPath: m[1],
				multishellKey: m[3],
				multishellPath: m[1],
				multishellDir: m[2],
			}
		}
		/**
		 * 比對 aliases 路徑模式：.../fnm/aliases/{name}
		 */
		else if (m = normalizedFnmPath.match(/((.+\/fnm)\/aliases\/([^/]+))/))
		{
			return {
				fnmPathType: EnumDetectFnmPathType.aliases as const,
				fnmPath: m[1],
				fnmDir: m[2],
				aliasesName: m[3],
				aliasesPath: m[1],
			}
		}
		/**
		 * 比對 node-versions 路徑模式：.../fnm/node-versions/{version}/installation
		 */
		else if (m = normalizedFnmPath.match(/((.+\/fnm)\/node-versions\/([^/]+)\/installation)/))
		{
			return {
				fnmPathType: EnumDetectFnmPathType.node_versions as const,
				fnmPath: m[1],
				fnmDir: m[2],
				version: m[3],
				installationPath: m[1],
			}
		}

		/**
		 * 三種模式皆不符（非 fnm 路徑）時不組裝結果，
		 * 維持回傳 undefined，讓呼叫端以 falsy 判定「未偵測到」
		 */
	}
}

/**
 * 偵測 fnm 路徑類型的對外介面：先將路徑正規化再呼叫核心函數
 *
 * @param normalizedFnmPath - fnm 路徑（會自動正規化）
 * @param inDeep - 是否深入偵測（保留參數）
 * @returns 路徑類型資訊；非 fnm 路徑時回傳 undefined
 */
export function detectFnmPathType(normalizedFnmPath: string, inDeep?: boolean)
{
	return _detectFnmPathTypeCore(normalize(normalizedFnmPath), inDeep);
}

/**
 * 組出 node-versions 根目錄路徑：{fnmDir}/node-versions
 *
 * @param fnmDir - fnm 主目錄
 * @returns node-versions 根目錄路徑
 *
 * @example
 * ```ts
 * _toFnmPathNodeVersionsRoot('C:/Users/User/AppData/Roaming/fnm')
 * // 回傳：'C:/Users/User/AppData/Roaming/fnm/node-versions'
 * ```
 */
export function _toFnmPathNodeVersionsRoot(fnmDir: string)
{
	return join(fnmDir, EnumDetectFnmPathType.node_versions)
}

/**
 * 組出特定 Node.js 版本的安裝目錄路徑：{fnmDir}/node-versions/{version}/installation
 *
 * @param fnmDir - fnm 主目錄
 * @param nodeVersion - Node.js 版本字串
 * @returns 完整的安裝路徑
 *
 * @example
 * ```ts
 * _toFnmPathNodeVersion('C:/Users/User/AppData/Roaming/fnm', 'v24.13.1')
 * // 回傳：'C:/Users/User/AppData/Roaming/fnm/node-versions/v24.13.1/installation'
 * ```
 */
export function _toFnmPathNodeVersion(fnmDir: string, nodeVersion: string)
{
	return join(_toFnmPathNodeVersionsRoot(fnmDir), nodeVersion, 'installation')
}

/**
 * fnm 常見別名 (alias) 名稱：預設、最新與最新 LTS 版本
 */
export const enum EnumDetectFnmPathAliases
{
	/** 預設 Node.js 版本別名 */
	default = 'default',
	/** 最新 Node.js 版本別名 */
	latest = 'latest',
	/** 最新 LTS（Long Term Support）版本別名 */
	lts_latest = 'lts-latest',
}

/**
 * 依路徑類型建構對應的 fnm 路徑
 *
 * @param fnmPathType - 路徑類型與相關資訊
 * @returns 對應的 fnm 路徑；未知類型回傳 undefined
 */
export function toFnmPath(fnmPathType: ITSPartialPick<ReturnType<typeof detectFnmPathType>, 'fnmPathType' | 'fnmPath' | 'multishellKey' | 'fnmDir' | 'aliasesName' | 'version'>)
{
	/**
	 * 依路徑類型分派到對應的建構函式；
	 * 未列出的類型回傳 undefined（刻意不處理未知型別）
	 */
	switch (fnmPathType.fnmPathType)
	{
		/**
		 * multishell 路徑由基礎目錄加工作階段鍵值組成
		 */
		case EnumDetectFnmPathType.fnm_multishells:
			return _toFnmPathMultishell(fnmPathType.fnmPath, fnmPathType.multishellKey);
		/**
		 * 別名路徑由 fnm 主目錄加別名組成
		 */
		case EnumDetectFnmPathType.aliases:
			return _toFnmPathAliases(fnmPathType.fnmDir, fnmPathType.aliasesName);
		/**
		 * 安裝路徑由 Node.js 版本推算
		 */
		case EnumDetectFnmPathType.node_versions:
			return _toFnmPathNodeVersion(fnmPathType.fnmDir, fnmPathType.version);
	}
}

/**
 * 組出 multishell 路徑：基礎目錄加工作階段鍵值
 *
 * @param fnmDir - multishell 基礎目錄
 * @param name - multishell 鍵值（工作階段識別碼）
 * @returns 完整的 multishell 路徑
 *
 * @example
 * ```ts
 * _toFnmPathMultishell('C:/Users/User/AppData/Local/fnm_multishells', '20128_1771488837711')
 * // 回傳：'C:/Users/User/AppData/Local/fnm_multishells/20128_1771488837711'
 * ```
 */
export function _toFnmPathMultishell(fnmDir: string, name: string)
{
	return join(fnmDir, name)
}

/**
 * 組出 aliases 根目錄路徑：{fnmDir}/aliases
 *
 * @param fnmDir - fnm 主目錄
 * @returns aliases 根目錄路徑
 *
 * @example
 * ```ts
 * _toFnmPathAliasesRoot('C:/Users/User/AppData/Roaming/fnm')
 * // 回傳：'C:/Users/User/AppData/Roaming/fnm/aliases'
 * ```
 */
export function _toFnmPathAliasesRoot(fnmDir: string)
{
	return join(fnmDir, EnumDetectFnmPathType.aliases)
}

/**
 * 組出別名路徑：aliases 根目錄加別名
 *
 * @param fnmDir - fnm 主目錄
 * @param name - 別名名稱
 * @returns 完整的別名路徑
 *
 * @example
 * ```ts
 * _toFnmPathAliases('C:/Users/User/AppData/Roaming/fnm', 'default')
 * // 回傳：'C:/Users/User/AppData/Roaming/fnm/aliases/default'
 * ```
 */
export function _toFnmPathAliases(fnmDir: string, name: string | ITSTypeAndStringLiteral<EnumDetectFnmPathAliases>)
{
	return join(_toFnmPathAliasesRoot(fnmDir), name)
}

/**
 * 將 fillFrom 的屬性併入 source，僅填補尚未定義的欄位，不覆蓋既有值
 *
 * @template T - 目標物件型別
 * @template R - 提供缺值的物件型別
 * @param source - 待填補的目標物件
 * @param fillFrom - 提供缺值的來源物件；偵測失敗時可能為 undefined
 * @returns 併入後的物件
 */
export function _fillMergeRecord<T extends Record<string, any>, R extends Record<string, any>>(source: T, fillFrom: R)
{
	/**
	 * fillFrom 可能為 undefined（偵測失敗時），此時直接回傳 source
	 */
	if (fillFrom)
	{
		/**
		 * 逐一走訪 fillFrom 的鍵，只補上 source 尚未定義的欄位，
		 * 以保留偵測流程中已取得的優先資訊
		 */
		for (const key in fillFrom)
		{
			/**
			 * 只在 source 沒有此鍵時才填充；
			 * `??=` 確保既有的非 null 定義值（含 falsy）不會被覆蓋
			 */
			// @ts-ignore
			if (fillFrom[key]) source[key] ??= fillFrom[key];
		}
	}

	return source as any as ITSOverwrite<R, T>
}


/**
 * 經由 process.execPath 偵測 fnm 環境：
 * 執行檔路徑通常包含 "fnm_multishells"，或位於 fnm 目錄下的 node-versions、aliases
 *
 * @param execPath - Node.js 執行檔路徑，預設 process.execPath
 * @param nodeVersion - Node.js 版本，預設 process.version
 * @returns 包含路徑資訊的偵測結果
 *
 * @example
 * ```ts
 * const result = detectFnmByExecPath();
 * // execPath 例：'C:/Users/User/AppData/Local/fnm_multishells/7064_1771483456556/node.exe'
 * // 回傳：{ isFnm: true, fnmPathType: 'fnm_multishells', ... }
 * ```
 */
export function detectFnmByExecPath(execPath: string = process.execPath, nodeVersion: string = process.version): IDetectFnmByExecPathResult
{
	/**
	 * 以 upath2 統一路徑為 Unix 風格，
	 * 否則 Windows 反斜線會使後續正規表示式 (Regex) 比對失敗
	 */
	const normalizedExecPath = normalize(execPath);

	/**
	 * 解析路徑類型；找不到 fnm 路徑特徵時得到 undefined，稍後轉為 isFnm: false
	 */
	let fnmPathType = detectFnmPathType(normalizedExecPath);

	return sortDetectFnmByResult(_handleDetectFnmByResult(EnumDetectFnmBy.execpath, fnmPathType, nodeVersion));
}

/**
 * 處理偵測結果的共通函數：依路徑類型解析相關路徑資訊，並以 realpathSync 取得真實路徑
 *
 * @template T - 偵測方法型別
 * @param detectedBy - 偵測來源標記
 * @param fnmPathType - 偵測到的 fnm 路徑類型資訊
 * @param nodeVersion - Node.js 版本
 * @returns 完整的偵測結果
 */
export function _handleDetectFnmByResult<T extends EnumDetectFnmBy>(detectedBy: T, fnmPathType: ReturnType<typeof detectFnmPathType>, nodeVersion?: string): IDetectFnmByResult<T>
{

	/**
	 * 從路徑型別判斷是否為 fnm 環境；以 `!!` 將 undefined 正規化成布林值
	 */
	const isFnm = !!fnmPathType?.fnmPathType;

	/** 以 realpathSync 解析符號連結後的真實路徑 */
	let fnmPathReal: string;
	/** 路徑是否存在；null 表示尚未檢查（有別於 false） */
	let exists: boolean = null;
	/** 預設別名路徑 */
	let aliasesDefaultPath: string;
	/** 預設別名的真實路徑 */
	let aliasesDefaultPathReal: string;
	/** aliases 根目錄路徑 */
	let aliasesRootPath: string;
	/** node-versions 根目錄路徑 */
	let nodeVersionsRootPath: string;

	/** 真實路徑是否與預設別名相同 */
	let isSameAsAliasDefault: boolean;

	/**
	 * 僅在確認為 fnm 環境時解析路徑；
	 * 非 fnm 環境跳過所有解析，回傳最基本結果
	 */
	if (isFnm === true)
	{
		/** 由解析後真實路徑再次比對出的路徑型別 */
		let fnmPathType2: ReturnType<typeof detectFnmPathType>;

		/**
		 * 以 realpathSync 解析真實路徑；
		 * 路徑可能已不存在（multishell 為臨時目錄），
		 * 失敗時保留原本的偵測結果、不中斷流程
		 */
		try {
			fnmPathReal = normalize(realpathSync(fnmPathType.fnmPath));
			fnmPathType2 = _detectFnmPathTypeCore(fnmPathReal);

			/**
			 * 尚未設定 fnmDir 時填入；
			 * `??=` 避免覆蓋已由路徑比對取得的值
			 */
			fnmPathType.fnmDir ??= fnmPathType2.fnmDir;
		} catch { }

		/**
		 * 依路徑類型分支；
		 * 目前三種型別皆無額外動作，保留 switch 作為型別擴充點
		 */
		switch (fnmPathType.fnmPathType)
		{
			case EnumDetectFnmPathType.fnm_multishells:
				/**
				 * multishell 為臨時符號連結，
				 * 依賴後續的 realpathSync 與 exists 檢查
				 */
				break;

			case EnumDetectFnmPathType.node_versions:
				/**
				 * 已是最終安裝路徑，無需再推導
				 */
				break;

			case EnumDetectFnmPathType.aliases:
				/**
				 * 別名的真實路徑會指向 node-versions 安裝目錄
				 */
				break;
		}

		/**
		 * 真實路徑類型與偵測類型不同時合併額外資訊，
		 * 例如 aliases 解析後指向 node-versions，可補上安裝路徑等欄位
		 */
		if (fnmPathType2 && fnmPathType2.fnmPathType !== fnmPathType.fnmPathType)
		{
			_fillMergeRecord(fnmPathType, fnmPathType2);
		}

		/**
		 * 解析後非 node-versions 路徑時嘗試推算 installationPath；
		 * multishell 等路徑無法直接得知安裝目錄，需另行推算
		 */
		if (fnmPathType2?.fnmPathType !== EnumDetectFnmPathType.node_versions)
		{
			/**
			 * 從 fnmPathType.fnmDir 與 nodeVersion 推算 installationPath，
			 * 兩者缺一就組不出安裝路徑
			 */
			if (fnmPathType.fnmDir && nodeVersion)
			{
				fnmPathType2 = _detectFnmPathTypeCore(_toFnmPathNodeVersion(fnmPathType.fnmDir, nodeVersion));

				_fillMergeRecord(fnmPathType, fnmPathType2);
			}
		}

		/**
		 * 檢查解析後的路徑是否存在；
		 * 路徑已失效（例如 shell 工作階段結束）時為 false
		 */
		exists = pathExistsSync(fnmPathReal);

		/**
		 * 由 fnmDir 推導 aliases 與 node-versions 的根目錄路徑；
		 * 無 fnmDir 時 `&&` 結果為 falsy，兩欄位維持 undefined
		 */
		aliasesRootPath = fnmPathType.fnmDir && _toFnmPathAliasesRoot(fnmPathType.fnmDir);
		nodeVersionsRootPath = fnmPathType.fnmDir && _toFnmPathNodeVersionsRoot(fnmPathType.fnmDir);

		/**
		 * 計算預設別名路徑；
		 * 無 fnmDir 時 `&&` 結果為 falsy，不會被採用
		 */
		aliasesDefaultPath = (fnmPathType.fnmDir) && _toFnmPathAliases(fnmPathType.fnmDir, EnumDetectFnmPathAliases.default);

		/**
		 * 解析預設別名的真實路徑；
		 * 別名可能尚未建立，try/catch 失敗時僅略過比對
		 */
		try {
			aliasesDefaultPathReal = normalize(realpathSync(aliasesDefaultPath));

			isSameAsAliasDefault = aliasesDefaultPathReal && aliasesDefaultPathReal === fnmPathReal;
		} catch { }
	}

	/**
	 * 以 _fillMergeRecord 併入路徑型別資訊；
	 * source 中已定義的欄位優先，偵測細節只用來補空缺
	 */
	return _fillMergeRecord({
		isFnm,
		detectedBy,
		fnmPathReal,
		exists,
		aliasesDefaultPath,
		aliasesDefaultPathReal,
		aliasesRootPath,
		nodeVersionsRootPath,
		isSameAsAliasDefault,
	}, fnmPathType);
}




/**
 * 經由環境變數偵測 fnm 環境：檢查 FNM_DIR 或 FNM_MULTISHELL_PATH 是否存在
 *
 * @param env - 環境變數物件，預設 process.env
 * @param nodeVersion - Node.js 版本，預設 process.version
 * @returns 包含路徑資訊的偵測結果
 *
 * @example
 * ```ts
 * const result = detectFnmByEnv(process.env);
 * // 有 FNM_MULTISHELL_PATH 時以該路徑偵測
 * // 否則以 FNM_DIR 加上 nodeVersion 推算
 * ```
 */
export function detectFnmByEnv(env: IDetectFnmByEnv = process.env, nodeVersion: string = process.version): IDetectFnmByEnvResult
{
	/**
	 * 解析 FNM_MULTISHELL_PATH 的路徑類型；
	 * 變數未設定時 `&&` 回傳 falsy，等同「未偵測到」
	 */
	let fnmPathType = env.FNM_MULTISHELL_PATH && detectFnmPathType(env.FNM_MULTISHELL_PATH);

	/**
	 * FNM_MULTISHELL_PATH 無結果時改以 FNM_DIR 加上 nodeVersion 推算；
	 * 兩者皆存在才組得出 node-versions 安裝路徑
	 */
	if (!fnmPathType && env.FNM_DIR && nodeVersion)
	{
		fnmPathType = detectFnmPathType(_toFnmPathNodeVersion(env.FNM_DIR, nodeVersion));
	}

	return sortDetectFnmByResult(_handleDetectFnmByResult(EnumDetectFnmBy.env, fnmPathType, nodeVersion));
}



/**
 * 依指定順序重排偵測結果物件的 key，方便閱讀
 *
 * @template T - 結果物件型別
 * @param result - 偵測結果物件
 * @returns 排序後的結果物件
 */
export function sortDetectFnmByResult<T extends Partial<Omit<IDetectFnmByResult, 'detectedBy'>>>(result: T)
{
	return sortObjectKeys(result, {
		keys: [
			'isFnm',
			'detectedBy',
			'fnmPathType',
			'exists',
			'isSameAsAliasDefault',
			'fnmPath',
			'fnmPathReal',
			'fnmDir',
		],
	});
}

/**
 * 快速判斷當前程序是否在 fnm 下執行的便利函數，僅回傳布林值
 *
 * @returns 偵測到 fnm 時為 true，否則 false
 *
 * @example
 * ```ts
 * if (isFNM()) {
 *   console.log('Running under fnm');
 * }
 * ```
 */
export function isFNM()
{
	return detectFnmByExecPath(process.execPath, null).isFnm
}

/**
 * detectFnmByAll 的輸入參數型別
 */
export type IDetectFnmByAllInput = {
	/** Node.js 執行檔路徑 */
	execPath: string,
	/** 環境變數物件 */
	env: IDetectFnmByEnv,
	/** Node.js 版本字串 */
	version: string,
}

/**
 * 同時以 execpath 與 env 兩種方式偵測 fnm 環境，
 * 回傳結合結果與實際成功偵測的方式
 *
 * @param pc - 包含 execPath、env、version 的輸入物件，預設 process
 * @returns 包含偵測來源的結合偵測結果
 *
 * @example
 * ```ts
 * const result = detectFnmByAll();
 * // result.detectedBy 可能為 ['execpath']、['env']、['execpath', 'env'] 或 []
 * // 任一方式成功時 result.isFnm 為 true
 * ```
 */
export function detectFnmByAll(pc: IDetectFnmByAllInput = process)
{
	/**
	 * 以 detectFnmByExecPath 執行 execpath 偵測
	 */
	const execPathResult = detectFnmByExecPath(pc.execPath);

	/**
	 * 以 detectFnmByEnv 執行 env 偵測
	 */
	const envResult = detectFnmByEnv(pc.env);

	/**
	 * 合併後的結果；以 `??=` 讓先成功者為主體、後成功者只補空缺
	 */
	let merged: ReturnType<typeof detectFnmByExecPath & typeof envResult>;

	/**
	 * 收集偵測來源：
	 * 依實際成功的順序記錄，供呼叫端判斷結果可信度
	 */
	const detectedBy: IEnumDetectFnmBy[] = [];

	/**
	 * execpath 偵測成功時記錄來源，並以該結果為合併主體
	 */
	if (execPathResult.isFnm) {
		detectedBy.push(execPathResult.detectedBy);

		// @ts-ignore
		merged ??= _fillMergeRecord(execPathResult, envResult);
	}

	/**
	 * env 偵測成功時記錄來源；尚無主體時以該結果為合併主體
	 */
	if (envResult.isFnm) {
		detectedBy.push(envResult.detectedBy);

		// @ts-ignore
		merged ??= _fillMergeRecord(envResult, execPathResult);
	}

	/**
	 * 兩種方式皆未成功時預設採用 execPathResult；
	 * execPathResult 恆為物件，可保證 merged 一定有值
	 */
	// @ts-ignore
	merged ??= execPathResult || envResult

	/**
	 * 任一方式成功即表示偵測到 fnm
	 */
	const isFnm = execPathResult.isFnm || envResult.isFnm;

	return sortDetectFnmByResult(_fillMergeRecord({
		isFnm,
		detectedBy,
	}, merged));
}

/**
 * fnm 別名
 */
const enum EnumDetectFnmAliasesName
{
	default = 'default',
	latest = 'latest',
	ltsLatest = 'lts-latest',
}

export type IDetectFnmAliasesName = EnumDetectFnmAliasesName | (string & {});

/**
 * 別名與已安裝版本的對照表 (Result)：
 *
 * - aliases：別名名稱 → 對應版本
 * - versions：版本 → 安裝目錄路徑
 */
export type IDetectFnmAliasesVersionsResult = {
	/** 別名名稱 → 對應版本 */
	aliases: ITSPartialRecord<IDetectFnmAliasesName, string & {}>,
	/** 版本 → 安裝目錄路徑 */
	versions: Record<string & {}, string>,
}

/**
 * 偵測 fnm 的別名與已安裝版本：
 * 讀取 aliases 目錄下各別名（經 realpath 解析指向的版本），
 * 以及 node-versions 目錄下含 installation 的版本目錄
 *
 * @param fnmDir - fnm 主目錄；未傳入時自動由偵測結果取得
 * @returns 別名與版本兩張對照表；fnmDir 未知時回傳空表
 *
 * @example
 * ```ts
 * const { aliases, versions } = detectFnmAliasesAndVersions();
 * // aliases: { default: 'v24.13.1' }
 * // versions: { 'v24.13.1': 'C:/Users/User/AppData/Roaming/fnm/node-versions/v24.13.1/installation' }
 * ```
 */
export function detectFnmAliasesAndVersions(fnmDir?: string): IDetectFnmAliasesVersionsResult
{
	const aliases: Record<string, string> = {};
	const versions: Record<string, string> = {};

	/**
	 * 未提供 fnmDir 時自動由偵測系列結果取得；
	 * 仍未知（非 fnm 環境）時維持空表
	 */
	fnmDir ??= detectFnmByAll().fnmDir;

	if (fnmDir)
	{
		/**
		 * 收錄 node-versions 下含 installation 子目錄的版本；
		 * 非版本目錄（如散落檔案）因無 installation 而被略過
		 */
		const nodeVersionsRoot = _toFnmPathNodeVersionsRoot(fnmDir);

		if (pathExistsSync(nodeVersionsRoot))
		{
			for (const version of readdirSync(nodeVersionsRoot))
			{
				const installationPath = join(nodeVersionsRoot, version, 'installation');

				if (pathExistsSync(installationPath))
				{
					versions[version] = normalize(installationPath);
				}
			}
		}

		/**
		 * 別名經 realpath 解析後比對路徑型別取得所指向的版本；
		 * 指向 fnm 之外（如系統 node）或已失效的別名略過，
		 * 失效路徑由 try/catch 接住不中斷整批掃描
		 */
		const aliasesRoot = _toFnmPathAliasesRoot(fnmDir);

		if (pathExistsSync(aliasesRoot))
		{
			for (const name of readdirSync(aliasesRoot))
			{
				try {
					const fnmPathType = detectFnmPathType(realpathSync(join(aliasesRoot, name)));

					if (fnmPathType?.fnmPathType === EnumDetectFnmPathType.node_versions && fnmPathType.version)
					{
						aliases[name] = fnmPathType.version;
					}
				} catch { }
			}
		}
	}

	const aliasesVersions: IDetectFnmAliasesVersionsResult = { aliases, versions };

	return aliasesVersions;
}

export default detectFnmByExecPath
