/**
 * 自動檢查和修復 workspaces/package 的工具，
 * 支援 git 資訊更新、靜態檔案複製與版本修正
 */
import { findRoot, findRootLazy } from '@yarn-tool/find-root';
import { npmHostedGitInfoLazy } from '@yarn-tool/pkg-git-info';
import { _fixRoot, _fixWsRoot } from './lib/root/index';
import { _initPkgListableByRootData, _runEachPackagesAsync } from './lib/pkg/index';
import { consoleLogger } from 'debug-color2/logger';
import Bluebird from 'bluebird';
import { copyStaticFiles } from '@yarn-tool/static-file';
import { EnumMergeIgnoreFilesDirection } from '@yarn-tool/static-file/lib/types';
import { _readIgnoreFilesSnapshot } from '@yarn-tool/static-file/lib/mergeIgnoreFiles';
import { getCopyStaticFilesOptionsByRootData } from '@yarn-tool/static-file/lib/copyStaticFilesByRootData';
import { _fixLernaJson } from './lib/ws/lerna';
import { _resetStaticFiles } from './lib/file/reset';
import { _isAddStaticFilesOrReset } from './lib/file/staticFiles';
import { IFillScriptsOptions } from '@yarn-tool/pkg-entry-util/lib/field/scripts-auto';

/**
 * npmAutoFixAll 的選項介面
 */
export interface INpmAutoFixAll extends Pick<IFillScriptsOptions, 'noFillScripts'>
{
	/** 是否覆寫 hosted git 資訊 */
	overwriteHostedGitInfo?: boolean;

	/** Git 分支名稱 */
	branch?: string;

	/**
	 * 是否重置靜態檔案
	 *
	 * 若為 true 會強制觸發 addStaticFiles（重置後重新加入）
	 */
	resetStaticFiles?: boolean;

	/**
	 * 是否自動偵測並加入靜態檔案
	 *
	 * 僅在指定此選項時才會自動偵測並複製靜態檔案，預設不執行
	 *
	 * 注意：resetStaticFiles 為 true 時會強制視為 true
	 */
	addStaticFiles?: boolean;

	/**
	 * 是否略過（不加入）靜態檔案
	 *
	 * 為 true 時 addStaticFiles 視為 false（優先於 addStaticFiles）
	 *
	 * 注意：resetStaticFiles 為 true 時仍會強制加入
	 */
	noStaticFiles?: boolean;

	/**
	 * 是否停用自動合併 ignore 檔案
	 *
	 * 未設定（false）時，會在 reset 之前先讀取現有的 .gitignore / .npmignore 等檔案，
	 * 並在複製完成後把這些既有規則合併回複製出的檔案，使其不因 reset 而遺失。
	 *
	 * 注意：不論是 resetStaticFiles 或單純的 addStaticFiles 觸發，都會執行此合併。
	 */
	noMergeIgnoreFiles?: boolean;

	/**
	 * ignore 檔案的合併方向 (Merge Direction)
	 *
	 * 未設定時為 EnumMergeIgnoreFilesDirection.TEMPLATE_FIRST：樣板規則在前、既有規則在後（既有規則優先）；
	 * 設為 EnumMergeIgnoreFilesDirection.SNAPSHOT_FIRST 則為既有規則在前、樣板規則在後（樣板規則優先）。
	 *
	 * @see EnumMergeIgnoreFilesDirection
	 */
	mergeIgnoreFilesDirection?: EnumMergeIgnoreFilesDirection;
}

/**
 * 自動修復 workspaces/package 的主要函數
 *
 * 執行以下操作：
 * 1. 尋找工作區根目錄
 * 2. 複製靜態檔案（.gitignore, .npmignore 等，依 addStaticFiles / noStaticFiles / resetStaticFiles 判定）
 * 3. 更新 git 相關資訊（homepage, repository, bugs）
 * 4. 修復 lerna.json 配置
 * 5. 遍歷所有套件進行修復
 *
 * @param {string} cwd - 當前工作目錄
 * @param {INpmAutoFixAll} options - 選項
 * @returns {Bluebird<void>} Promise 物件
 *
 * @example
 * // 在當前目錄執行
 * await npmAutoFixAll(process.cwd());
 *
 * @example
 * // 帶選項執行
 * await npmAutoFixAll(process.cwd(), {
 *   overwriteHostedGitInfo: true,
 *   branch: 'main',
 *   addStaticFiles: true,
 *   noStaticFiles: false,
 *   resetStaticFiles: true,
 * });
 */
