#!/usr/bin/env node

import * as p from '@clack/prompts';
import { detectFnmAliasesAndVersions, detectFnmByExecPath, IDetectFnmAliasesVersionsResult } from '@yarn-tool/fnm-detect';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import {
	EnumFnmMigrationPick,
	EnumFnmMigrationVersionPin,
	_getFnmMigrateVersions,
	IFnmInstalledPackage,
	_listFnmInstalledPackages,
	_npmInstallGlobalToPrefix,
	_pickFnmInstalledPackages,
	_resolveFnmMigratePath,
	_resolveFnmMigrateVersion,
	_sortFnmMigrateVersions,
	_verifyFnmMigrateSpecs,
} from './cli/migrate';
import { IFnmMigrationArgv, setupToYargs } from './cli/yargs-setting';

/**
 * 以列表選擇版本；符合的別名以 `版本號 (別名)` 呈現，
 * 讓使用者可由別名辨識目前使用的版本
 *
 * @param message - 詢問標題
 * @param versions - 可選的已安裝版本
 * @param aliases - 別名對照，用於標註於版本號後方
 * @param exclude - 需排除的版本（如來源版本不可再當目標）
 * @returns 選取的版本；取消時為 cancel symbol
 */
async function _promptSelectVersion(message: string, versions: readonly string[], aliases: IDetectFnmAliasesVersionsResult['aliases'], exclude?: string): Promise<string | symbol>
{
	const options = versions
		.filter(version => version !== exclude)
		.map((version) =>
		{
			/**
			 * 只標註指向該版本的別名；無符合別名時維持純版本號
			 */
			const matched = Object.entries(aliases)
				.filter(([, target]) => target === version)
				.map(([name]) => name);

			return {
				value: version,
				label: matched.length ? `${version} (${matched.join(', ')})` : version,
			};
		});

	return p.select({ message, options });
}

/**
 * 以複選列表選擇要遷移的套件：
 * (none) 與「全部」置於清單最前，其餘為版本A已安裝的套件（標籤附安裝版本）
 *
 * @param packages - 版本A的已安裝套件清單
 * @returns 勾選的套件名稱；取消時為 cancel symbol
 */
async function _promptSelectPackages(packages: readonly IFnmInstalledPackage[]): Promise<string[] | symbol>
{
	return p.multiselect({
		message: 'Select packages to migrate',
		required: false,
		options: [
			{ value: EnumFnmMigrationPick.none, label: EnumFnmMigrationPick.none },
			{ value: EnumFnmMigrationPick.all, label: '全部' },
			...packages.map(pkg => ({ value: pkg.name, label: pkg.spec })),
		],
	});
}

/**
 * 詢問安裝時是否附帶版本號；
 * 不帶版本號（安裝最新版）置於首位作為預設
 *
 * @returns 選取的選項；取消時為 cancel symbol
 */
async function _promptSelectVersionPin(): Promise<string | symbol>
{
	return p.select({
		message: 'Include package version when installing?',
		options: [
			{ value: EnumFnmMigrationVersionPin.without, label: 'without version (install latest)' },
			{ value: EnumFnmMigrationVersionPin.with, label: 'with version (pinned as installed)' },
		],
	});
}

/**
 * 判斷互動是否被取消：
 * 以型別守衛包覆 p.isCancel，讓後續流程能把選取結果收窄為字串
 */
