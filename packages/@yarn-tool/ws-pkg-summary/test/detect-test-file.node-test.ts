import { test, type TestContext } from 'node:test';
import type { Entry } from 'fast-glob';
import { createSnapshotStringify, type ISerializeHookFn } from '@lazy-assert/node-snapshot-serializers';
import { __ROOT_WS } from '../../../../__root_ws';
import { _normalizePathForSnapshot } from '../../../../test/lib/normalizePathForSnapshot';
import {
	EnumFileExt,
	EnumLangFileExt,
	EnumTestFileConfig,
	EnumTestFilePattern,
	WS_PKG_FILE_SEARCH_LIMIT,
} from '../lib/const';
import {
	detectLangFileAt,
	detectSourceFileAt,
	detectTestFileAt,
	detectWsPkgTestFile,
} from '../lib/detect-test-file';
import {
	buildLangFileGlobPattern,
	buildLangFileGlobPatterns,
	buildSourceFileGlobPattern,
	buildTestConfigFileGlobPatterns,
	buildTestFileGlobPattern,
} from '../lib/glob-pattern';
import { parseTestFileName, splitFileName } from '../lib/parse-file-name';
import { isCompiledArtifact, resolveFileExt, resolveTestFilePatterns } from '../lib/resolve-file';
import path from 'upath2';
import { __TEST_FIXTURES } from './__root';

/**
 * 快照直接取原始結果，環境差異（絕對路徑）交由 serializer 的逐節點 hook
 * 於序列化時轉為佔位字串 (Placeholder)，快照可跨機器比較
 */
const normalizePathHook: ISerializeHookFn = (value) =>
	typeof value === 'string'
		? { newValue: _normalizePathForSnapshot(value) }
		: undefined;

/**
 * files 欄位的佔位字串：欄位本身保留在快照中以呈現結構，
 * 內容屬開發中套件的即時清單，不入快照
 */
const filesPlaceholder = '<files>';

/**
 * 開發中套件的取樣結果用 hook：files 會隨新增／改名檔案變動，
 * 於序列化時替換為佔位字串，其餘節點仍交由 normalizePathHook 處理。
 * 取樣結果為靜態 fixture 的測試不得套用，該處 files 須如實顯示。
 */
const placeholderVolatileFilesHook: ISerializeHookFn = (value, key) =>
	key === 'files'
		? { newValue: filesPlaceholder }
		: normalizePathHook(value, key);

const snapshotOptions = createSnapshotStringify({
	hooks: normalizePathHook,
});

const workspaceSnapshotOptions = createSnapshotStringify({
	hooks: placeholderVolatileFilesHook,
});

/**
 * 測試用固定結構 (Fixture) 根目錄：涵蓋原始檔、編譯產物、宣告檔與應被排除的目錄
 */
const fixtureRoot = path.join(__TEST_FIXTURES, 'detect-test-file');

test('detectTestFileAt 取樣測試檔並排除編譯產物', async (t: TestContext) =>
{
	const result = await detectTestFileAt(fixtureRoot, { limit: WS_PKG_FILE_SEARCH_LIMIT });

	/**
	 * 三種命名慣例與測試設定檔 (Test Config) 皆判定為存在，取樣到的副檔名為 .ts
	 */
	t.assert.equal(result.exists, true);
	t.assert.equal(result.ext, EnumFileExt.ts);
	t.assert.deepEqual(result.patterns, [
		EnumTestFilePattern.test,
		EnumTestFilePattern.spec,
		EnumTestFilePattern.testD,
		EnumTestFileConfig.playwrightConfig,
	]);

	/**
	 * 三份 .ts 測試檔與測試設定檔必須在取樣結果中
	 */
	for (const file of ['test/bar.test.ts', 'test/foo.spec.ts', 'test/types.test-d.ts', 'playwright.config.ts'])
	{
		t.assert.ok(result.files.includes(file), `取樣結果應包含 ${file}`);
	}

	/**
	 * foo.spec.js 因同目錄存在 foo.spec.ts 而排除；node_modules 內的測試檔不列入取樣
	 */
	for (const file of ['test/foo.spec.js', 'node_modules/dep/test/dep.test.ts'])
	{
		t.assert.ok(!result.files.includes(file), `取樣結果應排除 ${file}`);
	}

	t.assert.snapshot(result, snapshotOptions);
});

test('detectSourceFileAt 取樣原始碼並排除編譯產物與宣告檔', async (t: TestContext) =>
{
	const result = await detectSourceFileAt(fixtureRoot, { limit: WS_PKG_FILE_SEARCH_LIMIT });

	/**
	 * 三個應保留的檔案必須確實出現在取樣結果
	 */
	for (const file of ['index.ts', 'lib/util.js', 'standalone.d.ts'])
	{
		t.assert.ok(result.files.includes(file), `取樣結果應包含 ${file}`);
	}

	/**
	 * 測試設定檔 (Test Config) 屬測試段，不列入原始碼取樣
	 */
	t.assert.ok(!result.files.includes('playwright.config.ts'), '取樣結果應排除 playwright.config.ts');

	/**
	 * index.d.ts 與 index.js 因同目錄存在 index.ts 而排除；
	 * 無對應原始檔的 standalone.d.ts 與 lib/util.js 保留
	 */
	t.assert.snapshot(result, snapshotOptions);
});

