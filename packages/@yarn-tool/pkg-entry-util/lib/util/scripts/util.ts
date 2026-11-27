import { IPackageJson } from '@ts-type/package-dts';

export function _isScriptExists<K extends Extract<keyof T, string> | (string & {}), T extends IPackageJson['scripts'] = IPackageJson['scripts']>(scripts: T, name: K): scripts is T & {
	[key in K]: string & {};
}
{
	return scripts?.[name]?.length > 0;
}
