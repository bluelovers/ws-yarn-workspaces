/**
 * package.json 自動修復處理模組：處理 workspace 中每個套件的迭代與修復
 */
import { IOptionsPkgListable, normalizeListableRowExtra, wsPkgListable, wsPkgListableFromPaths } from 'ws-pkg-list';
import { IFindRootReturnType, newFakeRootData } from '@yarn-tool/find-root';
import { PackageJsonLoader } from 'npm-package-json-loader';
import { pkgExportsVerify } from '@yarn-tool/pkg-entry-util';
import { AggregateErrorExtra } from 'lazy-aggregate-error';
// @ts-ignore
import Bluebird from 'bluebird';
import { createProgressEstimator } from '../util/cli-progress';
import { consoleLogger } from 'debug-color2/logger';
import { console } from 'debug-color2';
import { ProgressEstimator } from 'progress-estimator';
import { fillPkgHostedInfo, IFillPkgHostedInfoOptions } from '@yarn-tool/pkg-hosted-info';
import { ITSPickExtra, ITSRequiredPick } from 'ts-type/lib/type/record';
import { sortPackageJson } from 'sort-package-json3';
import { fixPkgDepsVersionsCore, ICache, ICacheInput } from '@yarn-tool/fix-ws-versions';
import { packageJsonDependenciesFields } from '@ts-type/package-dts/lib/package-json/types';
import { normalizeDepsValue } from '@yarn-tool/normalize-deps-value';
import { getCopyStaticFilesOptionsByRootData } from '@yarn-tool/static-file/lib/copyStaticFilesByRootData';
import { copyStaticFiles } from '@yarn-tool/static-file';
import { _readIgnoreFilesSnapshot } from '@yarn-tool/static-file/lib/mergeIgnoreFiles';
import { fixPkgScriptsAuto, removeNoTestSpecifiedScript } from '@yarn-tool/pkg-entry-util/lib/field/scripts-auto';
import { pathIsSame } from 'path-is-same';
import { isTsdxPackage } from '@yarn-tool/setup-module-env/lib/preset/tsdx/is-tsdx';
import { fixTsdxPackage } from '@yarn-tool/setup-module-env/lib/preset/tsdx/fix';
import { _resetStaticFiles } from '../file/reset';
import { _isAddStaticFilesOrReset } from '../file/staticFiles';
import { INpmAutoFixAll } from '../../index';
import { join } from 'upath2';
import { existsSync, statSync } from 'fs-extra';
import { writeReadme } from '@yarn-tool/pkg-readme-tpl/lib/writeReadme';

/**
 * 處理套件列表項目的 handler 函數
 *
 * @param {string} cwd - 當前工作目錄
 * @param {Parameters<IOptionsPkgListable["handler"]>} argv - handler 參數
 * @returns {object} 處理後的項目物件
 */
export function _handler(cwd: string, ...argv: Parameters<IOptionsPkgListable["handler"]>)
{
	return {
		...normalizeListableRowExtra(argv[0], cwd),
		pkg: argv[1],
	}
}

/** _handler 返回的項目類型 */
export type IEntry = ReturnType<typeof _handler>

/**
 * 執行每個套件修復的選項
 *
 * 繼承自 IFillPkgHostedInfoOptions 和 INpmAutoFixAll 的必要屬性
 *
 * @extends {ITSRequiredPick<IFillPkgHostedInfoOptions & INpmAutoFixAll, ...>}
 */
export interface IOptionsRunEachPackages extends ITSPickExtra<IFillPkgHostedInfoOptions & INpmAutoFixAll, 'overwriteHostedGitInfo' | 'branch' | 'rootData' | 'hostedGitInfo' | 'resetStaticFiles' | 'addStaticFiles' | 'noStaticFiles' | 'noMergeIgnoreFiles' | 'mergeIgnoreFilesDirection' | 'noFillScripts'>
{

}

