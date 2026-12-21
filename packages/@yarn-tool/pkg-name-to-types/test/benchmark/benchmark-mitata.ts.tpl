#!/usr/bin/env tsx
/**
 * @see https://github.com/evanwashere/mitata
 */
import { bench, run, summary } from 'mitata';

async function main(): Promise<void>
{
	summary(() =>
	{
		bench('title 01', () =>
		{
			// TODO
		});

		bench('title 02', () =>
		{
			// TODO
		});

	});

	/**
	 * 經 observe 收集各項統計後，於表格末尾補印吞吐率 (Ops/sec)，
	 * 使輸出可與既有 benchmark.js 的 ops/sec 格式直接對照
	 */
	const opsPerSec: string[] = [];

	await run({
		observe(result)
		{
			for (const r of result.runs)
			{
				if (r.stats)
				{
					opsPerSec.push(`${r.name} x ${Math.round(1e9 / r.stats.avg).toLocaleString('en-US')} ops/sec`);
				}
			}
			return result;
		},
	});

	console.log('\n' + opsPerSec.join('\n'));
}

void main();