test('detectLangFileAt 取樣語言檔案與語言專案設定檔', async (t: TestContext) =>
{
	const result = await detectLangFileAt(fixtureRoot, { limit: WS_PKG_FILE_SEARCH_LIMIT });

	/**
	 * pyproject.toml 不以語言副檔名命名，仍須以其所屬語言 (.py) 分組回傳
	 */
	const py = result.find(({ ext }) => ext === EnumLangFileExt.py);

	t.assert.ok(py, 'languages 應包含 .py 分組');
	t.assert.ok(py?.files.includes('pyproject.toml'), 'pyproject.toml 應列入 .py 分組');

	/**
	 * 分組序取自 EnumLangFileExt 宣告序，.py 為其首個成員
	 */
	t.assert.equal(result[0]?.ext, EnumLangFileExt.py);
});

test('取樣上限以 limit 筆原始命中為準', async (t: TestContext) =>
{
	const result = await detectTestFileAt(fixtureRoot, { limit: 5 });

	t.assert.ok(result.files.length > 0);
	t.assert.ok(result.files.length <= 5);

	/**
	 * 上限收緊取的是全量取樣的前綴，不應出現全量取樣以外的檔案
	 */
	const full = await detectTestFileAt(fixtureRoot, { limit: WS_PKG_FILE_SEARCH_LIMIT });

	for (const file of result.files)
	{
		t.assert.ok(full.files.includes(file), `${file} 應也在全量取樣結果中`);
	}

	t.assert.snapshot(result, snapshotOptions);
});

test('detectWsPkgTestFile 回傳 workspace 各 pkg 的分組結果', async (t: TestContext) =>
{
	/**
	 * 測試須涵蓋整個 workspace 才能取到本套件，故以 Infinity 關閉 maxResults 的預設 10 筆上限
	 */
	const result = await detectWsPkgTestFile(__ROOT_WS, {
		workspaces: true,
		maxResults: Number.POSITIVE_INFINITY,
	});
	const { results } = result;

	t.assert.ok(results.length > 0);

	/**
	 * 回傳須含輸入路徑與根目錄解析結果，供 CLI 註 cwd 與推導 manifest 所屬
	 */
	t.assert.equal(result.cwd, __ROOT_WS);
	t.assert.ok(result.rootData?.root);

	/**
	 * 每筆結果皆具備套件 manifest 路徑、分組後的 test / source / languages 欄位與原始檔清單
	 */
	for (const row of results)
	{
		t.assert.equal(typeof row.manifestLocation, 'string');
		t.assert.equal(typeof row.test.exists, 'boolean');
		t.assert.equal(typeof row.source.exists, 'boolean');
		t.assert.ok(Array.isArray(row.test.patterns));
		t.assert.ok(Array.isArray(row.test.files));
		t.assert.ok(Array.isArray(row.source.files));
		t.assert.ok(Array.isArray(row.languages));
	}

	const pkg = results.find(({ name }) => name === '@yarn-tool/ws-pkg-summary');

	if (!pkg)
	{
		return t.assert.fail(
			`workspace 結果應包含 @yarn-tool/ws-pkg-summary，實際 results ${results.length} 筆 / total ${result.total} 筆`,
		);
	}

	/**
	 * 分組結果須指向該套件的根目錄，且其測試檔與原始碼皆判定為存在
	 */
	t.assert.ok(pkg.root.endsWith('ws-pkg-summary'), `root 應指向 ws-pkg-summary，實際為 ${pkg.root}`);
	t.assert.equal(pkg.test.exists, true);
	t.assert.equal(pkg.source.exists, true);

	/**
	 * 該套件自有的 .node-test.ts 必須判定為 nodeTest 慣例；
	 * 原始碼取樣以 .ts 起頭，副檔名判定為 .ts
	 */
	t.assert.ok(pkg.test.patterns.includes(EnumTestFilePattern.nodeTest), '測試檔慣例應包含 nodeTest');
	t.assert.equal(pkg.source.ext, EnumFileExt.ts);

	t.assert.snapshot(pkg, workspaceSnapshotOptions);
});

test('splitFileName 拆解副檔名，宣告檔合併為單一副檔名', (t: TestContext) =>
{
	t.assert.deepEqual(splitFileName('index.ts'), { segments: ['index', 'ts'], ext: '.ts' });
	t.assert.deepEqual(splitFileName('a.b.test.ts'), { segments: ['a', 'b', 'test', 'ts'], ext: '.ts' });
	t.assert.deepEqual(splitFileName('index.d.ts'), { segments: ['index', 'd', 'ts'], ext: '.d.ts' });
	t.assert.deepEqual(splitFileName('loader-import.d.mts'), { segments: ['loader-import', 'd', 'mts'], ext: '.d.mts' });
	t.assert.equal(splitFileName('README').ext, null);
});

