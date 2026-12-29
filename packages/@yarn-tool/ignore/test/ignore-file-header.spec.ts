//@noUnusedParameters:false

import { test, type TestContext } from 'node:test'
import path from 'upath2'
import { readFileSync } from 'fs-iconv'
import { IgnoreFile } from '../lib/IgnoreFile'
import { EnumIgnoreFileAddHeaderMode, EnumIgnoreFileAddHeaderOrder } from '../lib/types'
import { __TEST_FIXTURES } from './__root'
import { __VIRTUAL_GITIGNORE } from './lib/test-helper'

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
