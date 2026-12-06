/**
 * package.json scripts 自動設定模組
 *
 * 依 rootData 表達的專案角色（根目錄 / workspace / 一般套件）套用對應的預設腳本與修復規則，
 * 作為各初始化與修復流程取得 scripts 預設值的統一入口
 */
import { IPackageJson } from '@ts-type/package-dts/package-json';
import { IFindRootReturnType } from '@yarn-tool/find-root';
import { EnumScriptsEntry, scriptsEntryIsNoTestSpecified } from './scripts';
import { isDummyEchoMaybe, isDummyEchoMaybeOrEmpty } from '../util/scripts/dummy';
import { defaultPkgScripts, defaultPkgNotOldExists } from '../preset/scripts/pkg-scripts';
import { defaultRootScripts } from '../preset/scripts/root-scripts';
import { defaultWorkspaceRootScripts } from '../preset/scripts/ws-root-scripts';
import { fillDummyScripts } from '../preset/scripts/dummy';

/** 已初始化的 scripts 物件型別 */
type IScripts = NonNullable<IPackageJson['scripts']>;

/** 預設腳本補齊的選項 */
export interface IFillScriptsOptions
{
	/** 跳過預設腳本補齊，僅確保 scripts 物件存在 */
	noFillScripts?: boolean;
}

/**
 * 統一處理 noFillScripts 與 scripts 初始化：
 * noFillScripts 時略過補齊、僅確保 scripts 物件存在，
 * 否則建立已初始化的 scripts 後交由 fill 補齊缺失腳本
 */
function _fixScriptsAuto(scripts: IPackageJson['scripts'], options: IFillScriptsOptions | undefined, fill: (scripts: IScripts) => void): IScripts
{
	if (options?.noFillScripts)
	{
		return scripts ?? {};
	}

	const _scripts: IScripts = scripts ?? {};

	fill(_scripts);

	return _scripts;
}

/**
 * 以 source 補齊尚不存在的腳本鍵（??=），不覆寫既有值
 */
function _fillMissingScripts(scripts: IScripts, source: Record<string, string>): IScripts
{
	Object
		.entries(source)
		.forEach(([key, value]) =>
		{
			scripts[key] ??= value;
		})
	;

	return scripts;
}

/**
 * 取得 workspace 根目錄的預設腳本並補上 dummy 佔位生命週期腳本，
 * prefix 作為 echo 前綴，用於區分腳本的來源
 */
function _workspaceRootScripts(prefix?: string)
{
	return fillDummyScripts(defaultWorkspaceRootScripts(), prefix);
}

/**
 * 移除「未指定測試」的佔位 test 腳本
 *
 * 佔位訊息代表測試尚未設定，留著會掩蓋後續補上的真實測試腳本
 *
 * @param scripts - package.json 的 scripts 欄位
 * @returns 原地修改後的 scripts
 */
export function removeNoTestSpecifiedScript(scripts: IPackageJson['scripts'])
{
	if (scripts && scriptsEntryIsNoTestSpecified(scripts.test))
	{
		delete scripts.test;
	}

	return scripts;
}

/**
 * 依 rootData 補齊一般套件的預設腳本並修復 preversion
 *
 * @param scripts - package.json 的 scripts 欄位
 * @param rootData - 根目錄資訊，用於判定是否為根套件
 * @param options - 補齊選項
 * @returns 補齊後的 scripts
 */
export function fixPkgScriptsAuto(scripts: IPackageJson['scripts'], rootData: IFindRootReturnType, options?: IFillScriptsOptions): IScripts
{
	return _fixScriptsAuto(scripts, options, (_scripts) =>
	{
		/**
		 * 預設腳本僅補上尚不存在的鍵，
		 * 讓使用者自訂的同名腳本不被預設值覆蓋
		 */
		_fillMissingScripts(_scripts, defaultPkgScripts());

		/**
		 * 非根套件：preversion 缺失或僅是 dummy echo 時，
		 * 補上會實際執行測試的 preversion，避免發布前未經驗證
		 */
		if (!rootData.isRoot && !_scripts['_preversion']?.length && isDummyEchoMaybeOrEmpty(_scripts.preversion))
		{
			_scripts.preversion = EnumScriptsEntry.preversion;
		}
	});
}

