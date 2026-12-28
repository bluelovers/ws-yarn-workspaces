import { Argv } from 'yargs';
import { IYargsSync, IUnpackYargsSync } from '@yarn-tool/types';
import { ITSOmitIndexSignatures } from 'ts-type';
export type IFnmMigrationArgv = ITSOmitIndexSignatures<IUnpackYargsSync<ReturnType<typeof setupToYargs>>>;
export type IFnmMigrationArgvPartial = Partial<IFnmMigrationArgv>;
export declare function setupToYargs<T>(yargs: Argv<T>): IYargsSync<Argv<T & {
    from: string;
} & {
    to: string;
} & {
    packages: string[];
} & {
    dryRun: boolean;
} & {
    prompt: boolean;
} & {
    all: boolean;
}>>;
