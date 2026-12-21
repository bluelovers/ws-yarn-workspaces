import { readJSONSync } from '@bluelovers/fs-json';

/**
 * 讀取指定路徑的 package.json 物件；
 * 路徑為空、檔案不存在、解析失敗或非物件內容時回傳 null。
 */
export function readManifest(manifestLocation: string | null): Record<string, unknown> | null
{
	if (!manifestLocation)
	{
		return null;
	}

	try
	{
		const parsed: unknown = readJSONSync(manifestLocation);

		return parsed && typeof parsed === 'object' ? parsed as Record<string, unknown> : null;
	}
	catch
	{
		return null;
	}
}

/**
 * 讀取 manifest 的 name 欄位；無 manifest 或無 name 欄位時回傳 null。
 */
export function readManifestName(manifestLocation: string | null): string | null
{
	const name = readManifest(manifestLocation)?.['name'];

	return typeof name === 'string' ? name : null;
}
