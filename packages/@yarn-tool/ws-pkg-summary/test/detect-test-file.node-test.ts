import { test, type TestContext } from 'node:test';
import { createSnapshotStringify, type ISerializeHookFn } from '@lazy-assert/node-snapshot-serializers';
import { __ROOT_WS } from '../../../../__root_ws';
import { _normalizePathForSnapshot } from '../../../../test/lib/normalizePathForSnapshot';
import {
	detectSourceFileAt,
	detectTestFileAt,
	detectWsPkgTestFile,
	WS_PKG_FILE_SEARCH_LIMIT,
} from '../lib/detect-test-file';

/**
 * 快照直接取原始結果，環境差異（絕對路徑）交由 serializer 的逐節點 hook
 * 於序列化時轉為佔位字串 (Placeholder)，快照可跨機器比較
 */
const normalizePathHook: ISerializeHookFn = (value) =>
	typeof value === 'string'
		? { newValue: _normalizePathForSnapshot(value) }
		: undefined;

const snapshotOptions = createSnapshotStringify({
	hooks: normalizePathHook,
});

/**
 * 測試用固定結構 (Fixture) 根目錄：涵蓋原始檔、編譯產物、宣告檔與應被排除的目錄
 */
const fixtureRoot = `${__ROOT_WS}/packages/@yarn-tool/ws-pkg-summary/test/fixtures/detect-test-file`;

test('detectTestFileAt 取樣測試檔並排除編譯產物', async (t: TestContext) =>
{
	const result = await detectTestFileAt(fixtureRoot, WS_PKG_FILE_SEARCH_LIMIT);

	/**
	 * foo.spec.js 因同目錄存在 foo.spec.ts 而排除；node_modules、dist、coverage 不列入取樣
	 */
	t.assert.snapshot(result, snapshotOptions);
});

test('detectSourceFileAt 取樣原始碼並排除編譯產物與宣告檔', async (t: TestContext) =>
{
	const result = await detectSourceFileAt(fixtureRoot, WS_PKG_FILE_SEARCH_LIMIT);

	/**
	 * index.d.ts 與 index.js 因同目錄存在 index.ts 而排除；
	 * 無對應原始檔的 standalone.d.ts 與 lib/util.js 保留
	 */
	t.assert.snapshot(result, snapshotOptions);
});

test('取樣上限以 limit 筆原始命中為準', async (t: TestContext) =>
{
	const result = await detectTestFileAt(fixtureRoot, 1);

	t.assert.ok(result.files.length <= 1);
});

test('detectWsPkgTestFile 回傳 workspace 各 pkg 的分組結果', async (t: TestContext) =>
{
	const results = await detectWsPkgTestFile(__ROOT_WS);

	t.assert.ok(results.length > 0);

	/**
	 * 每筆結果皆具備分組後的 test / source 欄位與原始檔清單
	 */
	for (const row of results)
	{
		t.assert.equal(typeof row.test.exists, 'boolean');
		t.assert.equal(typeof row.source.exists, 'boolean');
		t.assert.ok(Array.isArray(row.test.patterns));
		t.assert.ok(Array.isArray(row.test.files));
		t.assert.ok(Array.isArray(row.source.files));
	}

	const pkg = results.find(({ name }) => name === '@yarn-tool/ws-pkg-summary');

	if (!pkg)
	{
		return t.assert.fail('workspace 結果應包含 @yarn-tool/ws-pkg-summary');
	}

	t.assert.snapshot(pkg, snapshotOptions);
});