test('parseTestFileName 判定中綴 pattern 慣例與測試設定檔 basename', (t: TestContext) =>
{
	const parse = (name: string) => parseTestFileName({ name } as unknown as Entry);

	t.assert.deepEqual(parse('a.test.ts'), { pattern: EnumTestFilePattern.test, ext: '.ts' });
	t.assert.deepEqual(parse('a.node-spec.ts'), { pattern: EnumTestFilePattern.nodeSpec, ext: '.ts' });
	t.assert.deepEqual(parse('a.test-d.ts'), { pattern: EnumTestFilePattern.testD, ext: '.ts' });

	/**
	 * 測試設定檔 (Test Config) 無中綴 pattern，改以完整 basename 判定
	 */
	t.assert.deepEqual(parse('playwright.config.ts'), {
		pattern: EnumTestFileConfig.playwrightConfig,
		ext: '.ts',
	});

	t.assert.equal(parse('a.unknown.ts'), null);
	t.assert.equal(parse('a.ts'), null);

	/**
	 * 設定檔 basename 不符者不因含 config 字樣而誤判
	 */
	t.assert.equal(parse('vite.config.ts'), null);
});

test('resolveTestFilePatterns 去重後依各 Enum 宣告序分段回傳', (t: TestContext) =>
{
	const resolved = resolveTestFilePatterns([
		{ pattern: EnumTestFilePattern.spec, ext: '.ts' },
		{ pattern: EnumTestFilePattern.test, ext: '.js' },
		{ pattern: EnumTestFileConfig.playwrightConfig, ext: '.ts' },
		{ pattern: EnumTestFilePattern.spec, ext: '.ts' },
	]);

	t.assert.deepEqual(resolved, [
		EnumTestFilePattern.test,
		EnumTestFilePattern.spec,
		EnumTestFileConfig.playwrightConfig,
	]);
});

test('resolveFileExt：.ts 存在即優先，不受出現次數影響', (t: TestContext) =>
{
	t.assert.equal(resolveFileExt(['.js', '.js', '.js', '.js', '.ts']), '.ts');
});

test('resolveFileExt：無 .ts 時取次數最多者，平手依優先序、未知排最後', (t: TestContext) =>
{
	t.assert.equal(resolveFileExt(['.js', '.js', '.mjs']), '.js');
	t.assert.equal(resolveFileExt(['.mjs', '.js']), '.js');
	t.assert.equal(resolveFileExt(['.json', '.mjs']), '.mjs');
	t.assert.equal(resolveFileExt(['.json']), '.json');
	t.assert.equal(resolveFileExt([]), null);
});

test('isCompiledArtifact 判定宣告檔與編譯產物', (t: TestContext) =>
{
	const entry = (path: string) => ({ path } as unknown as Entry);

	/**
	 * 宣告檔僅在同目錄存在同語言原始檔時為產物
	 */
	t.assert.equal(isCompiledArtifact(fixtureRoot, entry('index.d.ts'), '.d.ts'), true);
	t.assert.equal(isCompiledArtifact(fixtureRoot, entry('standalone.d.ts'), '.d.ts'), false);

	/**
	 * 同 basename 存在更高優先序副檔名時為產物，否則為原始檔
	 */
	t.assert.equal(isCompiledArtifact(fixtureRoot, entry('index.js'), '.js'), true);
	t.assert.equal(isCompiledArtifact(fixtureRoot, entry('test/foo.spec.js'), '.js'), true);
	t.assert.equal(isCompiledArtifact(fixtureRoot, entry('lib/util.js'), '.js'), false);

	/**
	 * 最高優先序與未知副檔名直接視為原始檔，不發起檔案系統檢查
	 */
	t.assert.equal(isCompiledArtifact(fixtureRoot, entry('index.ts'), '.ts'), false);
	t.assert.equal(isCompiledArtifact(fixtureRoot, entry('data.json'), '.json'), false);
});

test('glob 比對式由單一來源展開', (t: TestContext) =>
{
	t.assert.equal(buildTestFileGlobPattern(), '**/*.{test,spec,node-test,node-spec,test-d}.*');
	t.assert.equal(buildSourceFileGlobPattern(), '**/*.{ts,mts,cts,tsx,js,mjs,cjs}');

	/**
	 * 測試設定檔 (Test Config) 以完整 basename 比對，不併入中綴 pattern 的大括號式
	 */
	t.assert.deepEqual(buildTestConfigFileGlobPatterns(), ['**/playwright.config.*']);

	/**
	 * 語言專案設定檔 (Project Config) 同樣以完整 basename 比對，與語言副檔名式並列
	 */
	t.assert.deepEqual(buildLangFileGlobPatterns(), [
		buildLangFileGlobPattern(),
		'**/pyproject.toml',
	]);
});
