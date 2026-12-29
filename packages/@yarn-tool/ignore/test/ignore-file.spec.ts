//@noUnusedParameters:false

import { test, type TestContext } from 'node:test'
import path from 'upath2'
import { readFileSync } from 'fs-iconv'
import { LF } from 'crlf-normalize'
import { IgnoreFile } from '../lib/IgnoreFile'
import { lineType } from '../lib/line-token'
import { __TEST_FIXTURES, __TEST_TEMP } from './__root'
import { snapshotIgnoreFile } from './lib/test-helper'
import { EnumConst, EnumIgnoreFileAddHeaderMode, EnumIgnoreFileAddHeaderOrder, EnumLineType } from '../lib/types';

/**
 * 起點：資料夾內有 nested/.dockerignore，可驗證「指定檔名」的搜尋
 */
const __NESTED_DIR = path.join(__TEST_FIXTURES, 'ignore-files', 'nested')
const __FIXTURE_DIR = path.join(__TEST_FIXTURES, 'ignore-files')
const __FIXTURE_GITIGNORE = path.join(__FIXTURE_DIR, '.gitignore')

/**
 * issues/merge 的既有檔案：頂端兩行為檔案抬頭，用來驗證抬頭的偵測與輸出位置
 */
const __FIXTURE_HEADER_GITIGNORE = path.join(__TEST_FIXTURES, 'issues/merge/001-exists.gitignore')

/**
 * 取得行陣列頂端連續的註解區塊作為檔案抬頭，
 * 回傳抬頭與修剪後的內文
 *
 * fixture 的抬頭即為開頭兩行註解，其後為空行與內文
 */
const detectHeader = (lines: readonly string[]) =>
{
	const _header: string[] = []

	for (const line of lines)
	{
		if (!line.startsWith('#'))
		{
			break
		}

		_header.push(line)
	}

	return { header: _header, lines: lines.slice(_header.length) }
}

/**
 * 虛擬路徑：內容斷言一律以 stringify() 的回傳值比對，
 * 不建立、不寫入任何檔案，也就沒有清理臨時檔案的必要
 */
const __VIRTUAL_GITIGNORE = path.join(__TEST_TEMP, 'virtual/.gitignore')

/**
 * 與 fixture 內容同步的期望值，作為內容斷言的基準
 *
 * 建構子會移除首尾空行（結尾換行記入 options.endCount），
 * 因此行模型不含結尾的空字串，fixture 的 `!keep.log\n` 也算一行結尾換行。
 */
const FIXTURE_LINES = [
	'# ignore misc',
	'*.log',
	'',
	'# exception rules',
	'!keep.log',
]

const countType = (lines: readonly string[], type: EnumLineType) =>
	lines.filter(v => lineType(v) === type).length

test(`IgnoreFile.from 讀取後保留註解與空行`, (t: TestContext) =>
{
	const file = IgnoreFile.from(__FIXTURE_GITIGNORE)

	t.assert.strictEqual(file.path, __FIXTURE_GITIGNORE)

	/**
	 * 以快照記錄實際的行模型、規則與輸出內容（不優化時原樣還原含結尾換行），
	 * 並對這三個 getter 欄位做部分比對；
	 * `options` 是自有屬性（非 getter），走「直接比對實例」的另一半，
	 * 用來驗證結尾換行被記入 endCount
	 */
	snapshotIgnoreFile(t, file, {
		lines: FIXTURE_LINES,
		patterns: ['*.log', '!keep.log'],
		content: [
			...FIXTURE_LINES,
			'',
		].join('\n'),
		options: { startCount: 0, endCount: 1 },
	})
})

test(`add/remove 編輯後註解與空行仍在`, (t: TestContext) =>
{
	const file = IgnoreFile.from(__FIXTURE_GITIGNORE)

	file.add('*.tmp', '*.tmp', '*.css')
	file.remove('*.log', '*.css')

	t.assert.strictEqual(file.has('*.tmp'), true)
	t.assert.strictEqual(file.has('*.css'), false, `同批內新增後又移除`)
	t.assert.strictEqual(file.has('*.log'), false)

	/**
	 * 整批只重建一次行陣列，結果與逐條處理一致
	 */
	t.assert.strictEqual(countType(file.lines, EnumLineType.Comment), countType(FIXTURE_LINES, EnumLineType.Comment))
	t.assert.strictEqual(countType(file.lines, EnumLineType.Blank), countType(FIXTURE_LINES, EnumLineType.Blank))

	/**
	 * 快照記錄編輯後的實際行模型，只對規則欄位做部分比對
	 */
	snapshotIgnoreFile(t, file, {
		patterns: ['!keep.log', '*.tmp'],
	})
})

