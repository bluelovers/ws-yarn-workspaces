/**
 * 轉換處置：區分可安全自動改寫的項目與需人工判定的項目
 */
export declare enum EnumConversionDisposition {
    /** 可安全自動改寫 */
    AUTO = "auto",
    /** 不確定或需人工判定，僅回報不修改 */
    MANUAL = "manual"
}
/**
 * 轉換目標的檔案類型
 */
export declare enum EnumConversionKind {
    /** package.json 套件清單 */
    PACKAGE_JSON = "package.json",
    /** lerna.json 設定 */
    LERNA_JSON = "lerna.json",
    /** CI 工作流程 */
    WORKFLOW = "workflow"
}
/**
 * JSON 設定檔的目標種類
 */
export type IJsonConversionKind = EnumConversionKind.PACKAGE_JSON | EnumConversionKind.LERNA_JSON;
/**
 * 改寫過程的單筆紀錄
 */
export interface IRewriteNote {
    /** 處置方式 */
    disposition: EnumConversionDisposition;
    /** 說明 */
    message: string;
    /** 改寫前片段 */
    before: string;
    /** 改寫後片段，僅自動改寫有 */
    after?: string;
}
/**
 * 單一發現：改寫紀錄加上它在檔案中的位置，一次自動改寫或一項需人工處理的待辦
 */
export interface IConversionFinding extends IRewriteNote {
    /** 目標檔案類型 */
    kind: EnumConversionKind;
    /** 檔案路徑 */
    file: string;
    /** 檔案內位置：`script` 名稱、欄位路徑或行號 */
    location: string;
}
/**
 * 待轉換的 JSON 設定檔：內容以資料表示，解析交給 PackageJsonLoader
 */
export interface IConversionJsonInput<T = unknown> {
    /** 目標檔案類型 */
    kind: IJsonConversionKind;
    /** 檔案路徑 */
    file: string;
    /** 原始資料；解析失敗時為 undefined */
    data: T;
    /** 解析失敗時的錯誤訊息；有值即只回報不修改 */
    parseError?: string;
}
/**
 * 待轉換的純文字檔案：CI 工作流程的內容以字串表示
 */
export interface IConversionTextInput {
    /** 目標檔案類型 */
    kind: EnumConversionKind.WORKFLOW;
    /** 檔案路徑 */
    file: string;
    /** 原始內容 */
    content: string;
}
/**
 * 待轉換的檔案內容，依種類區分資料與字串兩種表示法
 */
export type IConversionInput = IConversionJsonInput | IConversionTextInput;
/**
 * 轉換結果的共用骨架
 */
export interface IConvertedFileBase {
    /** 檔案路徑 */
    file: string;
    /** 內容是否變動 */
    changed: boolean;
    /** 該檔案的發現清單 */
    findings: IConversionFinding[];
}
/**
 * 已轉換的 JSON 設定檔：寫入交給 writePackageJSONSync
 */
export interface IConvertedJsonFile<T = unknown> extends IConvertedFileBase {
    /** 目標檔案類型 */
    kind: IJsonConversionKind;
    /** 轉換後資料；未變動時與原始資料相同 */
    data: T;
}
/**
 * 已轉換的純文字檔案
 */
export interface IConvertedTextFile extends IConvertedFileBase {
    /** 目標檔案類型 */
    kind: EnumConversionKind.WORKFLOW;
    /** 轉換後內容 */
    content: string;
}
/**
 * 單一檔案的轉換結果，依種類區分資料與字串兩種表示法
 */
export type IConvertedFile = IConvertedJsonFile | IConvertedTextFile;
/**
 * 轉換計畫：整批目標檔案的轉換結果
 */
export interface IConversionPlan {
    /** workspace 根目錄 */
    root: string;
    /** 目標檔案清單 */
    files: IConvertedFile[];
}