/**
 * 執行單一套件修復的核心函數
 *
 * 此函數負責對單一套件執行完整的修復流程，包括：
 * 1. 重置靜態檔案（如啟用）
 * 2. 複製靜態檔案到套件目錄（依 addStaticFiles / noStaticFiles / resetStaticFiles 判定）
 * 3. 驗證套件匯出
 * 4. 填充託管 git 資訊
 * 5. 修復 tsdx 套件（如適用）
 * 6. 修復依賴版本
 * 7. 標準化依賴值
 * 8. 設定預設腳本
 * 9. 排序並寫入 package.json
 *
 * @param {IEntry} row - 套件項目資料
 * @param {IOptionsRunEachPackages} options - 修復操作的選項
 * @param {ICacheInput<IEntry>} cache - 依賴版本修復的快取
 * @param {AggregateErrorExtra} err - 錯誤聚合器
 */
export function _runFixPackagesCore(row: IEntry, options: IOptionsRunEachPackages, cache: ICacheInput<IEntry>, err: AggregateErrorExtra)
{
	const {
		rootData,
		overwriteHostedGitInfo,
		hostedGitInfo,
		branch,
		resetStaticFiles,
	} = options;

	/**
	 * 是否自動偵測並加入靜態檔案
	 *
	 * 統一由底層公用邏輯判定 noStaticFiles / addStaticFiles / resetStaticFiles
	 */
	const _addStaticFiles = _isAddStaticFilesOrReset(options);

	/** 為套件建立假的根資料 */
	const _rootDataFake = newFakeRootData(rootData, {
		pkg: row.location,
	});

	const { isRoot } = _rootDataFake;

	/** 載入 package.json */
	const pkg = new PackageJsonLoader(row.manifestLocation);

	/**
	 * 在 reset 之前讀取現有 ignore 檔案並建立快照
	 *
	 * resetStaticFiles 會刪除 .gitignore / .npmignore 等檔案，
	 * 因此必須先取樣，稍後複製完成時才能把既有規則合併回去。
	 */
	const ignoreFilesSnapshot = options.noMergeIgnoreFiles
		? undefined
		: _readIgnoreFilesSnapshot(row.location);

	/** 若選項啟用則重置靜態檔案 */
	if (resetStaticFiles)
	{
		_resetStaticFiles(_rootDataFake.pkg, {
			rootData: _rootDataFake,
		});
	}

	/** 檢查 README.md 是否存在或檔案過小，若符合條件則標記需要生成 */
	const mdFile = join(row.location, 'README.md');
	let shouldWriteReadme = false;

	if (!existsSync(mdFile))
	{
		/** README.md 不存在，需要生成 */
		shouldWriteReadme = true;
	}
	else
	{
		/** 檢查檔案大小，若小於 1KB 則重新生成 */
		const stats = statSync(mdFile);
		if (stats.size < 1024)
		{
			shouldWriteReadme = true;
		}
	}

	/**
	 * 複製靜態檔案到套件目錄
	 *
	 * 僅在判定結果為 true 時才自動偵測並加入
	 */
	if (_addStaticFiles)
	{
		/**
		 * 覆寫 cwd 為套件目錄，file_map 依 _rootDataFake 的旗標以套件模式判定
		 * （newFakeRootData 已依 pkg 重算 isPkg）
		 */
		copyStaticFiles(getCopyStaticFilesOptionsByRootData(_rootDataFake, {
			cwd: row.location,
			ignoreFilesSnapshot,
			mergeIgnoreFilesDirection: options.mergeIgnoreFilesDirection,
		}));
	}

	/** 若 README.md 不存在或小於 1KB 則自動生成 */
	if (shouldWriteReadme)
	{
		writeReadme({
			file: mdFile,
			variable: pkg.data,
		})
	}

	/** 驗證套件匯出 */
	try
	{
		pkgExportsVerify(pkg.data, {
			cwd: row.location,
		});
	}
	catch (e)
	{
		// @ts-ignore
		err.push(e);
	}

	/** 填充託管 git 資訊（homepage, repository, bugs） */
	fillPkgHostedInfo(pkg.data, {
		targetDir: row.location,
		overwriteHostedGitInfo,
		hostedGitInfo,
		branch,
	});

	removeNoTestSpecifiedScript(pkg.data.scripts);

	/** 若適用則修復 tsdx 套件 */
	if (isTsdxPackage(pkg.data))
	{
		fixTsdxPackage(pkg.data, {
			rootData: _rootDataFake,
		});
	}

	/** 修復依賴版本 */
	fixPkgDepsVersionsCore(pkg.data, cache);

	/** 標準化依賴值 */
	packageJsonDependenciesFields
		.forEach(field => {

			Object.keys(pkg.data[field] ?? {})
				.forEach(name => {
					const _value = normalizeDepsValue(pkg.data[field][name]);
					pkg.data[field][name] = _value;
				})
			;

		})
	;

	/**
	 * 依 rootData 角色補齊預設腳本並修復非根套件的 preversion
	 */
	pkg.data.scripts = fixPkgScriptsAuto(pkg.data.scripts, _rootDataFake, options);

	/**
	 * 非根套件：移除只在專案根目錄有意義的 packageManager 欄位
	 */
	if (!isRoot && pkg.data['packageManager'])
	{
		delete pkg.data['packageManager'];
	}

	/** 排序並寫入 package.json */
	pkg.data = sortPackageJson(pkg.data);

	pkg.autofix();
	pkg.write();
}