test(`addList 批次新增規則，force 可跳過前方規則比對`, (t: TestContext) =>
{
	const file = IgnoreFile.from(__FIXTURE_GITIGNORE)

	/**
	 * 回傳 `this` 可繼續串接；同批次的重複項先收斂成一條，
	 * 再逐條與「插入位置前方最近的規則」比對，註解與空行維持原位不動
	 */
	t.assert.strictEqual(file.addList(['*.tmp', '*.tmp', 'lib/**/*.ts']), file)

	t.assert.deepStrictEqual([...file.lines], [
		'# ignore misc',
		'*.log',
		'',
		'# exception rules',
		'!keep.log',
		'*.tmp',
		'lib/**/*.ts',
	])

	/**
	 * 不帶 `force`：前方（最後一列）已是同一條規則，重複項被略過，
	 * 行陣列不變、仍是同一列
	 */
	file.addList(['lib/**/*.ts'])

	t.assert.strictEqual([...file.lines].filter(v => v === 'lib/**/*.ts').length, 1)

	/**
	 * `force: true`：跳過前方規則比對直接插入，因此出現重複列
	 */
	file.addList(['lib/**/*.ts'], true)

	t.assert.strictEqual([...file.lines].filter(v => v === 'lib/**/*.ts').length, 2)

	/**
	 * 快照記錄編輯後的實際行模型、規則與內容：
	 * 規則列照實記錄（含重複插入的那一列），內容為未優化的原樣輸出
	 */
	snapshotIgnoreFile(t, file, {
		lines: [
			'# ignore misc',
			'*.log',
			'',
			'# exception rules',
			'!keep.log',
			'*.tmp',
			'lib/**/*.ts',
			'lib/**/*.ts',
		],
		patterns: [
			'*.log',
			'!keep.log',
			'*.tmp',
			'lib/**/*.ts',
			'lib/**/*.ts',
		],
		content: [
			'# ignore misc',
			'*.log',
			'',
			'# exception rules',
			'!keep.log',
			'*.tmp',
			'lib/**/*.ts',
			'lib/**/*.ts',
			'',
		].join('\n'),
	})
})

test(`stringify 輸出後重新載入，內容一致`, (t: TestContext) =>
{
	const file = IgnoreFile.from(__FIXTURE_GITIGNORE)

	file.add('*.tmp')
	file.remove('!keep.log')

	/**
	 * stringify() 預設先優化再輸出；以虛擬路徑重新載入同一份輸出，不寫入磁碟
	 */
	const saved = file.stringify()
	const reloaded = new IgnoreFile(__VIRTUAL_GITIGNORE, saved)

	t.assert.strictEqual(reloaded.stringify({ disableOptimize: false }), saved, `輸出與重新載入一致`)
	t.assert.strictEqual(countType(reloaded.lines, EnumLineType.Comment), countType(FIXTURE_LINES, EnumLineType.Comment), `輸出後仍有註解`)
	t.assert.strictEqual(countType(reloaded.lines, EnumLineType.Blank), countType(FIXTURE_LINES, EnumLineType.Blank), `輸出後仍有空行`)

	/**
	 * 快照記錄重新載入後的實際狀態：行模型與原實例一致，內容即當初的輸出
	 */
	snapshotIgnoreFile(t, reloaded, {
		lines: [...file.lines],
		patterns: ['*.log', '*.tmp'],
		content: saved,
	})
})

test(`find 必須指定檔名，回傳對應的 ignore 檔案`, (t: TestContext) =>
{
	const docker = IgnoreFile.find('.dockerignore', __NESTED_DIR)
	const gitignore = IgnoreFile.find('.gitignore', __NESTED_DIR)

	t.assert.ok(docker instanceof IgnoreFile)
	t.assert.strictEqual(docker?.path, path.join(__NESTED_DIR, '.dockerignore'), `最近的 .dockerignore`)
	t.assert.strictEqual(gitignore?.path, path.join(__FIXTURE_DIR, '.gitignore'), `最近的 .gitignore`)
	t.assert.notStrictEqual(docker?.path, gitignore?.path, `指定不同檔名應回傳不同檔案`)

	const missing = IgnoreFile.find('.not-exist-ignore-file', __NESTED_DIR)

	t.assert.strictEqual(missing, undefined, `範圍內沒有該檔案時回傳 undefined`)
})

