#!/usr/bin/env node

import * as p from '@clack/prompts';
import { detectFnmAliasesAndVersions, detectFnmByExecPath, IDetectFnmAliasesVersionsResult } from '@yarn-tool/fnm-detect';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import {
	EnumFnmMigrationPick,
	_getFnmMigrateVersions,
	IFnmInstalledPackage,
	_listFnmInstalledPackages,
	_npmInstallGlobalToPrefix,
	_resolveFnmMigrateSpecs,
} from './migrate';
import { IFnmMigrationArgv, setupToYargs } from './yargs-setting';

/**
 * 以列表選擇版本；指向該版本的別名（如 default）作為提示，
 * 讓使用者可由別名辨識目前使用的版本
 *
 * @param message - 詢問標題 / Prompt message
 * @param versions - 可選的已安裝版本 / Installed versions to pick from
 * @param aliases - 別名對照，用於產生提示 / Alias map used for hints
 * @param exclude - 需排除的版本（如來源版本不可再當目標） / Version to exclude
 * @returns 選取的版本；取消時為 cancel symbol
 */
async function _promptSelectVersion(message: string, versions: readonly string[], aliases: IDetectFnmAliasesVersionsResult['aliases'], exclude?: string): Promise<string | symbol>
{
	const options = versions
		.filter(version => version !== exclude)
		.map((version) =>
		{
			const hint = Object.entries(aliases)
				.filter(([, target]) => target === version)
				.map(([name]) => name)
				.join(', ');

			return {
				value: version,
				label: version,
				hint: hint || undefined,
			};
		});

	return p.select({ message, options });
}

/**
 * 以複選列表選擇要遷移的套件：
 * (none) 與「全部」置於清單最前，其餘為版本A已安裝的套件
 *
 * @param packages - 版本A的已安裝套件清單 / Installed packages of version A
 * @returns 勾選的值；取消時為 cancel symbol
 */
async function _promptSelectPackages(packages: readonly IFnmInstalledPackage[]): Promise<string[] | symbol>
{
	return p.multiselect({
		message: 'Select packages to migrate',
		required: false,
		options: [
			{ value: EnumFnmMigrationPick.none, label: EnumFnmMigrationPick.none },
			{ value: EnumFnmMigrationPick.all, label: '全部' },
			...packages.map(pkg => ({ value: pkg.spec, label: pkg.spec })),
		],
	});
}

/**
 * 使用者取消互動時的收尾，回傳成功結束碼
 */
function _cancelFnmMigrationCli(): number
{
	p.cancel('Cancelled');

	return 0;
}

/**
 * fnm 套件遷移 CLI：詢問版本A → 版本B 與要遷移的套件，
 * 再逐套件安裝到目標版本
 *
 * @param argv - CLI 參數，已提供者略過對應詢問 / CLI args; provided ones skip their prompt
 * @returns 結束碼：全部成功或未選擇為 0，偵測失敗或有安裝失敗為 1
 */
export async function runFnmMigrationCli(argv: IFnmMigrationArgv): Promise<number>
{
	p.intro('fnm package migration');

	const detectMap = _getFnmMigrateVersions();

	if (!detectMap)
	{
		p.cancel('No fnm installation with installed node versions detected');

		return 1;
	}

	const versions = Object.keys(detectMap.versions);

	const from = argv.from ?? await _promptSelectVersion('Select source version (A)', versions, detectMap.aliases);

	if (p.isCancel(from))
	{
		return _cancelFnmMigrationCli();
	}

	const sourceRoot = detectMap.versions[from];

	if (!sourceRoot)
	{
		p.log.error(`Unknown version: ${from}`);

		return 1;
	}

	const to = argv.to ?? await _promptSelectVersion('Select target version (B)', versions, detectMap.aliases, from);

	if (p.isCancel(to))
	{
		return _cancelFnmMigrationCli();
	}

	const targetRoot = detectMap.versions[to];

	if (!targetRoot)
	{
		p.log.error(`Unknown version: ${to}`);

		return 1;
	}

	/**
	 * 待遷移規格：CLI 參數優先，否則從版本A的安裝目錄列舉後以列表選擇
	 */
	let specs: string[];

	if (argv.packages?.length)
	{
		specs = argv.packages;
	}
	else
	{
		const packages = await _listFnmInstalledPackages(sourceRoot);

		if (!packages.length)
		{
			p.log.warn(`No packages installed in ${from}`);
			specs = [];
		}
		else
		{
			const picked = await _promptSelectPackages(packages);

			if (p.isCancel(picked))
			{
				return _cancelFnmMigrationCli();
			}

			specs = _resolveFnmMigrateSpecs(picked, packages);
		}
	}

	if (!specs.length)
	{
		p.outro('No packages selected, nothing to migrate');

		return 0;
	}

	p.log.info(`Migrating ${specs.length} package(s): ${from} → ${to}`);

	let failed = 0;

	/**
	 * 逐套件安裝到目標版本；單一失敗不中斷其餘套件，
	 * 最後以失敗數決定結束碼
	 */
	for (const spec of specs)
	{
		p.log.step(`npm install -g ${spec}`);

		if (!_npmInstallGlobalToPrefix(targetRoot, spec))
		{
			failed += 1;
			p.log.error(`Install failed: ${spec}`);
		}
	}

	p.outro(failed ? `${failed} package(s) failed` : 'Migration completed');

	return failed ? 1 : 0;
}

/**
 * 解析 CLI 參數並執行遷移流程
 *
 * @returns 結束碼 / Exit code
 */
export async function _mainFnmMigrationCli(): Promise<number>
{
	const argv = setupToYargs(yargs(hideBin(process.argv))).argv;

	return runFnmMigrationCli(argv);
}

/**
 * 以進程結束碼回傳執行結果；發生例外時印出並以 1 結束，
 * 供入口檔與 bin 直接呼叫
 */
export function _runFnmMigrationCliMain(): void
{
	_mainFnmMigrationCli().then((exitCode) =>
	{
		process.exitCode = exitCode;
	}, (e) =>
	{
		console.error(e);
		process.exitCode = 1;
	});
}

if (require.main === module)
{
	_runFnmMigrationCliMain();
}