/**
 * 非同步執行每個套件的修復操作
 *
 * 對每個套件執行以下操作：
 * 1. 驗證套件匯出
 * 2. 填充託管 git 資訊
 * 3. 修復 tsdx 套件（如適用）
 * 4. 修復依賴版本
 * 5. 標準化依賴值
 * 6. 設定預設腳本
 * 7. 排序並寫入 package.json
 *
 * @param {IEntry[]} list - 套件項目列表
 * @param {IOptionsRunEachPackages} options - 修復操作的選項
 * @returns {Bluebird<void>} Promise 物件
 */
export function _runEachPackagesAsync(list: IEntry[],
	options: IOptionsRunEachPackages,
)
{
	let logger: ProgressEstimator;
	/** 依賴版本修復的快取 */
	let cache: ICacheInput<IEntry> = {} as any;

	return Bluebird.resolve(list)
		.tap((listable) =>
		{
			/** 建立進度估計器 */
			logger = createProgressEstimator(options.rootData.root);

			consoleLogger.info(`auto check/fix packages`);

			cache.listable = listable;

		})
		.mapSeries(async (row) =>
		{
			/** 錯誤收集器 */
			const err = new AggregateErrorExtra();

			const promiseLogger = logger((async () =>
			{

				_runFixPackagesCore(row, options, cache, err);

			})().catch(e => {
				e.row = row;
				// @ts-ignore
				err.push(e);
			}), row.name)

			return promiseLogger
				.catch(e => {
					e.row = row;
					// @ts-ignore
					err.push(e);
				})
				.then(() =>
				{
					/** 若有錯誤則記錄 */
					// @ts-ignore
					if (err.length)
					{
						console.error(err);
					}
				})
		})
		;
}

/**
 * 從根資料初始化套件列表
 *
 * 根據 workspace 或單一套件模式返回要處理的套件列表
 *
 * @param {Pick<IFindRootReturnType, 'root' | 'hasWorkspace'>} rootData - 根資料物件
 * @returns {IEntry[]} 套件項目列表
 */
export function _initPkgListableByRootData(rootData: Pick<IFindRootReturnType, 'root' | 'hasWorkspace'>)
{
	let cwd = rootData.root;

	/** Workspace 模式：取得 workspace 中的所有套件 */
	if (rootData.hasWorkspace)
	{
		return wsPkgListable(cwd, {
			handler(...argv)
			{
				return _handler(cwd, ...argv)
			},
		})
	}

	/** 單一套件模式：僅返回根套件 */
	return wsPkgListableFromPaths([
		cwd,
	], cwd, {
		handler(...argv)
		{
			return _handler(cwd, ...argv)
		},
	})
}