test(`stringify 可選擇是否在輸出前執行優化`, (t: TestContext) =>
{
	const raw = [
		'# note',
		'*.log',
		'*.log',
		'',
		'',
		'',
		'',
	]

	const optimized = new IgnoreFile(__VIRTUAL_GITIGNORE, raw.join('\n'))

	/**
	 * 預設輸出前執行優化：重複規則只留最後一筆，
	 * 建構時記錄的 endCount 只負責還原結尾換行，仍會收合成上限
	 */
	t.assert.strictEqual(optimized.stringify(), [
		'# note',
		'*.log',
		'',
		'',
		'',
	].join('\n'))

	/**
	 * 快照記錄優化後的實際行模型與內容
	 */
	snapshotIgnoreFile(t, optimized, {
		lines: [
			'# note',
			'*.log',
		],
		content: [
			'# note',
			'*.log',
			'',
			'',
			'',
		].join('\n'),
	})

	const kept = new IgnoreFile(__VIRTUAL_GITIGNORE, raw)
	const keptContent = kept.stringify({ disableOptimize: false })

	t.assert.strictEqual(keptContent, [
		'# note',
		'*.log',
		'*.log',
		'',
		'',
		'',
	].join('\n'), `disableOptimize:false 跳過優化，重複規則原樣保留`)

	/**
	 * 快照記錄未優化的實際行模型：重複規則仍在；
	 * 一併驗證非 getter 欄位 options：跳過優化不影響建構時記錄的結尾換行數
	 */
	snapshotIgnoreFile(t, kept, {
		lines: [
			'# note',
			'*.log',
			'*.log',
		],
		options: { startCount: 0, endCount: 4 },
	})

	/**
	 * stringify() 的 optimizations 覆寫實例設定：本次收合空行、但不影響實例上的預設值
	 */
	const overridden = new IgnoreFile(__VIRTUAL_GITIGNORE, raw.join('\n'), {
		optimizations: {
			disableCollapseBlankLines: true,
		},
	})

	t.assert.strictEqual(overridden.stringify({ optimizations: { disableCollapseBlankLines: false } }), [
		'# note',
		'*.log',
		'',
		'',
		'',
	].join('\n'))

	t.assert.deepStrictEqual(overridden.options.optimizations, { disableCollapseBlankLines: true }, `實例設定不被 stringify() 改動`)

	/**
	 * 快照記錄覆寫選項後的實際結果：本次照常收合，行陣列已被 finalize() 更新
	 */
	snapshotIgnoreFile(t, overridden, {
		lines: [
			'# note',
			'*.log',
		],
		content: [
			'# note',
			'*.log',
			'',
			'',
			'',
		].join('\n'),
	})
})

test(`options.optimizations 是 stringify() / finalize() 的預設設定`, (t: TestContext) =>
{
	const raw = [
		'*.log',
		'*.log',
		'',
		'',
		'',
		'',
	]

	/**
	 * 以實例設定停用空行收合，stringify() 不帶參數時應沿用它
	 */
	const file = new IgnoreFile(__VIRTUAL_GITIGNORE, raw.join('\n'), {
		optimizations: {
			disableCollapseBlankLines: true,
		},
	})

	t.assert.strictEqual(file.stringify(), '*.log\n\n\n')

	/**
	 * 快照記錄實際的行模型與內容：去重已執行、收合依實例設定停用；
	 * 非 getter 欄位 options 一併驗證——實例設定維持 disableCollapseBlankLines:true，
	 * 建構時記錄的結尾換行數也不會被 stringify() 改寫
	 */
	snapshotIgnoreFile(t, file, {
		lines: ['*.log'],
		content: '*.log\n\n\n',
		options: {
			optimizations: { disableCollapseBlankLines: true },
			startCount: 0,
			endCount: 4,
		},
	})

	/**
	 * 傳入的選項優先於實例設定
	 */
	file.finalize({ disableCollapseBlankLines: false })

	t.assert.deepStrictEqual([...file.lines], ['*.log'])
})

