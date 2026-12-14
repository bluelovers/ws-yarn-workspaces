/// <reference types="node" />

import { describe, test, type TestContext } from 'node:test';

import { rewriteCommand } from '../../lib/rewrite';

/**
 * 改寫指令的單一測試用例
 */
export interface IRewriteCommandTestCase
{
	/** 用例名稱 */
	name: string;
	/** 原始指令 */
	input: string;
	/** 該 package.json 已宣告的依賴名稱 */
	dependencies?: readonly string[];
	/** 預期的改寫結果 */
	expected: string;
}

/**
 * 改寫指令的測試群組
 */
export interface IRewriteCommandTestGroup
{
	/** 群組名稱 */
	name: string;
	/** 該群組的用例 */
	testCases: readonly IRewriteCommandTestCase[];
}

/**
 * 依資料群組註冊測試：斷言鎖定核心契約（改寫後的指令），
 * 快照守護完整結構（紀錄內容與處置方式），兩者缺一不可
 *
 * @param groups - 要註冊的測試群組
 */
export function registerRewriteCommandTests(groups: readonly IRewriteCommandTestGroup[]): void
{
	for (const group of groups)
	{
		describe(group.name, () =>
		{
			for (const testCase of group.testCases)
			{
				test(testCase.name, (t: TestContext) =>
				{
					const result = rewriteCommand(testCase.input, {
						dependencies: new Set(testCase.dependencies ?? []),
					});

					t.assert.strictEqual(result.value, testCase.expected);
					t.assert.snapshot(result);
				});
			}
		});
	}
}
