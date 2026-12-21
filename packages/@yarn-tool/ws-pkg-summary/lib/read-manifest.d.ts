/**
 * 讀取指定路徑的 package.json 物件；
 * 路徑為空、檔案不存在、解析失敗或非物件內容時回傳 null。
 */
export declare function readManifest(manifestLocation: string | null): Record<string, unknown> | null;
/**
 * 讀取 manifest 的 name 欄位；無 manifest 或無 name 欄位時回傳 null。
 */
export declare function readManifestName(manifestLocation: string | null): string | null;
