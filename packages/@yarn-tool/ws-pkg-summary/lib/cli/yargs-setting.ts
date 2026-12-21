import { Argv } from 'yargs';
import { IYargsSync, IYargsUnPackArgv, IUnpackYargsSyncPartial, IUnpackYargsSync } from '@yarn-tool/types';
import { ITSOmitIndexSignatures } from 'ts-type';

export type IWsPkgSummaryArgv = ITSOmitIndexSignatures<IUnpackYargsSync<ReturnType<typeof setupToYargs>>>;
export type IWsPkgSummaryArgvPartial = Partial<IWsPkgSummaryArgv>;

export function setupToYargs<T>(yargs: Argv<T>)
{
	const _return = yargs
		.scriptName('ws-pkg-summary')
		.usage('$0 [options]')
		.example([
			['$0', 'scan the nearest package of the current directory'],
			['$0 --workspaces', 'scan every package of the workspace'],
			['$0 --json', 'print results as JSON instead of a human-readable report'],
			['$0 --cwd path/to/pkg --max-results 5', 'scan a specific directory and report at most 5 packages'],
		])
		.epilogue('detects test file naming conventions, source extensions and common script languages')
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
		.option('maxResults', {
			alias: 'max-results',
			type: 'number',
			describe: 'limit the number of packages to report',
		})
		.option('startFrom', {
			alias: 'start-from',
			type: 'number',
			describe: 'skip the first N packages before reporting',
		})
	;

	return _return as any as IYargsSync<typeof _return>
}
