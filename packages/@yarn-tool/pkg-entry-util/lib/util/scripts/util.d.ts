import { IPackageJson } from '@ts-type/package-dts';
export declare function _isScriptExists<K extends Extract<keyof T, string> | (string & {}), T extends IPackageJson['scripts'] = IPackageJson['scripts']>(scripts: T, name: K): scripts is T & {
    [key in K]: string & {};
};
