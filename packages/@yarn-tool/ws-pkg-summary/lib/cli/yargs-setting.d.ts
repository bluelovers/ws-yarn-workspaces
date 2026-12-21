import { Argv } from 'yargs';
import { IYargsSync, IUnpackYargsSync } from '@yarn-tool/types';
import { ITSOmitIndexSignatures } from 'ts-type';
export type IWsPkgSummaryArgv = ITSOmitIndexSignatures<IUnpackYargsSync<ReturnType<typeof setupToYargs>>>;
export type IWsPkgSummaryArgvPartial = Partial<IWsPkgSummaryArgv>;
export declare function setupToYargs<T>(yargs: Argv<T>): IYargsSync<Argv<T & {
    cwd: string;
} & {
    json: boolean;
} & {
    workspaces: boolean;
} & {
    cwdFirst: boolean;
} & {
    deep: number;
} & {
    maxResults: number;
} & {
    startFrom: number;
}>>;
