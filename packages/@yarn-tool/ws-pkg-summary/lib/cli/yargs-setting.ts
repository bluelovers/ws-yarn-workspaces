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
	;

	return _return as any as IYargsSync<typeof _return>
}
