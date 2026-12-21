import { Entry } from 'fast-glob';
import { EnumFileExt, EnumTestFilePattern } from './const';
import { IFileExt, IFileNameParts, ITestFileNaming } from './types';

/**
 * 拆解檔名片段並取副檔名（含前導點），無延伸段時 ext 為 null；
 * 宣告檔的 .d 與語言副檔名合併為單一副檔名（如 index.d.ts → .d.ts）。
 */
export function splitFileName(name: string): { segments: string[]; ext: IFileExt | null }
{
	const segments = name.split('.');

	if (segments.length > 2 && segments[segments.length - 2] === 'd')
	{
		return {
			segments,
			ext: `.${segments[segments.length - 2]}.${segments[segments.length - 1]}`,
		};
	}

	return {
		segments,
		ext: segments.length > 1 ? `.${segments[segments.length - 1]}` : null,
	};
}

/**
 * 以檔名拆解測試檔為 pattern 慣例與副檔名；
 * 檔名須具備 名稱.中綴.副檔名 三段且中綴屬已知慣例，否則回傳 null。
 */
export function parseTestFileNameByName(name: string): ITestFileNaming | null
{
	const { segments, ext } = splitFileName(name);

	if (segments.length < 3 || !ext)
	{
		return null;
	}

	const pattern = segments[segments.length - 2] as EnumTestFilePattern;

	if (!Object.values(EnumTestFilePattern).includes(pattern))
	{
		return null;
	}

	return {
		pattern,
		ext,
	};
}

/**
 * 拆解 glob 命中的檔名 (Entry) 為 pattern 慣例與副檔名。
 */
export function parseTestFileName(entry: Entry): ITestFileNaming | null
{
	return parseTestFileNameByName(entry.name);
}

/**
 * 解析原始檔名為副檔名組成，無延伸段時回傳 null。
 */
export function parseSourceFileName(entry: Entry): IFileNameParts | null
{
	const { ext } = splitFileName(entry.name);

	return ext ? { ext } : null;
}

/**
 * 判定命中是否為宣告檔 (.d.ts)；宣告檔由其餘段串流取樣，
 * 純 .ts 段串流一律略過。
 */
export function isDeclarationEntry(entry: Entry): boolean
{
	return splitFileName(entry.name).ext === EnumFileExt.dTs;
}
