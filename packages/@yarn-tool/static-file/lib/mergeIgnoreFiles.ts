/**
 * 將 ignore 檔案與靜態樣板合併
 *
 * resetStaticFiles 會先刪除正式的 ignore 檔（.gitignore / .npmignore 等）再重新複製樣板，
 * 既有規則會因此遺失；此模組在 reset 之前先取樣，並在複製完成後把取樣內容合併回去。
 *
 * @module mergeIgnoreFiles
 */
import { IgnoreFile } from '@yarn-tool/ignore/lib/IgnoreFile';
import { existsSync } from 'fs-extra';
import { basename, resolve } from 'path';
import { ICopyStaticFilesOptionsRuntime, IIgnoreFilesSnapshot, IStaticFilesMapArray } from './types';
import type { ITSPickPartialAndRequiredOther, ITSPickAndPartialOther } from 'ts-type';

/**
 * 需要參與自動合併的 ignore 檔案名稱
 *
 * 只列「忽略規則」類型的檔案；一般設定檔（如 .editorconfig）不適用行合併語意。
 *
 * @see _isIgnoreFileForMerge
 */
export const defaultMergeIgnoreFiles = [
	'.gitignore',
	'.npmignore',
	'.eslintignore',
	'.nowignore',
] as const;

/**
 * 判斷目標檔案是否為需要合併的 ignore 檔案
 *
 * 以 basename 比對，讓位於子目錄（如 test/.gitignore）的 ignore 檔同樣被涵蓋。
 *
 * @param targetFile - 目標檔案路徑（相對於 cwd）
 * @returns 是否需要合併
 */
export function _isIgnoreFileForMerge(targetFile: string)
{
	return (defaultMergeIgnoreFiles as readonly string[]).includes(basename(targetFile));
}

/**
 * 在 reset 之前讀取現有 ignore 檔案並建立快照
 *
 * 快照以記憶體中的 IgnoreFile 保存，後續即使檔案被刪除也不受影響；
 * 檔案不存在時不列入快照，合併階段會因此略過該檔案。
 *
 * @param cwd - 目標目錄
 * @returns 以相對目標路徑為鍵的快照
 *
 * @see mergeIgnoreFiles
 */
export function _readIgnoreFilesSnapshot(cwd: string): IIgnoreFilesSnapshot
{
	const snapshot: IIgnoreFilesSnapshot = new Map();

	for (const targetFile of defaultMergeIgnoreFiles)
	{
		const targetFileFull = resolve(cwd, targetFile);

		/**
		 * 尚未存在的 ignore 檔沒有既有規則可保留，無需取樣
		 */
		if (!existsSync(targetFileFull))
		{
			continue;
		}

		snapshot.set(targetFile, IgnoreFile.from(targetFileFull, {
			endCount: true,
		}));
	}

	return snapshot;
}

/**
 * 將快照內容合併回複製後的 ignore 檔
 *
 * 以複製後的目標檔為 B、reset 前取樣的內容為 A，執行 B.addList(A.lines, true) 後寫回目標：
 * - 樣板的新規則來自 B 本身
 * - A 的既有規則（含使用者自訂）不會因 reset 而遺失
 * - addList 會略過重複行，重複執行結果一致
 */
export function mergeIgnoreFiles<K extends string = string>(options: ITSPickAndPartialOther<ICopyStaticFilesOptionsRuntime<K>, 'cwd' | 'file_map' | 'ignoreFilesSnapshot'>)
{
	const { cwd, file_map, ignoreFilesSnapshot } = options;

	/**
	 * 未提供快照代表停用合併，維持單純的複製結果
	 */
	if (!ignoreFilesSnapshot?.size)
	{
		return;
	}

	for (const entry of file_map)
	{
		const [targetFile] = entry;

		/**
		 * 非 ignore 檔案維持原本的複製行為，不做行合併
		 */
		if (!_isIgnoreFileForMerge(targetFile))
		{
			continue;
		}

		/**
		 * 取樣時該檔案不存在，沒有既有規則需要保留
		 */
		const oldIgnoreFile = ignoreFilesSnapshot.get(basename(targetFile));

		if (!oldIgnoreFile)
		{
			continue;
		}

		const targetFileFull = resolve(cwd, targetFile);

		/**
		 * 複製後仍不存在代表對應樣板缺失，維持原狀不寫入
		 */
		if (!existsSync(targetFileFull))
		{
			continue;
		}

		/**
		 * B = 複製後的目標檔，內容為最新樣板
		 */
		const copiedIgnoreFile = IgnoreFile.from(targetFileFull, {
			endCount: true,
		});

		/**
		 * 將 A（取樣內容）的行併入 B，讓樣板規則與既有規則並存
		 */
		copiedIgnoreFile.addList(oldIgnoreFile.lines, true);

		/**
		 * 寫回目標檔；靜態樣板本身不受影響
		 */
		copiedIgnoreFile.outputFile(targetFileFull);
	}
}