test(`optimizations.disableDedupePatternsComment 保留重複的註解`, (t: TestContext) =>
{
	const raw = [
		'# note',
		'*.log',
		'*.log',
		'# note',
		'',
	]

	/**
	 * 以實例設定停用「對註解也去重」：stringify() 優化後，
	 * 重複的 `# note` 兩列都在，重複的 `*.log` 仍只留最後一筆
	 */
	const commented = new IgnoreFile(__VIRTUAL_GITIGNORE, raw.join('\n'), {
		optimizations: {
			disableDedupePatternsComment: true,
		},
	})

	t.assert.strictEqual(commented.stringify(), [
		'# note',
		'*.log',
		'# note',
		'',
	].join('\n'))

	/**
	 * 快照記錄選項生效後的實際行模型與內容：
	 * 規則行照常去重，註解則保留兩列
	 */
	snapshotIgnoreFile(t, commented, {
		lines: [
			'# note',
			'*.log',
			'# note',
		],
		patterns: ['*.log'],
		content: [
			'# note',
			'*.log',
			'# note',
			'',
		].join('\n'),
	})

	/**
	 * 對照：未指定該選項時，預設連同重複註解一起去重，
	 * 先出現的 `# note` 被移除，只留下最後一筆
	 */
	const optimized = new IgnoreFile(__VIRTUAL_GITIGNORE, raw.join('\n'))

	t.assert.strictEqual(optimized.stringify(), [
		'*.log',
		'# note',
		'',
	].join('\n'))

	/**
	 * 快照記錄預設行為的實際行模型與內容，與上一份對照
	 */
	snapshotIgnoreFile(t, optimized, {
		lines: [
			'*.log',
			'# note',
		],
		patterns: ['*.log'],
		content: [
			'*.log',
			'# note',
			'',
		].join('\n'),
	})
})

test(`isIgnored / filter 依規則比對路徑`, (t: TestContext) =>
{
	const file = new IgnoreFile(__VIRTUAL_GITIGNORE, [
		'*.log',
		'',
		'# 只保留 keep.log / keep keep.log only',
		'!keep.log',
		'',
	].join('\n'))

	t.assert.strictEqual(file.isIgnored('a.log'), true)
	t.assert.strictEqual(file.isIgnored('keep.log'), false)
	t.assert.strictEqual(file.isIgnored('a.js'), false)
	t.assert.strictEqual(file.ignores('a.log'), true, `ignores 為 isIgnored 的別名`)
	t.assert.deepStrictEqual(file.filter(['a.log', 'keep.log', 'a.js']), ['keep.log', 'a.js'])
})

test(`createFilter 產生可用於 array.filter() 的函式`, (t: TestContext) =>
{
	const file = new IgnoreFile(__VIRTUAL_GITIGNORE, [
		'*.log',
		'',
		'# 只保留 keep.log / keep keep.log only',
		'!keep.log',
		'',
	].join('\n'))

	const filter = file.createFilter()

	const paths = ['a.log', 'keep.log', 'a.js', 'docs/readme.md']

	/**
	 * 回傳的函式直接交給 Array.filter：
	 * 被忽略的路徑（`a.log`）被濾掉，其餘原樣保留，結果同 `file.filter()`
	 */
	t.assert.deepStrictEqual(paths.filter(filter), ['keep.log', 'a.js', 'docs/readme.md'])
	t.assert.deepStrictEqual(paths.filter(filter), file.filter(paths))

	/**
	 * 快照保存逐筆判斷（`true` 保留、`false` 被忽略），
	 * 藉此看出 `!keep.log` 讓 `keep.log` 得以保留
	 */
	t.assert.snapshot(paths.map(pathname => ({
		pathname,
		keep: filter(pathname),
	})))
})

test(`checkIgnore 回傳比對命中的規則`, (t: TestContext) =>
{
	const file = new IgnoreFile(__VIRTUAL_GITIGNORE, [
		'*.log',
		'',
		'# 只保留 keep.log / keep keep.log only',
		'!keep.log',
		'',
	].join('\n'))

	const ignored = file.checkIgnore('a.log')
	const kept = file.checkIgnore('keep.log')

	/**
	 * 被忽略的路徑回傳命中的規則（`rule.pattern` 即命中的模式）；
	 * 被負規則救回的路徑只回傳判斷結果、沒有 `rule`
	 */
	t.assert.strictEqual(ignored.ignored, true)
	t.assert.strictEqual(ignored.rule?.pattern, '*.log')
	t.assert.strictEqual(ignored.rule?.negative, false)
	t.assert.strictEqual(kept.ignored, false)
	t.assert.strictEqual(kept.unignored, true)
	t.assert.strictEqual('rule' in kept, false)

	/**
	 * 快照保存三種路徑的實際回傳結構，供事後對照 `ignore` 套件的回傳格式
	 */
	t.assert.snapshot({
		'a.log': ignored,
		'keep.log': kept,
		'a.js': file.checkIgnore('a.js'),
	})
})

