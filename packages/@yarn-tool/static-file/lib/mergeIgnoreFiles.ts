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
import { EnumMergeIgnoreFilesDirection, ICopyStaticFilesOptionsRuntime, IIgnoreFilesSnapshot, IStaticFilesMapArray } from './types';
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
 * 合併方向 (Merge Direction) 由 mergeIgnoreFilesDirection 決定，兩種方向都同時保留樣板規則與既有規則，
 * 差別在重複規則由哪一方優先：
 * - EnumMergeIgnoreFilesDirection.TEMPLATE_FIRST（預設）：樣板規則在前、既有規則在後，既有規則優先
 * - EnumMergeIgnoreFilesDirection.SNAPSHOT_FIRST：既有規則在前、樣板規則在後，樣板規則優先
 *
 * ignore 規則以排在後方者優先，且輸出前的去重對重複規則只保留最後一筆，因此排在後方的來源即為勝出方。
 */
export function mergeIgnoreFiles<K extends string = string>(options: ITSPickAndPartialOther<ICopyStaticFilesOptionsRuntime<K>, 'cwd' | 'file_map'>)
{
	const { cwd, file_map, ignoreFilesSnapshot, mergeIgnoreFilesDirection } = options;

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
		const oldIgnoreFile = ignoreFilesSnapshot.get(basename(targetFile))?.clone();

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
		 * 依合併方向 (Merge Direction) 決定基底與併入來源：
		 *
		 * 快照在前 (SNAPSHOT_FIRST) 以既有規則為基底、樣板行接在後方，讓後方的樣板規則勝出；
		 * 未指定或指定為樣板在前 (TEMPLATE_FIRST) 時維持既有行為——樣板為基底、既有規則接在後方，既有規則勝出。
		 */
		const mergedIgnoreFile = mergeIgnoreFilesDirection === EnumMergeIgnoreFilesDirection.SNAPSHOT_FIRST
			? new IgnoreFile(targetFileFull, oldIgnoreFile.lines, {
				endCount: true,
			}).addList(copiedIgnoreFile.lines, true)
			: copiedIgnoreFile.addList(oldIgnoreFile.lines, true)
		;

		/**
		 * 寫回目標檔；靜態樣板本身不受影響
		 */
		mergedIgnoreFile.outputFile(targetFileFull);
	}
}
