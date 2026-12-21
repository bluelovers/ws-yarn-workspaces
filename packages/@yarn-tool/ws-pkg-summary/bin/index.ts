#!/usr/bin/env node

import { setupToYargs, setupWsPkgSummaryUsage } from '../lib/cli/yargs-setting';
import { formatWsPkgTestFileResult } from '../lib/cli/format-result';
import { detectWsPkgTestFile } from '../lib/detect-test-file';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';

const argv = setupToYargs(setupWsPkgSummaryUsage(yargs(hideBin(process.argv)))).argv;

/**
 * 輸出格式依 --json 分流：機器可讀的 JSON 或人可讀的報告；
 * 偵測失敗（如路徑不存在）時印出帶前綴的錯誤訊息，
 * 避免未處理的 Promise 拒絕與裸 Error 堆疊。
 */
detectWsPkgTestFile(argv.cwd, argv)
	.then(result =>
	{
		console.log(argv.json
			? JSON.stringify(result, null, 2)
			: formatWsPkgTestFileResult(result));
	})
	.catch((error: Error) => console.error(`ws-pkg-summary: ${error.message}`));