test(`檔案不存在時視為空白檔案`, (t: TestContext) =>
{
	const missing = path.join(__FIXTURE_DIR, '.not-exist-ignore-file')
	const file = IgnoreFile.from(missing)

	/**
	 * 三個 getter 欄位皆為空；非 getter 欄位 options 驗證空白檔案的 startCount / endCount 為 0
	 */
	snapshotIgnoreFile(t, file, {
		lines: [],
		patterns: [],
		content: '',
		options: { startCount: 0, endCount: 0 },
	})
})

test(`content 的 startCount 超出範圍時收斂`, (t: TestContext) =>
{
	const file = new IgnoreFile(__VIRTUAL_GITIGNORE, '\n\n*.log')

	const __constructed = { options: { ...file.options }, content: file.content }

	file.options.startCount = -1

	const __negative = { options: { ...file.options }, content: file.content }

	file.options.startCount = EnumConst.MAX_BLANK_LINES + 1

	const __aboveBound = { options: { ...file.options }, content: file.content }

	/**
	 * 快照保存三個階段的 `options` 與實際輸出：建構後原樣還原、
	 * 以及 `startCount` 被改成 `-1` 與上限 + 1 時輸出如何收斂；
	 * `options` 保留原值（收斂只發生在輸出階段）
	 */
	t.assert.snapshot([
		{ label: '建構後原樣還原', ...__constructed },
		{ label: 'startCount = -1 → 收斂到 0', ...__negative },
		{ label: 'startCount = 上限 + 1 → 收斂到上限', ...__aboveBound },
	])

	/**
	 * 建構時剝除的 2 個前導空行記入 startCount 並原樣還原，
	 * 結尾沒有換行因此 endCount 為 0
	 */
	t.assert.deepStrictEqual(__constructed.options, { startCount: 2, endCount: 0 })
	t.assert.strictEqual(__constructed.content, LF.repeat(2) + '*.log')

	/**
	 * 事後被改寫成範圍外的 startCount 在輸出時收斂：
	 * `-1` → 0 行（沒有前導換行）、上限 + 1 → 上限，
	 * 而不是回歸預設上限（兩者皆 3 行）；endCount 維持回歸預設值的規則
	 */
	t.assert.strictEqual(__negative.content, '*.log')
	t.assert.strictEqual(__aboveBound.content, LF.repeat(EnumConst.MAX_BLANK_LINES) + '*.log')
})

test(`建構時以 IgnoreFile 作為輸入，取其行陣列`, (t: TestContext) =>
{
	const source = IgnoreFile.from(__FIXTURE_GITIGNORE)
	const file = new IgnoreFile(__VIRTUAL_GITIGNORE, source)

	/**
	 * 取來源的行陣列作為內容：註解與空行原樣保留，不是只取規則清單；
	 * 結尾換行屬來源實例的 options，不隨行陣列帶入，新實例自行記錄為 0
	 */
	snapshotIgnoreFile(t, file, {
		lines: FIXTURE_LINES,
		patterns: ['*.log', '!keep.log'],
		content: FIXTURE_LINES.join('\n'),
		options: { startCount: 0, endCount: 0 },
	})
})

test(`建構子的陣列輸入可混入 IgnoreFile，就地展開為行陣列`, (t: TestContext) =>
{
	const source = IgnoreFile.from(__FIXTURE_GITIGNORE)
	const file = new IgnoreFile(__VIRTUAL_GITIGNORE, [source, '*.tmp'])

	/**
	 * IgnoreFile 項目在陣列中原地展開為其行陣列，其餘字串項目維持相對位置
	 */
	t.assert.deepStrictEqual([...file.lines], [...FIXTURE_LINES, '*.tmp'])
})

test(`addList 以 IgnoreFile 作為輸入，預設保留其註解與空行`, (t: TestContext) =>
{
	const file = new IgnoreFile(__VIRTUAL_GITIGNORE, '*.tmp')

	/**
	 * 先建立比對快取，用來驗證 addList 之後快取有同步併入新規則
	 */
	t.assert.strictEqual(file.isIgnored('a.log'), false, `加入前不被忽略`)

	const source = IgnoreFile.from(__FIXTURE_GITIGNORE)

	t.assert.strictEqual(file.addList(source), file, `回傳 this 可繼續串接`)

	/**
	 * 預設展開為行陣列：來源的註解與空行一併帶入，接在最後
	 */
	t.assert.deepStrictEqual([...file.lines], ['*.tmp', ...FIXTURE_LINES])

	/**
	 * 先前建立的比對快取已併入新規則，比對結果與行陣列一致
	 */
	t.assert.strictEqual(file.isIgnored('a.log'), true, `快取已併入新規則`)
})

