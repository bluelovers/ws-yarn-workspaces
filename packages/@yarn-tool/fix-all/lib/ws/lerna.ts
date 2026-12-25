import { ITSRequiredPick } from 'ts-type/lib/type/record';
import { IFillPkgHostedInfoOptions } from '@yarn-tool/pkg-hosted-info';
import { resolve } from 'path';
import { existsSync, readJSONSync } from 'fs-extra';
import { defaultsDeep, merge } from 'lodash';
import { __STATIC_ROOT } from '@yarn-tool/static-file/__root';
import { writePackageJSONSync } from '@yarn-tool/write-package-json';
import { ILernaJson } from '@ts-type/package-dts/lerna-json';
import { array_unique_overwrite } from 'array-hyper-unique';
import { resolvePackage } from '@yarn-tool/require-resolve/lib/package';
import { gte } from 'semver';

/** Lerna 修復選項型別：從 IFillPkgHostedInfoOptions 中選取必需的 rootData 屬性 */
export type IOptionsFixLerna = ITSRequiredPick<IFillPkgHostedInfoOptions, 'rootData'>;

/**
 * 合併 Lerna 設定核心邏輯
 *
 * 將模板中的命令設定與現有設定進行深度合併，並處理 publish.ignoreChanges 的清單合併與去重
 *
 * @param currentLernaJson - 當前的 lerna.json 設定物件
 * @param tpl - 模板 lerna.json 設定物件
 * @returns 合併後的 lerna.json 設定物件
 */
export function _fixLernaJsonCore(currentLernaJson: ILernaJson, tpl: ILernaJson)
{
	/** 使用 defaultsDeep 進行命令設定的深度合併，確保現有設定優先，缺失值從模板補充 */
	currentLernaJson.command = defaultsDeep(currentLernaJson.command, tpl.command);

	/** 合併 publish.ignoreChanges 陣列：將模板的忽略規則附加到現有規則之後 */
	currentLernaJson.command.publish['ignoreChanges'] = (currentLernaJson.command.publish['ignoreChanges'] as string[]).concat(tpl.command.publish['ignoreChanges'] as string[]);

	/** 對合併後的 ignoreChanges 進行去重處理，避免重複的忽略規則 */
	array_unique_overwrite(currentLernaJson.command.publish['ignoreChanges']);

	return currentLernaJson
}

/**
 * 處理 Lerna 已棄用屬性的核心邏輯
 *
 * 檢測 Lerna 版本，若為 7.0.0 以上版本則移除 useWorkspaces 屬性；
 * Lerna 7.0.0 開始強制使用 workspaces，useWorkspaces 屬性已無意義
 *
 * @param options - 修復選項，包含 rootData 資訊
 * @param currentLernaJson - 當前的 lerna.json 設定物件
 * @returns 處理後的 lerna.json 設定物件
 */
export function _fixLernaDeprecatedCore(options: IOptionsFixLerna, currentLernaJson: ILernaJson)
{
	try
	{
		/** 解析本機或全域安裝的 lerna 套件資訊 */
		let result = resolvePackage('lerna', {
			includeGlobal: true,
			includeCurrentDirectory: true,
		});

		/** 若 Lerna 版本 >= 7.0.0，移除 useWorkspaces 屬性 */
		if (gte(result.pkg.version, '7.0.0'))
		{
			delete currentLernaJson['useWorkspaces']
		}
	}
	/** 若無法解析 lerna 套件（未安裝），靜默忽略錯誤 */
	catch (e)
	{}

	return currentLernaJson
}

/**
 * 修復專案中的 lerna.json 檔案
 *
 * 讀取專案根目錄的 lerna.json，與模板進行合併，並處理已棄用的屬性
 *
 * @param options - 修復選項，必須包含 rootData.root（專案根目錄）
 */
export function _fixLernaJson(options: IOptionsFixLerna)
{
	/** 組合 lerna.json 的完整路徑 */
	const file = resolve(options.rootData.root, 'lerna.json');

	/** 只有當 lerna.json 存在時才進行處理 */
	if (existsSync(file))
	{
		/** 讀取現有的 lerna.json */
		let currentLernaJson = readJSONSync(file);

		/** 讀取靜態模板檔案作為合併基準 */
		let json2 = readJSONSync(resolve(__STATIC_ROOT, 'file/lerna.json.tpl'));

		/** 執行核心合併邏輯 */
		currentLernaJson = _fixLernaJsonCore(currentLernaJson, json2);

		/** 處理已棄用的屬性 */
		currentLernaJson = _fixLernaDeprecatedCore(options, currentLernaJson);

		/** 將合併後的結果寫回檔案 */
		writePackageJSONSync(file, currentLernaJson);
	}
}
