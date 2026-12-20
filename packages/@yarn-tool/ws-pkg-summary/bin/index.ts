#!/usr/bin/env node

import { setupToYargs } from '../lib/cli/yargs-setting';
import { detectWsPkgTestFile } from '../lib/detect-test-file';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';

const argv = setupToYargs(yargs(hideBin(process.argv))).argv;

/**
 * 偵測結果（逐 pkg）輸出至 stdout；glob 失敗（如路徑不存在）時印出錯誤，避免未處理的 Promise 拒絕。
 */
detectWsPkgTestFile(argv.cwd)
	.then(results => console.dir(results, { depth: null }))
	.catch(console.error);