/**
 * 補齊 workspace 根目錄的預設腳本
 *
 * 只填補尚不存在的腳本，不覆寫使用者自訂的同名腳本
 *
 * @param scripts - package.json 的 scripts 欄位
 * @param options - 補齊選項
 * @returns 補齊後的 scripts
 */
export function fixWsRootScriptsAuto(scripts: IPackageJson['scripts'], options?: IFillScriptsOptions): IScripts
{
	return _fixScriptsAuto(scripts, options, (_scripts) =>
	{
		_fillMissingScripts(_scripts, createWorkspaceRootScripts());

		if (isDummyEchoMaybe(scripts?.version))
		{
			_scripts.version = EnumScriptsEntry.VERSION_LERNA;
		}
	});
}

/**
 * 建立新 workspace 根目錄專用的預設 scripts
 *
 * 以 workspace 根目錄預設腳本為底，再補上 dummy 佔位的生命週期腳本，
 * 已存在的腳本不會被覆蓋
 *
 * @returns 可直接寫入 package.json 的 scripts
 */
export function createWorkspaceRootScripts()
{
	return _workspaceRootScripts('workspaces');
}

/**
 * 建立專案初始化流程共用的 scripts 模板
 *
 * 依 rootData 的角色補上對應腳本：
 *
 * - 單一專案根目錄：合併根目錄專用的發布與版本腳本
 * - workspaces 根目錄：腳本交由 workspaces 設定管理，不額外追加
 * - 一般套件：維持共用模板
 *
 * @param rootData - 根目錄資訊
 * @returns 共用 scripts 模板
 */
export function createSharedScriptsAuto(rootData: IFindRootReturnType)
{
	/** 預設測試腳本：尚無測試時以佔位訊息提示 */
	let sharedScript: IScripts = {
		// "test": EnumScriptsEntry.NO_TEST_SPECIFIED,
		"test": EnumScriptsEntry.DEFAULT_TEST,
	};

	/** 補上 dummy 佔位的生命週期腳本 */
	fillDummyScripts(sharedScript);

	/**
	 * 單一專案根目錄：prepublishOnly 接續 preversion，
	 * 讓發布前先跑一次版本遞增流程
	 */
	if (rootData.isRoot && !rootData.isWorkspace)
	{
		if (isDummyEchoMaybe(sharedScript.prepublishOnly))
		{
			delete sharedScript.prepublishOnly;
		}
		sharedScript.prepublishOnly ??= EnumScriptsEntry.RUN_PREVERSION;
	}

	if (rootData.hasWorkspace)
	{
		if (rootData.isPkg)
		{
			if (isDummyEchoMaybe(sharedScript.version))
			{
				delete sharedScript.version;
			}
			sharedScript.version ??= EnumScriptsEntry.VERSION_LERNA;
		}
	}
	else if (rootData.isRoot)
	{
		sharedScript = {
			...sharedScript,
			...defaultRootScripts(),
		};
	}

	/**
	 * preversion 先保留 echo 提示，再接上會實際執行測試的指令
	 */
	sharedScript.preversion = [
		"echo preversion",
		EnumScriptsEntry.preversion,
	].join(' && ');

	return sharedScript;
}

/**
 * 為新建立的套件補上完整預設腳本
 *
 * 以新套件專用的完整預設腳本為底，套用共用模板，僅補上尚不存在的腳本
 *
 * @param scripts - package.json 的 scripts 欄位
 * @param sharedScript - 共用 scripts 模板
 * @returns 補齊後的 scripts
 */
export function fillNewPackageScriptsAuto(scripts: IPackageJson['scripts'], sharedScript: IPackageJson['scripts']): IScripts
{
	return _fillMissingScripts(scripts ?? {}, {
		...defaultPkgNotOldExists(),
		...sharedScript,
	});
}
