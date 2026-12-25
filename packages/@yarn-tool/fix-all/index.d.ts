import Bluebird from 'bluebird';
import { EnumMergeIgnoreFilesDirection } from '@yarn-tool/static-file/lib/types';
import { IFillScriptsOptions } from '@yarn-tool/pkg-entry-util/lib/field/scripts-auto';
/**
 * npmAutoFixAll 的選項介面
 */
export interface INpmAutoFixAll extends Pick<IFillScriptsOptions, 'noFillScripts'> {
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
     * 未設定時為 EnumMergeIgnoreFilesDirection.PREFER_SNAPSHOT：重複規則由既有規則勝出（預設）；
     * 設為 EnumMergeIgnoreFilesDirection.PREFER_TEMPLATE 則重複規則由樣板規則勝出。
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
export declare function npmAutoFixAll(cwd: string, options?: INpmAutoFixAll): Bluebird<void>;
export default npmAutoFixAll;
