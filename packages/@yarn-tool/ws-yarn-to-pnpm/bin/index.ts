#!/usr/bin/env node

import { setupToYargs } from '../lib/yargs-setting';
import { runConversion } from '../lib/run';
import { formatConversionJson, formatConversionReport } from '../lib/report';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';

const argv = setupToYargs(yargs(hideBin(process.argv))).argv;

/** 預設套用安全改寫，`--dry-run` 只回報不落盤 */
const applied = Boolean(argv.write) && !Boolean(argv['dry-run']);

const { plan, written } = runConversion({
	cwd: typeof argv.cwd === 'string' ? argv.cwd : undefined,
	write: applied,
});

const output = Boolean(argv.json)
	? formatConversionJson(plan, { applied, written })
	: formatConversionReport(plan, { applied, written });

process.stdout.write(`${output}\n`);
