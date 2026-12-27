import { EnumConversionKind, IConversionFinding, IConversionJsonInput, IConversionTextInput, IConvertedJsonFile, IConvertedTextFile, IRewriteNote } from './types';
import { IPackageJson } from '@ts-type/package-dts/package-json';
import { ILernaJson } from '@ts-type/package-dts/lerna-json';
/**
 * 將改寫紀錄轉為發現項目
 *
 * @param kind - 目標檔案類型
 * @param file - 檔案路徑
 * @param location - 檔案內位置
 * @param note - 改寫紀錄
 * @returns 發現項目
 */
export declare function toConversionFinding(kind: EnumConversionKind, file: string, location: string, note: IRewriteNote): IConversionFinding;
/**
 * 轉換 package.json：改寫 scripts 與 packageManager，內容未變動時不標記為已變動
 *
 * @param input - 待轉換的 package.json
 * @returns 轉換結果
 */
export declare function analyzePackageJson(input: IConversionJsonInput<IPackageJson>): IConvertedJsonFile<IPackageJson>;
/**
 * 轉換 lerna.json：npmClient 換成 pnpm 並移除 useWorkspaces，其餘 yarn 殘留交由人工判定
 *
 * @param input - 待轉換的 lerna.json
 * @returns 轉換結果
 */
export declare function analyzeLernaJson(input: IConversionJsonInput<ILernaJson>): IConvertedJsonFile<ILernaJson>;
/**
 * 轉換 CI 工作流程：逐行改寫指令並保留原始換行，註解行不參與改寫
 *
 * @param input - 待轉換的工作流程
 * @returns 轉換結果
 */
export declare function analyzeWorkflowText(input: IConversionTextInput): IConvertedTextFile;