function _isFnmMigrationCancelled(value: unknown): value is symbol
{
	return p.isCancel(value);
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
 * 不詢問模式的必要參數檢查：
 * 缺少來源、目標或套件範圍（--packages / --all）任一即拋錯，不退回互動詢問
 *
 * @param argv - CLI 參數
 * @throws 缺少必要參數時拋出 Error
 */
function _assertFnmMigrationNoPromptArgs(argv: IFnmMigrationArgv): void
{
	if (!argv.from)
	{
		throw new Error('Missing required argument: --from');
	}

	if (!argv.to)
	{
		throw new Error('Missing required argument: --to');
	}

	if (!argv.packages?.length && !argv.all)
	{
		throw new Error('Missing required argument: --packages or --all');
	}
}

/**
 * fnm 套件遷移 CLI：詢問版本A → 版本B 與要遷移的套件，
 * 再逐套件安裝到目標版本，結束前查核存在性與版本編號；
 * --dry-run 只列印安裝指令、--no-prompt 不詢問（缺必要參數即拋錯）、
 * --all 整批安裝
 *
 * @param argv - CLI 參數，已提供者略過對應詢問
 * @returns 結束碼：全部成功或未選擇為 0，偵測失敗或有安裝失敗為 1
 */
export async function runFnmMigrationCli(argv: IFnmMigrationArgv): Promise<number>
{
	/**
	 * 不詢問模式先驗證必要參數，缺少任一即拋錯
	 */
	if (!argv.prompt)
	{
		_assertFnmMigrationNoPromptArgs(argv);
	}

	p.intro('fnm package migration');

	const detectMap = _getFnmMigrateVersions();

	if (!detectMap)
	{
		p.cancel('No fnm installation with installed node versions detected');

		return 1;
	}

	/**
	 * 版本清單：default 優先，其餘由新至舊
	 */
	const versions = _sortFnmMigrateVersions(Object.keys(detectMap.versions), detectMap.aliases);

	const from = argv.from ?? await _promptSelectVersion('Select source version (A)', versions, detectMap.aliases);

	if (_isFnmMigrationCancelled(from))
	{
		return _cancelFnmMigrationCli();
	}

	/**
	 * 以別名或版本號解析安裝目錄，--from 可直接指定 default 等別名
	 */
	const sourceRoot = _resolveFnmMigratePath(detectMap, from);

	if (!sourceRoot)
	{
		p.log.error(`Unknown version or alias: ${from}`);

		return 1;
	}

	/**
	 * 選單排除以解析後的版本為準，
	 * 否則 --from 傳別名時排除不到對應版本
	 */
	const fromVersion = _resolveFnmMigrateVersion(detectMap, from);

	const to = argv.to ?? await _promptSelectVersion('Select target version (B)', versions, detectMap.aliases, fromVersion);

	if (_isFnmMigrationCancelled(to))
	{
		return _cancelFnmMigrationCli();
	}

	const targetRoot = _resolveFnmMigratePath(detectMap, to);

	if (!targetRoot)
	{
		p.log.error(`Unknown version or alias: ${to}`);

		return 1;
	}

	/**
	 * 以解析後的路徑比較：互動選單已排除版本A，
	 * 此處防範 --to 以別名與版本號混用指定為同一版本
	 */
	if (sourceRoot === targetRoot)
	{
		p.log.error('Target version must be different from source version');

		return 1;
	}

	/**
	 * 待遷移規格的來源優先序：--packages 明確指定、--all 整批，
	 * 否則從版本A的安裝目錄列舉後以列表選擇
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
			/**
			 * --all 整批取用清單，不進入列表選擇
			 */
			let selected: IFnmInstalledPackage[];

			if (argv.all)
			{
				selected = packages;
			}
			else
			{
				const picked = await _promptSelectPackages(packages);

				if (_isFnmMigrationCancelled(picked))
				{
					return _cancelFnmMigrationCli();
				}

				selected = _pickFnmInstalledPackages(picked, packages);
			}

			if (selected.length)
			{
				/**
				 * 不詢問模式沿用預設（不帶版本號），其餘情況詢問；
				 * 帶版本號時沿用版本A安裝的版本，
				 * 否則只給名稱讓 npm 安裝最新版
				 */
				const pin = argv.prompt
					? await _promptSelectVersionPin()
					: EnumFnmMigrationVersionPin.without;

				if (_isFnmMigrationCancelled(pin))
				{
					return _cancelFnmMigrationCli();
				}

				specs = selected.map(pkg => pin === EnumFnmMigrationVersionPin.with ? pkg.spec : pkg.name);
			}
			else
			{
				specs = [];
			}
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
		/**
		 * dry-run 只列印將執行的指令，不實際安裝
		 */
		if (argv.dryRun)
		{
			p.log.step(`[dry-run] npm install -g ${spec} (prefix: ${targetRoot})`);
			continue;
		}

		p.log.step(`npm install -g ${spec}`);

		if (!_npmInstallGlobalToPrefix(targetRoot, spec))
		{
			failed += 1;
			p.log.error(`Install failed: ${spec}`);
		}
	}

	/**
	 * dry-run 未實際安裝，跳過查核；
	 * 其餘情況逐套件確認是否已存在於目標版本及其版本編號
	 */
	if (!argv.dryRun)
	{
		const verified = await _verifyFnmMigrateSpecs(specs, targetRoot);

		for (const result of verified)
		{
			if (result.exists)
			{
				p.log.step(`Found in ${to}: ${result.name}@${result.version}`);
			}
			else
			{
				p.log.error(`Not found in ${to}: ${result.name}`);
			}
		}
	}

	p.outro(failed ? `${failed} package(s) failed` : argv.dryRun ? 'Dry run completed' : 'Migration completed');

	return failed ? 1 : 0;
}

/**
 * 解析 CLI 參數並執行遷移流程
 *
 * @returns 結束碼
 */
export async function _mainFnmMigrationCli(): Promise<number>
{
	const argv = setupToYargs(yargs(hideBin(process.argv)).help()).argv;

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

export default _runFnmMigrationCliMain;
