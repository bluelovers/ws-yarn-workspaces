import { IRewriteNote } from './types';
/**
 * 指令段與其間的分隔符
 */
export interface ICommandSegmentText {
    /** false 代表 `&&`、`||`、`;`、`|` 分隔符 */
    isCommand: boolean;
    /** 原文，保留所有空白以確保重新組合後與原文一致 */
    text: string;
}
/**
 * 改寫選項
 */
export interface IRewriteCommandOptions {
    /** 已宣告的依賴名稱；npm scripts 會把 node_modules/.bin 放進 PATH，已宣告者可直接呼叫 */
    dependencies?: ReadonlySet<string>;
}
/**
 * 改寫結果
 */
export interface IRewriteCommandResult {
    /** 改寫後文字 */
    value: string;
    /** 改寫與待辦紀錄，自動改寫排在人工待辦之前 */
    notes: IRewriteNote[];
}
/**
 * 以 `&&`、`||`、`;`、`|` 拆分指令，分隔符獨立保留
 *
 * @param input - 指令文字
 * @returns 指令段與分隔符
 */
export declare function splitCommandSegments(input: string): ICommandSegmentText[];
/**
 * 依原順序組回指令文字
 *
 * @param segments - 指令段與分隔符
 * @returns 指令文字
 */
export declare function joinCommandSegments(segments: readonly ICommandSegmentText[]): string;
/**
 * 移除符合條件的指令段，並清掉因此懸空的分隔符
 *
 * @param input - 指令文字
 * @param shouldDrop - 判斷該指令段是否移除
 * @returns 結果文字與是否有段落被移除
 */
export declare function dropCommandSegments(input: string, shouldDrop: (command: string) => boolean): {
    value: string;
    dropped: boolean;
};
/**
 * 建立 script 參照檢查：`node --run <name>` 與 `run <name>` 都算參照
 *
 * @param names - script 名稱集合
 * @returns 判斷單一指令段是否參照了其中一個 script
 */
export declare function createScriptReferenceMatcher(names: Iterable<string>): (command: string) => boolean;
/**
 * 判斷文字是否含有 yarn 指令
 *
 * @param text - 待檢查文字
 * @returns 是否含有 yarn 指令
 */
export declare function hasYarnCommand(text: string): boolean;
/**
 * 改寫單一指令文字：可安全的項目直接改寫，不確定的項目只回報不修改
 *
 * @param input - 原始指令文字
 * @param options - 改寫選項
 * @returns 改寫後文字與紀錄
 */
export declare function rewriteCommand(input: string, options?: IRewriteCommandOptions): IRewriteCommandResult;
/**
 * 判斷 script 是否已全數以 `echo ` 註解且涉及被停用的指令；
 * 這種 script 已無作用，呼叫端可一併移除
 *
 * @param text - script 內容
 * @returns 是否已無作用
 */
export declare function isEchoDisabledScript(text: string): boolean;