test(`addList 傳 patternsOnly: true 時只加入 IgnoreFile 的規則清單`, (t: TestContext) =>
{
	const file = new IgnoreFile(__VIRTUAL_GITIGNORE, '*.tmp')
	const source = IgnoreFile.from(__FIXTURE_GITIGNORE)

	/**
	 * 傳 `patternsOnly: true` 後展開的是規則清單：來源的註解與空行不被帶入
	 */
	file.addList(source, { patternsOnly: true })

	t.assert.deepStrictEqual([...file.lines], ['*.tmp', '*.log', '!keep.log'])
})

test(`addList 字串批次的空行不隨 patternsOnly 改變`, (t: TestContext) =>
{
	/**
	 * 主動加入的空字串一律產生空行；
	 * `patternsOnly` 只決定 IgnoreFile 輸入的展開，字串批次三種傳法結果一致
	 */
	const fileOmitted = new IgnoreFile(__VIRTUAL_GITIGNORE, '*.tmp')
	fileOmitted.addList(['', '*.log'])

	const fileFalse = new IgnoreFile(__VIRTUAL_GITIGNORE, '*.tmp')
	fileFalse.addList(['', '*.log'], { patternsOnly: false })

	const fileTrue = new IgnoreFile(__VIRTUAL_GITIGNORE, '*.tmp')
	fileTrue.addList(['', '*.log'], { patternsOnly: true })

	t.assert.deepStrictEqual([...fileOmitted.lines], ['*.tmp', '', '*.log'])
	t.assert.deepStrictEqual([...fileFalse.lines], ['*.tmp', '', '*.log'])
	t.assert.deepStrictEqual([...fileTrue.lines], ['*.tmp', '', '*.log'])
})

test(`addList 混合 string 與 IgnoreFile 輸入`, (t: TestContext) =>
{
	const source = IgnoreFile.from(__FIXTURE_GITIGNORE)

	/**
	 * 省略選項時 IgnoreFile 展開為行陣列（保留註解與空行），
	 * 字串項目維持相對位置、夾在展開內容的前後
	 */
	const fileOmitted = new IgnoreFile(__VIRTUAL_GITIGNORE, '*.tmp')
	fileOmitted.addList(['*.css', source, '*.png'])

	t.assert.deepStrictEqual([...fileOmitted.lines], ['*.tmp', '*.css', ...FIXTURE_LINES, '*.png'])

	/**
	 * 傳 `patternsOnly: true` 時 IgnoreFile 只展開規則清單，
	 * 字串項目不受影響、仍維持相對位置
	 */
	const fileTrue = new IgnoreFile(__VIRTUAL_GITIGNORE, '*.tmp')
	fileTrue.addList(['*.css', source, '*.png'], { patternsOnly: true })

	t.assert.deepStrictEqual([...fileTrue.lines], ['*.tmp', '*.css', '*.log', '!keep.log', '*.png'])
})

test(`add 的變數參數可混入 IgnoreFile`, (t: TestContext) =>
{
	const source = IgnoreFile.from(__FIXTURE_GITIGNORE)
	const file = new IgnoreFile(__VIRTUAL_GITIGNORE, '*.tmp')

	/**
	 * 變數參數中的 IgnoreFile 展開為其行陣列（預設保留註解與空行），
	 * 字串項目維持相對位置
	 */
	file.add('*.css', source)

	t.assert.deepStrictEqual([...file.lines], ['*.tmp', '*.css', ...FIXTURE_LINES])
})

test(`建構時以 detectHeader 偵測檔案抬頭`, (t: TestContext) =>
{
	const file = IgnoreFile.from(__FIXTURE_HEADER_GITIGNORE, {
		detectHeader,
	})

	/**
	 * 頂端連續命中的兩行註解抽出為抬頭
	 */
	t.assert.deepStrictEqual([...file.header], [
		'# file header · git only',
		'# See https://help.github.com/articles/ignoring-files/ for more about ignoring files.',
	])

	/**
	 * 抬頭不再列進行陣列；其後的空行記入 startCount，由輸出還原
	 */
	t.assert.strictEqual(file.lines[0], '# project files · git only')
	t.assert.strictEqual(file.options.startCount, 1)

	/**
	 * 未提供偵測時不抽出：頂端註解留在行陣列內，抬頭為空
	 */
	const plain = IgnoreFile.from(__FIXTURE_HEADER_GITIGNORE)

	t.assert.deepStrictEqual([...plain.header], [])
	t.assert.strictEqual(plain.lines[0], '# file header · git only')
})

