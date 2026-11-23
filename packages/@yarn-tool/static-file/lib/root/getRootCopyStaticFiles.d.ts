import { IFindRootReturnType } from '@yarn-tool/find-root';
import { IStaticFilesMapArray } from '../types';
/**
 * 根據根目錄數據獲取適當的靜態檔案映射
 *
 * 根據當前目錄是否為工作區根目錄以及是否具有工作區，確定應複製哪些靜態檔案。
 *
 * @param rootData - 關於專案根目錄的資訊
 * @param rootData.isRoot - 當前目錄是否為工作區根目錄
 * @param rootData.hasWorkspace - 專案是否具有工作區
 * @param rootData.isPkg - 是否附加套件專用的額外檔案
 *
 * @returns 要複製的靜態檔案條目陣列
 *
 * @example
 * ```typescript
 * import { getRootCopyStaticFilesAuto } from '@yarn-tool/static-file';
 *
 * // 對於具有工作區的工作區根目錄
 * const files1 = getRootCopyStaticFilesAuto({
 *   isRoot: true,
 *   hasWorkspace: true
 * });
 * // 僅返回 defaultCopyStaticFiles（不包含僅根目錄的檔案）
 *
 * // 對於獨立專案根目錄
 * const files2 = getRootCopyStaticFilesAuto({
 *   isRoot: true,
 *   hasWorkspace: false
 * });
 * // 返回 defaultCopyStaticFiles + defaultCopyStaticFilesRootOnly
 *
 * // 對於工作區內的套件
 * const files3 = getRootCopyStaticFilesAuto({
 *   isRoot: false,
 *   hasWorkspace: true
 * });
 * // 僅返回 defaultCopyStaticFiles
 * ```
 */
export declare function getRootCopyStaticFilesAuto(rootData: Pick<IFindRootReturnType, 'isRoot' | 'hasWorkspace'> & Partial<Pick<IFindRootReturnType, 'isPkg'>>): IStaticFilesMapArray<string>;
