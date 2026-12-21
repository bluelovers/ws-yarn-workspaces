import { IFileSample, ICollectFileSamplesOptions, ISinglePatternSampleOptions, IFileNameParts } from './types';
export declare function arrayfromAsync<T>(asyncIterable: AsyncIterable<T>): Promise<T[]>;
/**
 * 串流取樣：依純 .ts 段與其餘段的式逐筆解析並收集前 limit 筆有效命中，取滿即中止串流，避免掃描整個目錄樹。
 *
 * 取樣依序推進三個階段：genTs 先取 WS_PKG_FILE_TS_FIRST_LIMIT 筆 .ts 樣本；
 * genOther 與 genTs 輪流各取一筆直到 stop()；最後由 genTs 接力至延伸上限。
 */
export declare function collectFileSamplesGenerator<T extends IFileNameParts>(options: ICollectFileSamplesOptions<T>): AsyncGenerator<IFileSample<T>, void, unknown>;
/**
 * 串流取樣：依純 .ts 段與其餘段的式逐筆解析並收集前 limit 筆有效命中，取滿即中止串流，避免掃描整個目錄樹。
 */
export declare function collectFileSamples<T extends IFileNameParts>(options: ICollectFileSamplesOptions<T>): Promise<IFileSample<T>[]>;
/**
 * 以單一 glob 式取樣：用於不需分段優先序的場景（如一般語言偵測），
 * 逐筆收集前 limit 筆有效命中即止，同樣以 deep 限制目錄深度。
 */
export declare function collectFileSamplesByPattern<T extends IFileNameParts>(options: ISinglePatternSampleOptions<T>): Promise<IFileSample<T>[]>;
/**
 * 取樣完成後過濾編譯產物，使次數與清單只反映原始檔。
 */
export declare function pickOriginalSamples<T extends IFileNameParts>(root: string, samples: readonly IFileSample<T>[]): IFileSample<T>[];
