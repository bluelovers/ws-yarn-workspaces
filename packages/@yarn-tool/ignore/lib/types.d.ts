import { ITSArrayListMaybeReadonly, ITSValueOrArrayMaybeReadonly } from "ts-type";
import ignore from 'ignore';
import { IOptionsFindUpPathsWorkspaces } from '@yarn-tool/ws-find-up-paths';
import type { IgnoreFile } from './IgnoreFile';
export declare enum EnumConst {
    /**
     * 未指定 `startCount` 時的預設值：檔案頂端不補空行
     */
    DEFAULT_START_COUNT = 0,
    /**
     * 連續空行的上限，超過此數量的空行會被縮減到此數量
     */
    MAX_BLANK_LINES = 3,
    /**
     * 註解的前綴
     */
    COMMENT_PREFIX = "#",
    /**
     * 負規則的前綴
     */
    NEG_PREFIX = "!"
}
/**
 * 偵測檔案抬頭 (file header) 的回傳值
 *
 * `lines` 為修剪後的內文（必填），`header` 為抽出的抬頭（可省略，視為無抬頭）；
 * 有回傳時兩者皆須為字串陣列，否則 {@link IIgnoreFileHeaderDetector} 的回傳
 * 會被判為不合法而拋出 `TypeError`。
 */
export type IIgnoreFileHeaderDetectorResult = {
    header?: readonly string[];
    lines: readonly string[];
};
/**
 * 偵測檔案抬頭 (file header) 的函式
 *
 * 建構時收到整份行陣列與目前實例，回傳 {@link IIgnoreFileHeaderDetectorResult}：
 * 回傳值原樣套用——`header` 成為 {@link IgnoreFile.header}、`lines` 取代行陣列。
 *
 * 可不回傳（`undefined` / `null`）：視為未偵測，行陣列維持原樣；
 * 回傳時 `header` 可省略，僅套用 `lines`、無抬頭。
 *
 * @param lines - 整份行陣列（偵測期間抬頭尚未抽出）
 * @param self - 目前建立中的 {@link IgnoreFile} 實例
 * @returns 抬頭與修剪後的內文；不回傳表示不變更
 * @throws TypeError - 有回傳但 `lines` 或（有提供時的）`header` 不是字串陣列
 */
export type IIgnoreFileHeaderDetector = (lines: readonly string[], self: IgnoreFile) => IIgnoreFileHeaderDetectorResult | null | void;
/**
 * IgnoreFile 的設定值，以物件形式保留，
 * 據此控管 {@link IgnoreFile.finalize} 與檔案抬頭的偵測
 *
 * 選項命名為 `optimizations`（優化項目）而非 `finalize`：
 * 它描述「要做哪些優化」，而 `finalize` 是「執行這些優化的時機」。
 */
export interface IIgnoreFileOptions {
    /**
     * 輸出前優化的設定（移除重複規則、收合空行、移除首尾空行）
     *
     * 實例上的這份設定是 {@link IgnoreFile.finalize} 的預設值，
     * `finalize()` 傳入的選項會覆寫它們。
     */
    optimizations?: IFinalizeIgnoreLinesOptions;
    /**
     * 傳給 `ignore` 套件的建構選項，控管比對行為
     */
    ignoreOptions?: Parameters<typeof ignore>[0] & ignore.Options;
    /**
     * 檔案開頭的換行數，輸出時還原為 LF
     *
     * 未指定時由建構子以實際內容記錄（見建構子說明）；
     * 傳 `false` 表示不還原，數字則會收合到 MAX_BLANK_LINES 上限。
     * 有檔案抬頭 (file header) 時，記錄的是抬頭與內文之間的空行。
     */
    startCount?: boolean | number;
    /**
     * 檔案結尾的換行數，輸出時還原為 LF
     *
     * 行為同 {@link startCount}：未指定時由建構子記錄、`false` 不還原、
     * 數字收合到 MAX_BLANK_LINES 上限。
     */
    endCount?: boolean | number;
    /**
     * 這次輸出是否停用優化（只有明確傳入 `false` 才會停用）
     *
     * `optimizations` 決定「優化哪些項目」，`disableOptimize` 只決定「這次輸出要不要做」；
     * 省略或傳 `true` 皆會執行優化。
     */
    disableOptimize?: boolean;
    /**
     * 偵測檔案抬頭 (file header) 的函式，見 {@link IIgnoreFileHeaderDetector}
     *
     * 建構時收到整份行陣列與目前實例，回傳的 `header` 即為 {@link IgnoreFile.header}、
     * `lines` 取代行陣列：抬頭獨立於行陣列之外，輸出固定置於最上方，
     * 不受新增／整理等操作搬移。
     *
     * 省略時不偵測，頂端註解與一般註解無異。
     */
    detectHeader?: IIgnoreFileHeaderDetector;
}
/**
 * {@link IgnoreFile.addList} 取用輸入檔案抬頭 (file header) 的時機
 */
export declare enum EnumIgnoreFileAddHeaderMode {
    /**
     * 預設：不取用輸入抬頭，base 的抬頭不動
     */
    NONE = "none",
    /**
     * 以輸入抬頭覆蓋 base 的抬頭
     */
    OVERWRITE = "overwrite",
    /**
     * base 無抬頭時才寫入輸入抬頭；已有抬頭則不動
     */
    IF_MISSING = "if-missing"
}
/**
 * 多個輸入同時帶抬頭時，哪一個輸入的抬頭生效
 */
