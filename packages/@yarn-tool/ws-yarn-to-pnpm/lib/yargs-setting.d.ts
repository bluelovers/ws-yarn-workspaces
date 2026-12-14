import { Argv } from 'yargs';
import { IYargsSync } from '@yarn-tool/types';
export declare function setupToYargs<T>(yargs: Argv<T>): IYargsSync<Argv<T & {
    cwd: string;
} & {
    write: boolean;
} & {
    "dry-run": boolean;
} & {
    json: boolean;
} & {
    verbose: boolean;
}>>;