export function npmAutoFixAll(cwd: string, options?: INpmAutoFixAll)
{
	return Bluebird.resolve().then(async () =>
	{
		/** 設定預設工作目錄 */
		cwd ??= process.cwd();

		consoleLogger.info(`cwd: ${cwd}`);

		/** 尋找工作區根目錄 */
		let rootData = findRootLazy({
			cwd,
		});

		/**
		 * 驗證是否為有效的工作區或套件
		 *
		 * 必須存在 root 屬性才視為有效專案
		 */
		if (!rootData?.root)
		{
			throw new Error(`Invalid workspaces / package: ${cwd}`)
		}

		/**
		 * 若在 workspace 根目錄但不在子套件中，重新尋找根目錄
		 *
		 * 這確保我們總是從正確的位置開始處理
		 */
		if (rootData.hasWorkspace && !rootData.isWorkspace)
		{
			rootData = findRoot({
				cwd: rootData.root,
			});
		}

		console.log(`root:`, rootData.root);
		console.log(`hasWorkspace:`, rootData.hasWorkspace);

		/** 解構選項 */
		let {
			branch,
			overwriteHostedGitInfo,
			resetStaticFiles,
			addStaticFiles,
			noStaticFiles,
			noMergeIgnoreFiles,
			mergeIgnoreFilesDirection,
			noFillScripts,
		} = options ?? {};

		cwd = rootData.cwd;

		/**
		 * 在 reset 之前讀取現有 ignore 檔案並建立快照
		 *
		 * resetStaticFiles 會刪除 .gitignore / .npmignore 等檔案，
		 * 因此必須先取樣，稍後複製完成時才能把既有規則合併回去。
		 *
		 * 取樣目錄與後續複製的目標一致（workspace 取 ws，單一套件取 root）。
		 */
		const ignoreFilesSnapshot = noMergeIgnoreFiles
			? undefined
			: _readIgnoreFilesSnapshot(rootData.hasWorkspace ? rootData.ws : rootData.root);

		/** 重置靜態檔案（若選項啟用） */
		if (resetStaticFiles)
		{
			_resetStaticFiles(rootData.root, {
				rootData,
			});
		}

		/**
		 * 是否要自動偵測並加入靜態檔案
		 *
		 * 統一由底層公用邏輯判定 noStaticFiles / addStaticFiles / resetStaticFiles
		 */
		const _addStaticFiles = _isAddStaticFilesOrReset(options);

		/**
		 * 複製靜態檔案到 workspace 或根目錄
		 *
		 * 僅在判定結果為 true 時才自動偵測並加入
		 *
		 * 根據專案類型（workspace 或單一套件）複製對應的模板檔案
		 */
		if (_addStaticFiles)
		{
			/**
			 * 依 rootData 決定目標與清單：workspace 取 ws 與 workspace 清單，單一套件取 root 與套件清單
			 */
			copyStaticFiles(getCopyStaticFilesOptionsByRootData(rootData, {
				ignoreFilesSnapshot,
				mergeIgnoreFilesDirection,
				isRoot: true,
			}));
		}

		consoleLogger.info(`check git info`);

		/** 取得 hosted git 資訊 */
		const hostedGitInfo = npmHostedGitInfoLazy(cwd);

		console.log(`homepage:`, hostedGitInfo.homepage);
		console.log(`repository:`, hostedGitInfo.repository);

		consoleLogger.info(`auto fix root of workspaces / package`);

		console.log(`root:`, rootData.root);

		/**
		 * 修復根目錄 package.json
		 *
		 * 根據專案類型選擇對應的修復策略
		 */
		if (rootData.hasWorkspace)
		{
			/** Workspace 模式：修復 workspace 根目錄的 package.json */
			_fixWsRoot({
				rootData,
				hostedGitInfo,
				branch,
				overwriteHostedGitInfo,
				noFillScripts,
			});
		}
		else
		{
			/** 單一套件模式：修復套件根目錄的 package.json */
			_fixRoot({
				rootData,
				hostedGitInfo,
				branch,
				overwriteHostedGitInfo,
				targetDir: rootData.root,
			});
		}

		/**
		 * 修復 lerna.json 配置
		 *
		 * 確保 lerna 配置與 workspace 設定一致
		 */
		_fixLernaJson({
			rootData,
		});

		/**
		 * 初始化套件列表並遍歷修復
		 *
		 * 對每個子套件執行自動修復操作
		 */
		const list = _initPkgListableByRootData(rootData);

		return _runEachPackagesAsync(list, {
			rootData,
			overwriteHostedGitInfo,
			branch,
			hostedGitInfo,
			resetStaticFiles,
			addStaticFiles,
			noStaticFiles,
			noMergeIgnoreFiles,
			mergeIgnoreFilesDirection,
			noFillScripts,
		})
	}).then(() => void 0 as void)
}

export default npmAutoFixAll
