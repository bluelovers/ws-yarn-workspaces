import upath2 from 'upath2';
import { tmpdir } from 'node:os';
import { __ROOT_WS } from '../../__root_ws';

/**
 * 判斷輸入是否為含環境特徵段的路徑字串 (Path)：
 * 命中 node_modules、fnm_multishells 或工作區名稱任一者即為真
 *
 * @deprecated
 */
export function _isPathForSnapshot(path: string)
{
	return typeof path === 'string' && /node_modules|fnm_multishells|node_modules|ws-yarn-workspaces/.test(path);
}

export interface INormalizePathForSnapshotOptions
{
	/** 欲遮蔽的套件名稱 (Package Name)：命中其 node_modules 前綴時以佔位字串取代 */
	nodeModulesName?: string;
	/** 需以 label 或預設佔位字串取代的路徑清單 */
	paths?: string[];
	/** 自訂路徑對應表：鍵為偵測路徑、值為取代文字 */
	pathReplacements?: Record<string, string>;
	/** 自訂取代函式，於內建規則套用後執行 */
	fnPathReplacer?: (path: string, options?: INormalizePathForSnapshotOptions) => string;
	/** paths 統一使用的取代標籤 (Label)，未提供時預設為 <path> */
	label?: string;
}

/**
 * 以選項物件 (Options Object) 形式正規化路徑，供快照 (Snapshot) 輸出使用；
 * nodeModulesName 自 options 拆出後轉送 _normalizePathForSnapshot 的舊式簽章 (Signature)
 */
export function _normalizePathForSnapshot2(path: string, options?: INormalizePathForSnapshotOptions)
{
	return _normalizePathForSnapshot(path, options?.nodeModulesName, options);
}

/**
 * 將路徑正規化為可跨環境比較的快照字串：
 * 依序套用自訂取代規則、遮蔽 node_modules 前綴，
 * 最後以環境無關的佔位字串取代本機特有路徑段
 *
 * @deprecated 改用 _normalizePathForSnapshot2
 */
export function _normalizePathForSnapshot(path: string, nodeModulesName?: string, options?: INormalizePathForSnapshotOptions)
{
	/**
	 * 空值或空字串維持原樣回傳，避免後續取代規則產生非預期結果
	 */
	if (!path?.length)
	{
		return path;
	}

	/**
	 * 統一為 posix 風格分隔符，使後續字串比對不受平台路徑格式差異影響
	 */
	path = upath2.normalize(path);

	/**
	 * 依序套用呼叫端提供的自訂取代規則：
	 *
	 * 1. pathReplacements — 逐項以對應值取代偵測路徑
	 * 2. paths — 以 label（預設 <path>）取代各路徑
	 * 3. fnPathReplacer — 交由呼叫端函式處理殘餘路徑
	 */
	if (options)
	{
		if (options.pathReplacements)
		{
			for (const [detectPath, label] of Object.entries(options.pathReplacements))
			{
				path = path.replace(upath2.normalize(detectPath), label);
			}
		}

		if (options.paths)
		{
			for (const detectPath of options.paths)
			{
				path = path.replace(upath2.normalize(detectPath), options.label || '<path>');
			}
		}

		if (options.fnPathReplacer)
		{
			path = options.fnPathReplacer(path, options);
		}
	}

	/**
	 * 依 nodeModulesName 遮蔽 node_modules 前綴：
	 * 全域安裝路徑映射為 <global/node_modules>/，專案內路徑映射為 <node_modules>/
	 */
	if (nodeModulesName?.length)
	{
		path = path
			.replace(new RegExp(`^.+installation\\/node_modules\\/(?=${nodeModulesName})`, 'g'), '<global/node_modules>/')
			.replace(new RegExp(`^.+node_modules\\/(?=${nodeModulesName})`, 'g'), '<node_modules>/')
		;
	}

	/**
	 * 將本機特有路徑段統一替換為佔位字串 (Placeholder)：
	 * 系統暫存目錄 (tmpdir)、fnm 多版本 shell 目錄與工作區根路徑
	 */
	path = path
		.replace(upath2.normalize(tmpdir()), '<tmpdir>')
		.replace(/^.+fnm_multishells\/[\w_]+/, '<fnm>')
		.replace(/^.+ws-yarn-workspaces\//, '<ws-yarn-workspaces>/')
		.replace(__ROOT_WS, '<ws-yarn-workspaces>')
	;

	return path;
}
