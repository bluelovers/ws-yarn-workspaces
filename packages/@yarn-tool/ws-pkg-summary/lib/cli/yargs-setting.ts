import { Argv } from 'yargs';
import { IYargsSync, IYargsUnPackArgv, IUnpackYargsSyncPartial, IUnpackYargsSync } from '@yarn-tool/types';
import { ITSOmitIndexSignatures } from 'ts-type';

export type IWsPkgSummaryArgv = ITSOmitIndexSignatures<IUnpackYargsSync<ReturnType<typeof setupToYargs>>>;
export type IWsPkgSummaryArgvPartial = Partial<IWsPkgSummaryArgv>;

export function setupToYargs<T>(yargs: Argv<T>)
{
	const _return = yargs
		.option('cwd', {
			type: 'string',
			default: process.cwd(),
			describe: 'directory of the package to detect test files',
		})
		.option('json', {
			type: 'boolean',
			default: false,
			describe: 'print results as JSON instead of a human-readable report',
		})
		.option('workspaces', {
			alias: ['workspace', 'w', 'W'],
			type: 'boolean',
			default: false,
			describe: 'scan every package of the workspace instead of the nearest package',
		})
		.option('cwdFirst', {
			alias: 'cwd-first',
			type: 'boolean',
			default: false,
			describe: 'use cwd directly as the sampling root',
		})
		.option('deep', {
			type: 'number',
			describe: 'limit the directory depth of glob sampling',
		})
	;

	return _return as any as IYargsSync<typeof _return>
}