test(`detectHeader 的回傳值即為檔案抬頭與修剪後的 lines`, (t: TestContext) =>
{
	/**
	 * 回傳值原樣套用：`header` 成為抬頭、`lines` 取代行陣列——
	 * 不做逐行過濾，首行規則一樣可被回傳為抬頭
	 */
	const file = new IgnoreFile(__VIRTUAL_GITIGNORE, ['*.log', '# not header'], {
		detectHeader: lines => ({ header: lines.slice(0, 1), lines: lines.slice(1) }),
	})

	t.assert.deepStrictEqual([...file.header], ['*.log'])
	t.assert.deepStrictEqual([...file.lines], ['# not header'])

	/**
	 * 不回傳時視為未偵測：行陣列維持原樣、無抬頭
	 */
	const untouched = new IgnoreFile(__VIRTUAL_GITIGNORE, ['*.log', '!keep.log'], {
		detectHeader: () => undefined,
	})

	t.assert.deepStrictEqual([...untouched.header], [])
	t.assert.deepStrictEqual([...untouched.lines], ['*.log', '!keep.log'])

	/**
	 * `header` 省略時無抬頭，回傳的 `lines` 照常套用
	 */
	const linesOnly = new IgnoreFile(__VIRTUAL_GITIGNORE, ['*.log', '!keep.log'], {
		detectHeader: lines => ({ lines: [...lines].reverse() }),
	})

	t.assert.deepStrictEqual([...linesOnly.header], [])
	t.assert.deepStrictEqual([...linesOnly.lines], ['!keep.log', '*.log'])
})

test(`detectHeader 的第二參數為目前建立中的實例`, (t: TestContext) =>
{
	let _self: IgnoreFile | undefined

	new IgnoreFile(__VIRTUAL_GITIGNORE, ['# file header', '*.log'], {
		detectHeader: (lines, self) =>
		{
			_self = self

			return { header: lines.slice(0, 1), lines: lines.slice(1) }
		},
	})

	t.assert.strictEqual(_self?.path, __VIRTUAL_GITIGNORE)
	t.assert.ok(_self instanceof IgnoreFile)
})

test(`detectHeader 回傳的 lines 與 header 必須是字串陣列`, (t: TestContext) =>
{
	/**
	 * `lines` 內含非字串即中斷建立
	 */
	t.assert.throws(() => new IgnoreFile(__VIRTUAL_GITIGNORE, ['*.log'], {
		detectHeader: () => ({ lines: [1] as any }),
	}), TypeError)

	/**
	 * `lines` 缺失（非陣列）同樣不合法
	 */
	t.assert.throws(() => new IgnoreFile(__VIRTUAL_GITIGNORE, ['*.log'], {
		detectHeader: () => ({ lines: '*.log' as any }),
	}), TypeError)

	/**
	 * 有提供 `header` 時也檢查：非字串陣列即中斷建立
	 */
	t.assert.throws(() => new IgnoreFile(__VIRTUAL_GITIGNORE, ['*.log'], {
		detectHeader: () => ({ header: '# file header' as any, lines: [] }),
	}), TypeError)
})

test(`輸出保留檔案抬頭的位置與內容`, (t: TestContext) =>
{
	const raw = readFileSync(__FIXTURE_HEADER_GITIGNORE).toString()

	const file = IgnoreFile.from(__FIXTURE_HEADER_GITIGNORE, {
		detectHeader,
	})

	/**
	 * 抬頭置頂、抬頭與內文之間的空行由 startCount 還原，
	 * 輸出與原始內容逐字一致
	 */
	t.assert.strictEqual(file.stringify({ disableOptimize: false }), raw)
})

test(`設定檔案抬頭後固定輸出於頂端，不受行陣列操作影響`, (t: TestContext) =>
{
	const file = new IgnoreFile(__VIRTUAL_GITIGNORE, ['*.log', '!keep.log'])

	file.header = '# file header · git only\n# See https://help.github.com/articles/ignoring-files/'

	t.assert.deepStrictEqual([...file.header], [
		'# file header · git only',
		'# See https://help.github.com/articles/ignoring-files/',
	])

	/**
	 * 抬頭獨立於行陣列：新增與整理只作用於規則行
	 */
	t.assert.deepStrictEqual([...file.lines], ['*.log', '!keep.log'])

	file.add('*.tmp')
	file.finalize()

	t.assert.strictEqual(file.stringify({ disableOptimize: false }),
		'# file header · git only\n# See https://help.github.com/articles/ignoring-files/\n*.log\n!keep.log\n*.tmp')
})

