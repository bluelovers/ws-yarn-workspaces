import { detectFnmAliasesAndVersions, detectFnmByExecPath, EnumDetectFnmPathAliases, IDetectFnmAliasesName, IDetectFnmAliasesVersionsResult } from '@yarn-tool/fnm-detect';
import { readPackageJson } from '@ts-type/package-dts';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { globStream } from 'fast-glob';
import { rcompare } from 'semver';
import { join } from 'upath2';

/**
 * 套件列表的特殊選項值：(none) 表示不遷移，all 表示清單內全部套件
 */
export const enum EnumFnmMigrationPick
{
	none = '(none)',
	all = 'all',
}

/**
 * 安裝時是否附帶版本號的選項值
 */
export const enum EnumFnmMigrationVersionPin
{
	without = 'without',
	with = 'with',
}

/**
 * 版本安裝目錄內已安裝的全域套件
 */
export interface IFnmInstalledPackage
{
	/** 套件名稱 */
	name: string;
	/** 該版本內安裝的套件版本 */
	version: string;
	/** npm 安裝規格 name@version */
	spec: string;
}

/**
 * 取得 fnm 別名與已安裝版本對照表；
 * 未偵測到 fnm 或無已安裝版本時回傳 undefined
 */
export function _getFnmMigrateVersions(): IDetectFnmAliasesVersionsResult | undefined
{
	const fnmData = detectFnmByExecPath();
	const detectMap = detectFnmAliasesAndVersions(fnmData.fnmDir);

	return Object.keys(detectMap.versions).length ? detectMap : undefined;
}

/**
 * 以別名或版本號解析版本：
 * 先把輸入當作別名查 aliases，查無則視為版本號本身；
 * 未指定時以 default 別名解析
 *
 * @param detectMap - 別名與已安裝版本對照表
 * @param name - 別名名稱或版本號；省略時為 default
 * @returns 解析出的版本；非別名時為輸入值本身
 */
export function _resolveFnmMigrateVersion(detectMap: IDetectFnmAliasesVersionsResult, name?: IDetectFnmAliasesName): string
{
	const aliasOrName = name ?? EnumDetectFnmPathAliases.default;

	return detectMap.aliases[aliasOrName] ?? aliasOrName;
}

/**
 * 以別名或版本號解析安裝目錄路徑
 *
 * @param detectMap - 別名與已安裝版本對照表
 * @param name - 別名名稱或版本號；省略時為 default
 * @returns 安裝目錄路徑；查無對應版本時為 undefined
 */
export function _resolveFnmMigratePath(detectMap: IDetectFnmAliasesVersionsResult, name?: IDetectFnmAliasesName): string | undefined
{
	const version = _resolveFnmMigrateVersion(detectMap, name);

	return detectMap.versions[version];
}

/**
 * 排序版本清單：default 別名指向的版本優先，
 * 其餘依 semver 由新至舊
 *
 * @param versions - 已安裝版本
 * @param aliases - 別名對照，用於找出 default 指向的版本
 * @returns 排序後的版本清單
 */
export function _sortFnmMigrateVersions(versions: readonly string[], aliases: IDetectFnmAliasesVersionsResult['aliases']): string[]
{
	const defaultVersion = aliases[EnumDetectFnmPathAliases.default];

	return [...versions].sort((a, b) =>
	{
		/**
		 * default 指向的版本固定排最前，優先於版本號比較
		 */
		if (a === defaultVersion)
		{
			return -1;
		}

		if (b === defaultVersion)
		{
			return 1;
		}

		/**
		 * semver rcompare 由大到小；release 先於 pre-release，
		 * 版本相同時回傳 0，由穩定排序維持原有順序
		 */
		return rcompare(a, b);
	});
}

/**
 * 版本安裝目錄下的全域 node_modules：
 * Windows 的 npm prefix 直接放在安裝目錄下，POSIX 則位於 lib/node_modules
 */
export function _getFnmNodeModulesRoot(installationRoot: string): string
{
	const windowsStyleRoot = join(installationRoot, 'node_modules');

	return existsSync(windowsStyleRoot) ? windowsStyleRoot : join(installationRoot, 'lib/node_modules');
}

/**
 * 列出版本安裝目錄內已安裝的全域套件，依名稱排序
 *
 * @param installationRoot - 版本安裝目錄
 * @returns 已安裝套件清單；目錄不存在時回傳空清單
 */
