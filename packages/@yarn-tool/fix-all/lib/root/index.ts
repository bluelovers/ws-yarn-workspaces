/**
 * 根目錄 package.json 的修復模組
 *
 * 分別處理「單一套件根目錄」與「workspace 根目錄」兩種情境：
 * 補齊 hosted git 資訊、workspace 專用腳本與必要的開發依賴
 */
import { ITSRequiredPick } from 'ts-type/lib/type/record';
import { fillPkgHostedInfo, IFillPkgHostedInfoOptions } from '@yarn-tool/pkg-hosted-info';
import { join } from 'upath2';
import { npmHostedGitInfoLazy } from '@yarn-tool/pkg-git-info';
import { PackageJsonLoader } from 'npm-package-json-loader';
import { WorkspacesScope } from '@yarn-tool/ws-scope';
import { sortPackageJson } from 'sort-package-json3';
import { fixWsRootScriptsAuto } from '@yarn-tool/pkg-entry-util/lib/field/scripts-auto';
import { _checkDependenciesExistsAll } from '@yarn-tool/pkg-deps-add';
import type { INpmAutoFixAll } from '../../index';

/**
 * 修復單一套件根目錄的 package.json
 *
 * 流程：載入 package.json → 填充 hosted git 資訊 → 排序 → 寫回磁碟。
 * hostedGitInfo 未傳入時會嘗試從當前目錄自動推導，推導失敗則完全略過修復
 *
 * @param options - 修復選項，需包含 rootData / hostedGitInfo / branch / overwriteHostedGitInfo / targetDir
 * @param options.targetDir - 要修復的根目錄路徑
 * @returns 回傳執行過程中的各項資料，供呼叫端續用
 */
export function _fixRoot(options: Required<IFillPkgHostedInfoOptions>)
{
	let { rootData, branch, overwriteHostedGitInfo, hostedGitInfo, targetDir } = options;

	const root_file_package_json = join(targetDir, 'package.json');

	let root_pkg_json = new PackageJsonLoader(root_file_package_json);

	/**
	 * 未提供 hostedGitInfo 時，嘗試從 git remote 惰性推導；
	 * 推導結果為 falsy 時下方 if 不成立，代表無法取得 git 資訊，此時不寫入任何變更
	 */
	hostedGitInfo ??= npmHostedGitInfoLazy();

	if (hostedGitInfo)
	{
		fillPkgHostedInfo(root_pkg_json.data, {
			targetDir,
			rootData,
			hostedGitInfo,
			branch,
			overwriteHostedGitInfo,
		});

		/** 排序欄位以減少 git diff 的雜訊 */
		root_pkg_json.data = sortPackageJson(root_pkg_json.data);

		root_pkg_json.write();
	}

	return {
		root_file_package_json,
		root_pkg_json,
		targetDir,
		rootData,
		hostedGitInfo,
		branch,
		overwriteHostedGitInfo,
	}
}

/**
 * 修復 workspace 根目錄（ws）的 package.json
 *
 * 在 _fixRoot 的基礎上額外：
 * 1. 檢查 ws 目錄有效性（無效時拋錯）
 * 2. 補上 workspace 根目錄專用的預設腳本（僅補缺失項，不覆寫既有腳本）
 * 3. 確保共用開發依賴存在（缺漏時以 * 加入 devDependencies）
 * 4. 同步 workspace 內各套件的版本號
 *
 * @param options - 需包含 rootData / hostedGitInfo / branch / overwriteHostedGitInfo
 * @returns 與 _fixRoot 相同的執行期資料
 */
export function _fixWsRoot(options: ITSRequiredPick<IFillPkgHostedInfoOptions, 'hostedGitInfo' | 'rootData' | 'overwriteHostedGitInfo' | 'branch'> & Pick<INpmAutoFixAll, 'noFillScripts'>)
{
	/**
	 * ws 為空代表這不是有效的 workspace 結構，
	 * 與其在後續流程產生難以理解的錯誤，不如在此明確中斷
	 */
	if (!options.rootData.ws?.length)
	{
		throw new Error(`Invalid workspaces`)
	}

	let runtime = _fixRoot({
		...options,
		targetDir: options.rootData.ws,
	});

	/**
	 * noFillScripts 時略過預設腳本補齊；
	 * 否則只填入尚不存在的腳本，避免覆蓋使用者自訂的同名腳本
	 */
	runtime.root_pkg_json.data.scripts = fixWsRootScriptsAuto(runtime.root_pkg_json.data.scripts, options);

	/**
	 * 這些是 workspace 根目錄常見的共用開發依賴，
	 * 逐一檢查 devDependencies / dependencies，皆不存在才補上，
	 * 使用 '*' 而非固定版本，交由 workspace 內統一控管版本
	 */
	[
		'@yarn-tool/ws-find-up-paths',
		'@types/node',
		'@bluelovers/tsconfig',
		'@yarn-tool/require-resolve',
	].forEach(name => {
		const _check = _checkDependenciesExistsAll(runtime.root_pkg_json.data, [
			'devDependencies',
			'dependencies',
		], name);

		if (!_check._exists)
		{
			runtime.root_pkg_json.data.devDependencies ??= {};
			runtime.root_pkg_json.data.devDependencies[name] = '*';
		}
	});

	/** 任何欄位增補後都需要重新排序並寫回 */
	runtime.root_pkg_json.data = sortPackageJson(runtime.root_pkg_json.data);

	runtime.root_pkg_json.write();

	/**
	 * 同步 workspace 內各套件的依賴版本號並儲存，
	 * 確保內部互相依賴的版本一致
	 */
	let wss = new WorkspacesScope(runtime.rootData.ws);
	wss.syncValue();
	wss.save();

	return runtime
}