test(`clone 與 cloneIgnoreFile 保留檔案抬頭`, (t: TestContext) =>
{
	const file = new IgnoreFile(__VIRTUAL_GITIGNORE, '# file header\n*.log', {
		detectHeader,
	})

	t.assert.deepStrictEqual([...file.header], ['# file header'])
	t.assert.deepStrictEqual([...file.lines], ['*.log'])

	t.assert.deepStrictEqual([...file.clone().header], ['# file header'])
	t.assert.deepStrictEqual([...IgnoreFile.cloneIgnoreFile(file).header], ['# file header'])
})

test(`addList 預設不取用輸入的檔案抬頭`, (t: TestContext) =>
{
	const source = new IgnoreFile(__VIRTUAL_GITIGNORE, '# input header\n*.log', {
		detectHeader,
	})

	/**
	 * base 有抬頭：維持原樣，輸入抬頭不被帶入
	 */
	const base = new IgnoreFile(__VIRTUAL_GITIGNORE, '# base header\n!keep.log', {
		detectHeader,
	})

	base.addList(source)

	t.assert.deepStrictEqual([...base.header], ['# base header'])

	/**
	 * base 無抬頭：也不會自動寫入
	 */
	const bare = new IgnoreFile(__VIRTUAL_GITIGNORE, '!keep.log')

	bare.addList(source)

	t.assert.deepStrictEqual([...bare.header], [])
})

test(`addList headerMode: OVERWRITE 覆蓋 base 抬頭，headerOrder 決定哪個輸入生效`, (t: TestContext) =>
{
	const first = new IgnoreFile(__VIRTUAL_GITIGNORE, '# header one\n*.log', { detectHeader })
	const second = new IgnoreFile(__VIRTUAL_GITIGNORE, '# header two\n*.css', { detectHeader })

	/**
	 * 預設 LAST：最後一個帶抬頭的輸入生效；字串項目不參與選取
	 */
	const last = new IgnoreFile(__VIRTUAL_GITIGNORE, '# base header\n!keep.log', { detectHeader })

	last.addList([first, '*.png', second], {
		headerMode: EnumIgnoreFileAddHeaderMode.OVERWRITE,
	})

	t.assert.deepStrictEqual([...last.header], ['# header two'])

	/**
	 * FIRST：第一個帶抬頭的輸入生效，後續忽略
	 */
	const overridden = new IgnoreFile(__VIRTUAL_GITIGNORE, '# base header\n!keep.log', { detectHeader })

	overridden.addList([first, second], {
		headerMode: EnumIgnoreFileAddHeaderMode.OVERWRITE,
		headerOrder: EnumIgnoreFileAddHeaderOrder.FIRST,
	})

	t.assert.deepStrictEqual([...overridden.header], ['# header one'])
})

test(`addList headerMode: IF_MISSING 只在 base 無抬頭時寫入`, (t: TestContext) =>
{
	const source = new IgnoreFile(__VIRTUAL_GITIGNORE, '# input header\n*.log', { detectHeader })

	/**
	 * base 已有抬頭：不覆蓋
	 */
	const base = new IgnoreFile(__VIRTUAL_GITIGNORE, '# base header\n!keep.log', { detectHeader })

	base.addList(source, { headerMode: EnumIgnoreFileAddHeaderMode.IF_MISSING })

	t.assert.deepStrictEqual([...base.header], ['# base header'])

	/**
	 * base 無抬頭：寫入輸入抬頭；行陣列照常新增，抬頭不混入其中
	 */
	const bare = new IgnoreFile(__VIRTUAL_GITIGNORE, '!keep.log')

	bare.addList(source, { headerMode: EnumIgnoreFileAddHeaderMode.IF_MISSING })

	t.assert.deepStrictEqual([...bare.header], ['# input header'])
	t.assert.deepStrictEqual([...bare.lines], ['!keep.log', '*.log'])
})

test(`addList 取用抬頭與 patternsOnly 無關`, (t: TestContext) =>
{
	const source = new IgnoreFile(__VIRTUAL_GITIGNORE, '# input header\n\n# notes\n*.log', { detectHeader })

	/**
	 * 抬頭獨立於行陣列之外：patternsOnly 只收斂展開的行，不影響抬頭取用
	 */
	const file = new IgnoreFile(__VIRTUAL_GITIGNORE, '!keep.log')

	file.addList(source, {
		headerMode: EnumIgnoreFileAddHeaderMode.OVERWRITE,
		patternsOnly: true,
	})

	t.assert.deepStrictEqual([...file.header], ['# input header'])
	t.assert.deepStrictEqual([...file.lines], ['!keep.log', '*.log'])
})