export async function _listFnmInstalledPackages(installationRoot: string): Promise<IFnmInstalledPackage[]>
{
	const nodeModulesRoot = _getFnmNodeModulesRoot(installationRoot);
	const list: IFnmInstalledPackage[] = [];

	if (!existsSync(nodeModulesRoot))
	{
		return list;
	}

	/**
	 * 只比對單層與 scoped 雙層的 package.json，避免深入遞迴子依賴；
	 * npm 本體隨 Node 附帶、非使用者安裝，予以排除
	 */
	for await (const pkgFile of globStream([
		'@*/*/package.json',
		'*/package.json',
	], {
		cwd: nodeModulesRoot,
		absolute: true,
		ignore: ['npm/**'],
	}))
	{
		/**
		 * globStream 的元素型別含 Buffer，統一轉為字串路徑
		 */
		const pkg = readPackageJson(String(pkgFile));

		if (pkg.name && pkg.version)
		{
			list.push({
				name: pkg.name,
				version: pkg.version,
				spec: `${pkg.name}@${pkg.version}`,
			});
		}
	}

	return list.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * 依勾選結果取出待遷移的套件：
 * 選到「全部」即整批，選到 (none) 或未勾選則為空，其餘為勾選的個別套件
 *
 * @param picked - 使用者勾選的套件名稱
 * @param packages - 版本A的已安裝套件清單
 * @returns 勾選命中的套件；查無對應者略過
 */
export function _pickFnmInstalledPackages(picked: readonly string[], packages: readonly IFnmInstalledPackage[]): IFnmInstalledPackage[]
{
	if (picked.includes(EnumFnmMigrationPick.all))
	{
		return [...packages];
	}

	if (picked.includes(EnumFnmMigrationPick.none))
	{
		return [];
	}

	/**
	 * 勾選值為套件名稱，對回清單取得版本資訊；
	 * 查無對應者（選項皆來自該清單，理論上不會發生）直接略過
	 */
	const byName = new Map<string, IFnmInstalledPackage>(packages.map(pkg => [pkg.name, pkg]));
	const selected: IFnmInstalledPackage[] = [];

	for (const name of picked)
	{
		const pkg = byName.get(name);

		if (pkg)
		{
			selected.push(pkg);
		}
	}

	return selected;
}

/**
 * 結束查核結果：套件在目標版本的存在性與版本編號
 */
export interface IFnmMigrateVerifyResult
{
	/** 套件名稱 */
	name: string;
	/** 是否存在於目標版本 */
	exists: boolean;
	/** 目標版本內的套件版本；不存在時為 undefined */
	version?: string;
}

/**
 * 以 npm install -g 安裝到目標版本：
 * npm_config_prefix 指向版本安裝目錄，使全域套件落在該版本的 node_modules
 *
 * @param prefix - 目標版本安裝目錄
 * @param spec - 套件規格 name@version
 * @returns 安裝成功為 true
 */
export function _npmInstallGlobalToPrefix(prefix: string, spec: string): boolean
{
	const result = spawnSync('npm', ['install', '-g', spec], {
		cwd: prefix,
		env: {
			...process.env,
			npm_config_prefix: prefix,
		},
		/**
		 * Windows 的 npm 為 .cmd，需經 shell 才能啟動；
		 * spec 不含空白，交給 shell 串接無注入風險
		 */
		shell: process.platform === 'win32',
		stdio: 'inherit',
	});

	return !result.error && result.status === 0;
}

/**
 * 取出套件規格中的名稱：
 * 尾段 @ 之後為版本，scoped 套件開頭的 @ 不屬於分隔
 */
function _parseFnmPackageSpec(spec: string): string
{
	const index = spec.lastIndexOf('@');

	return index > 0 ? spec.slice(0, index) : spec;
}

/**
 * 查核待遷移套件是否已存在於目標版本，並取得其版本編號
 *
 * @param specs - 待遷移的套件規格（name 或 name@version）
 * @param installationRoot - 目標版本安裝目錄
 * @returns 逐套件的查核結果
 */
export async function _verifyFnmMigrateSpecs(specs: readonly string[], installationRoot: string): Promise<IFnmMigrateVerifyResult[]>
{
	/**
	 * 以目標版本的安裝清單為準比對名稱；
	 * 查核在安裝後執行，取得的即為最新狀態
	 */
	const installed = new Map<string, string>(
		(await _listFnmInstalledPackages(installationRoot)).map(pkg => [pkg.name, pkg.version]),
	);

	return specs.map((spec) =>
	{
		const name = _parseFnmPackageSpec(spec);
		const version = installed.get(name);

		return {
			name,
			exists: version !== undefined,
			version,
		};
	});
}