export declare enum EnumIgnoreFileAddHeaderOrder {
    /**
     * 第一個帶抬頭的輸入生效，後續忽略
     */
    FIRST = "first",
    /**
     * 最後一個帶抬頭的輸入生效（預設）
     */
    LAST = "last"
}
/**
 * IgnoreFile 新增／合併輸入時的選項
 *
 * 以 `boolean | IIgnoreFileAddOptions` 聯集傳入：布林值為 `force` 的簡寫，
 * 其餘選項以物件表達。
 */
export interface IIgnoreFileAddOptions {
    /**
     * 跳過前方規則比對直接插入；省略時逐條比對
     */
    force?: boolean;
    /**
     * 輸入只取規則清單 (patterns)：其註解與空行不被帶入，同批次的重複項先收斂；
     * 省略時輸入以完整行陣列 (lines) 原樣併入，區塊結構完整留存
     */
    patternsOnly?: boolean;
    /**
     * 取用輸入 {@link IgnoreFile} 抬頭的時機，見 {@link EnumIgnoreFileAddHeaderMode}
     *
     * 省略（`NONE`）時不取用輸入抬頭、base 抬頭不動；
     * 只有 IgnoreFile 項目提供抬頭，字串項目不參與，
     * 無抬頭的輸入不參與覆蓋（不會因此清掉 base 的抬頭）。
     * 與 `patternsOnly` 無關：抬頭獨立於行陣列之外，兩種展開方式都取用。
     */
    headerMode?: EnumIgnoreFileAddHeaderMode;
    /**
     * 多個輸入同時帶抬頭時哪個生效，見 {@link EnumIgnoreFileAddHeaderOrder}
     *
     * 預設 `LAST`；僅在 `headerMode` 非 `NONE` 時有意義
     */
    headerOrder?: EnumIgnoreFileAddHeaderOrder;
}
/**
 * 搜尋 ignore 檔案時的預設檔名清單
 */
export declare const DEFAULT_IGNORE_FILE_NAMES: readonly [".gitignore", ".npmignore", ".eslintignore", ".prettierignore", ".stylelintignore", ".dockerignore"];
/**
 * ignore 檔案搜尋選項
 *
 * 擴展自 {@link IOptionsFindUpPathsWorkspaces}，
 * 因此可直接使用 `stopAtCurrentPackage` 控制搜尋範圍。
 */
export interface IFindIgnoreFilesOptions extends IOptionsFindUpPathsWorkspaces {
    /**
     * 要搜尋的 ignore 檔名（可為 glob 模式）
     *
     * 預設 {@link DEFAULT_IGNORE_FILE_NAMES}
     */
    fileNames?: ITSValueOrArrayMaybeReadonly<string>;
}
/** `cwd` 可直接傳入路徑字串或搜尋選項物件 */
export type ICwdOrFindIgnoreFilesOptions = string | IFindIgnoreFilesOptions;
/**
 * 搜尋並建立 IgnoreFile 時的選項：搜尋選項與實例設定合為一袋
 */
export interface IFindIgnoreFileOptions extends IFindIgnoreFilesOptions, IIgnoreFileOptions {
}
/** `checkIgnore()` 的回傳結果：是否被忽略、是否被負規則救回、命中的規則 */
export type ICheckIgnoreResult = ReturnType<ReturnType<typeof ignore>['checkIgnore']>;
/** 整理兩側換行計數時一併傳遞的行陣列與計數 */
export interface IHandleOptionsEndCountOptions extends Pick<IIgnoreFileOptions, 'endCount' | 'startCount'> {
    lines: ITSArrayListMaybeReadonly<string>;
}
/** 單一行的類型 */
export declare enum EnumLineType {
    Comment = "comment",
    Blank = "blank",
    Pattern = "pattern"
}
/**
 * 輸出前整理的選項
 *
 * 一律以 `disable` 前綴命名（同 `IgnoreFile` 的 `disableOptimize`）：
 * 省略或傳 `false` 皆會執行該步驟，只有明確傳入 `true` 才停用。
 */
export interface IFinalizeIgnoreLinesOptions {
    /**
     * 是否停用「移除重複的規則，只保留最後一筆」；預設執行
     *
     * 停用整項去重時，重複的註解也一併保留（見 {@link disableDedupePatternsComment}）。
     */
    disableDedupePatterns?: boolean;
    /**
     * 是否停用「對註解也進行去重」，預設執行
     *
     * 只影響註解行：預設連同重複的註解一起移除（保留最後一筆），
     * 傳 `true` 時註解的數量與位置完全不變；規則行與空行的行為不受影響。
     */
    disableDedupePatternsComment?: boolean;
    /**
     * 是否停用「將超過上限的連續空行縮減到上限」，預設執行
     */
    disableCollapseBlankLines?: boolean;
    /**
     * 是否停用「移除檔案開頭與結尾的空白行」，預設執行
     */
    disableOmitBlankLines?: boolean;
}
/** 取出輸入型別中的可變形式（字串或可變陣列），排除 readonly 陣列 */
export type IExcludeReadonlyArray<T extends ITSValueOrArrayMaybeReadonly<any>> = Extract<T, string | any[]>;
/**
 * 單一行解析 (tokenize) 後的結果
 *
 * `line` 為去頭尾空白後的內容，因此比對規則只需比較 `line`，
 * 不必再各自 trim()；`type` 則是依同一份內容判定的行類型。
 */
export interface ILineToken {
    type: EnumLineType;
    line: string;
}
