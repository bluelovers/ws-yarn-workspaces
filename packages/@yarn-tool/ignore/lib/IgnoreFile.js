"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.IgnoreFile = void 0;
const tslib_1 = require("tslib");
const fs_extra_1 = require("fs-extra");
const fs_iconv_1 = require("fs-iconv");
const ignore_1 = tslib_1.__importDefault(require("ignore"));
const lines_1 = require("./lines");
const filter_1 = require("./filter");
const find_1 = require("./find");
const normalize_1 = require("./normalize");
const options_1 = require("./options");
const types_1 = require("./types");
/**
 * ignore 檔案的寫入編碼
 */
const ENCODING = 'utf8';
/**
 * 將輸入攤平為單一維度的字串清單
 *
 * {@link IgnoreFile} 項目交由 `expand` 決定展開內容（行陣列或規則清單），
 * 字串項目原樣保留，交由呼叫端決定後續處理。
 *
 * @param input - 單一項目或項目陣列
 * @param expand - IgnoreFile 的展開內容
 */
function _flattenIgnoreFileInput(input, expand) {
    /**
     * 字串是單一項目而非項目清單，與單一 IgnoreFile 一樣先收斂成一項，
     * 避免字串被逐字拆成單項
     */
    const _items = typeof input === 'string' || input instanceof IgnoreFile
        ? [input]
        : input;
    const _result = [];
    for (const _item of _items) {
        /**
         * IgnoreFile 依 expand 展開為對應內容，字串項目原樣保留
         */
        _result.push(...(_item instanceof IgnoreFile ? expand(_item) : [_item]));
    }
    return _result;
}
/**
 * 檢查偵測函式的回傳欄位必須是字串陣列
 *
 * 回傳值由外部程式提供，型別在執行期不保證成立——
 * `lines` 與（有提供時的）`header` 非字串陣列即中斷建立
 *
 * @param value - 待檢查的回傳欄位
 * @param key - 欄位名稱，用於錯誤訊息
 * @throws TypeError - value 不是字串陣列
 */
function _assertHeaderDetectorArray(value, key) {
    if (!Array.isArray(value) || value.some(line => typeof line !== 'string')) {
        throw new TypeError(`IIgnoreFileHeaderDetector 回傳的 ${key} 必須是字串陣列`);
    }
}
/**
 * 交由偵測函式取得檔案抬頭 (file header) 與修剪後的內文
 *
 * `detectHeader` 收到整份行陣列與目前實例，回傳的 `header` 即為抬頭、
 * `lines` 取代原行陣列；不回傳時維持原行陣列、無抬頭。
 * 抬頭改由 {@link IgnoreFile.header} 獨立保存，
 * 之後的行陣列操作與輸出整理都不再觸及它。
 *
 * @param lines - 行陣列
 * @param detectHeader - 抬頭偵測，省略時不偵測
 * @param self - 目前建立中的 IgnoreFile 實例
 * @returns 抬頭行與套用後的行陣列
 * @throws TypeError - 有回傳但 `lines` 或（有提供時的）`header` 不是字串陣列
 */
function _detectHeaderLines(lines, detectHeader, self) {
    if (!detectHeader) {
        return { header: [], lines };
    }
    const _result = detectHeader(lines, self);
    if (_result == null) {
        return { header: [], lines };
    }
    _assertHeaderDetectorArray(_result.lines, 'lines');
    if (_result.header === undefined) {
        return { header: [], lines: [..._result.lines] };
    }
    _assertHeaderDetectorArray(_result.header, 'header');
    return { header: [..._result.header], lines: [..._result.lines] };
}
/**
 * 依選項取用輸入 IgnoreFile 的檔案抬頭 (file header)
 *
 * `headerMode` 決定寫入時機：`OVERWRITE` 直接覆蓋 base 的抬頭、
 * `IF_MISSING` 只在 base 無抬頭時寫入；`headerOrder` 決定多個輸入同時帶抬頭時
 * 哪個生效（`FIRST` 第一個、`LAST` 最後一個，均只取「有抬頭的輸入」）。
 * 選不到抬頭或 mode 省略時不動 base。
 *
 * @param self - 接收抬頭的實例
 * @param options - 新增選項，讀 `headerMode` / `headerOrder`
 * @param inputHeaders - 各輸入 IgnoreFile 的抬頭，依輸入順序
 */
function _applyInputHeader(self, options, inputHeaders) {
    var _b;
    const _mode = options.headerMode;
    if (_mode == null || _mode === types_1.EnumIgnoreFileAddHeaderMode.NONE) {
        return;
    }
    const _order = (_b = options.headerOrder) !== null && _b !== void 0 ? _b : types_1.EnumIgnoreFileAddHeaderOrder.LAST;
    let _header;
    for (const _input of inputHeaders) {
        if (!_input.length) {
            continue;
        }
        _header = _input;
        if (_order === types_1.EnumIgnoreFileAddHeaderOrder.FIRST) {
            break;
        }
    }
    if (!_header) {
        return;
    }
    if (_mode === types_1.EnumIgnoreFileAddHeaderMode.OVERWRITE || !self.header.length) {
        self.header = _header;
    }
}
/**
 * 單一 ignore 檔案的封裝類別
 *
 * 組合「搜尋 / 讀取 / 編輯 / 保存 / 比對」各項邏輯，但只負責一個檔案。
 */
class IgnoreFile {
    /**
     * 從目前目錄向上搜尋指定的 ignore 檔案並建立實例
     *
     * 必須明確指定檔名：ignore 檔案有多種（`.gitignore`、`.npmignore`…），
     * 若只取搜尋結果的第一筆，會無法確定開的是 git 還是 npm 的 ignore 檔案。
     *
     * 找不到時回傳 `undefined`。
     *
     * @param fileName - 要搜尋的 ignore 檔名
     * @param cwd - 目前工作目錄或搜尋選項
     * @param opts - 搜尋選項與實例設定，見 {@link IFindIgnoreFileOptions}
     *
     * @example
     * const file = IgnoreFile.find('.gitignore', '/path/to/dir')
     * file?.path // 由近至遠找到的第一個 .gitignore 路徑
     * IgnoreFile.find('.no-such-ignore', '/path/to/dir') // undefined —— 範圍內沒有該檔案
     */
    static find(fileName, cwd, opts) {
        var _b;
        /**
         * `optimizations` 屬於實例設定而非搜尋選項，先取出，避免混進搜尋選項
         */
        const { optimizations, ...findOpts } = opts !== null && opts !== void 0 ? opts : {};
        /**
         * 逐層產生，找到第一個符合的目錄即可中斷，不必展開全部父層
         */
        for (const { list } of (0, find_1.findIgnoreFilesGenerator)(cwd, {
            ...findOpts,
            fileNames: fileName,
        })) {
            const path = (_b = list[0]) === null || _b === void 0 ? void 0 : _b.path;
            if (path) {
                return _a.from(path, { optimizations });
            }
        }
        return undefined;
    }
    /**
     * 以內容與路徑建立實例
     *
     * 建構時會先剝除首尾的空行，
     * 並把剝除數量記錄到 {@link options} 的 `startCount` / `endCount`，
     * 之後由 {@link content} / {@link stringify} 依數量還原結尾換行；
     * 傳入 `false` 的一項表示該側不自動記錄。
     *
     * 傳入 {@link IgnoreFile} 時取其行陣列（含註解與空行）作為內容，
     * 並原樣承接其檔案抬頭 (file header) 狀態、不重跑偵測。
     *
     * 其他輸入在 `options.detectHeader` 提供時交其偵測（見 {@link header}）：
     * 回傳的 `header` 抽出為抬頭、`lines` 取代行陣列，
     * 再剝除首尾空行——抬頭與內文之間的空行因此記入 `startCount`，輸出時原樣還原。
     *
     * @param path - ignore 檔案路徑
     * @param content - 檔案內容、行陣列或另一個 {@link IgnoreFile}，省略時視為空白檔案
     * @param options - 實例設定，控管 {@link finalize} 與抬頭偵測
     *
     * @example
     * const file = new IgnoreFile('/path/to/.gitignore', '# notes\n*.log\n\n!keep.log\n')
     * file.lines // ['# notes', '*.log', '', '!keep.log'] —— 註解與空行原樣保留
     * file.patterns // ['*.log', '!keep.log'] —— 只有規則行
     * file.content // '# notes\n*.log\n\n!keep.log\n' —— 結尾換行由 endCount 還原
     * new IgnoreFile('/path/to/.gitignore', IgnoreFile.from('/path/to/.npmignore')).lines
     * // 取另一個 IgnoreFile 的行陣列作為內容
     */
    constructor(path, content, options) {
        this.path = path;
        this.options = options !== null && options !== void 0 ? options : {};
        /**
         * 單一 IgnoreFile 輸入原樣承接其抬頭狀態（含無抬頭）、不重跑偵測——
         * 抬頭已在來源實例處理過，重跑會重複轉換；
         * 陣列中的 IgnoreFile 則隨其位置連同抬頭一起展開
         */
        const _sourceHeader = content instanceof _a ? content.header : null;
        /**
         * 字串維持原樣交由 processToLines 切分；IgnoreFile 與陣列輸入先展開為行陣列，
         * 兩種輸入語意不同，不能一律先攤平
         */
        let _content;
        if (content == null || typeof content === 'string') {
            _content = content !== null && content !== void 0 ? content : '';
        }
        else if (content instanceof _a) {
            _content = content.lines;
        }
        else {
            _content = _flattenIgnoreFileInput(content, file => [...file.header, ...file.lines]);
        }
        this._lines = (0, lines_1.processToLines)(_content);
        /**
         * 抬頭須在首尾空行剝除前抽出：抬頭與內文之間的空行
         * 才會記入 startCount、於輸出時原樣還原
         */
        if (_sourceHeader) {
            if (_sourceHeader.length) {
                this._header = [..._sourceHeader];
            }
        }
        else {
            const _detected = _detectHeaderLines(this._lines, this.options.detectHeader, this);
            this._lines = _detected.lines;
            if (_detected.header.length) {
                this._header = _detected.header;
            }
        }
        const { lines, startCount, endCount } = (0, options_1._handleOptionsEndCount)(this.options, { lines: this._lines });
        this.options.startCount = startCount;
        this.options.endCount = endCount;
        this._lines = lines;
    }
    /**
     * 以目前內容與路徑複製一份實例（含檔案抬頭）
     *
     * 以自身作為內容輸入：行陣列與抬頭狀態原樣承接，不重跑偵測
     */
    clone() {
        return new _a(this.path, this, this.options);
    }
    /**
     * 目前的行陣列
     *
     * 已抽出的檔案抬頭不在其中（見 {@link header}）
     */
    get lines() {
        return this._lines;
    }
    /**
     * 檔案抬頭 (file header) 的行
     *
     * 由建構時的 {@link IIgnoreFileOptions.detectHeader} 偵測抽出，或以 {@link header} 設定；
     * 獨立於 {@link lines} 之外，輸出時固定置於最上方，
     * 新增、整理等行陣列操作不會搬移或改寫它。
     *
     * 未偵測且未設定時回空陣列。
     *
     * @example
     * const file = new IgnoreFile('/path/to/.gitignore', '# header\n\n*.log\n', {
     * 	detectHeader: lines => lines[0]?.startsWith('#')
     * 		? { header: lines.slice(0, 1), lines: lines.slice(1) }
     * 		: undefined,
     * })
     * file.header // ['# header'] —— 抬頭已抽出
     * file.lines // ['*.log']
     */
    get header() {
        var _b;
        return (_b = this._header) !== null && _b !== void 0 ? _b : [];
    }
    /**
     * 設定檔案抬頭
     *
     * 新抬頭一律輸出於最上方；{@link lines} 不受影響——
     * 既有的抬頭不併入其中，也不會因此從中移除任何行。
     *
     * @param content - 抬頭內容（字串或行陣列）；空字串或空陣列清除抬頭
     */
    set header(content) {
        this._header = (0, lines_1.processToLines)(content);
    }
    /**
     * 目前的內容（LF 行尾），檔案抬頭固定輸出於最上方
     *
     * 兩側刻意不同：`startCount` 收斂（超出範圍的數字夾進範圍），
     * `endCount` 維持回歸預設值（`_normalizeEndCount` 內建的上限）
     */
    get content() {
        return (0, lines_1.serializeHeaderLines)(this.header)
            + (0, normalize_1._stringifyEndOfLine)(this.options.startCount, void 0, true)
            + (0, lines_1.serializeLines)(this._lines)
            + (0, normalize_1._stringifyEndOfLine)(this.options.endCount);
    }
    /**
     * 目前所有規則
     */
    get patterns() {
        return (0, lines_1.listPatternsOnly)(this._lines);
    }
    /**
     * 是否已存在指定規則
     *
     * @param pattern - 規則
     *
     * @example
     * const file = new IgnoreFile('/path/to/.gitignore', '# notes\n*.log\n\n!keep.log\n')
     * file.has('*.log') // true
     * file.has('# notes') // false —— 註解不算規則
     */
    has(pattern) {
        return (0, filter_1.hasPattern)(this._lines, pattern);
    }
    /**
     * 新增規則（保留註解與空行）
     *
     * 只與插入位置前方最近的一條規則比對，相同即略過；
     * 遠處的重複交由 {@link finalize} 在輸出前統一處理。
     *
     * 傳入 {@link IgnoreFile} 時預設連其註解與空行一併新增；
     * 本方法無選項參數，行為等同 {@link addList} 省略第二參數的預設值。
     *
     * @param patterns - 一條或多條規則，項目可為字串或另一個 {@link IgnoreFile}
     *
     * @example
     * const file = new IgnoreFile('/path/to/.gitignore', '# notes\n*.log\n\n!keep.log\n')
     * file.add('*.tmp', '!keep.tmp').lines
     * // ['# notes', '*.log', '', '!keep.log', '*.tmp', '!keep.tmp']
     * // 註解與空行原位不動，新規則接在最後
     */
    add(...patterns) {
        return this.addList(patterns);
    }
    /**
     * 批次新增規則（{@link add} 的底層實作），回傳 `this` 可繼續串接
     *
     * 第二參數為 `force` 簡寫或選項物件：
     * - 未帶 `force`：逐條與「插入位置前方最近的一條規則」比對，
     *   前方已是同一條規則時略過，不產生重複列
     * - `force: true`：跳過該比對直接插入，因此可能出現重複列；
     *   遠處的重複仍交由 {@link finalize} 在輸出前統一處理
     *
     * `patternsOnly` 決定 {@link IgnoreFile} 輸入的展開方式（字串項目不受影響）：
     * 省略時保留輸入的註解與空行，以完整行陣列原樣併入——不做同批次去重，
     * 輸入的區塊結構因此完整留存；傳 `true` 時只取其規則清單，同批次的重複項先收斂成一條。
     *
     * `headerMode` 決定是否取用輸入 {@link IgnoreFile} 的檔案抬頭 (file header)：
     * 省略（`NONE`）不取用、base 抬頭不動；`OVERWRITE` 覆蓋 base 的抬頭；
     * `IF_MISSING` 只在 base 無抬頭時寫入。多個輸入同時帶抬頭時由 `headerOrder`
     * 決定哪個生效（預設 `LAST`）。
     *
     * 註解與空行維持原位不動，新增行一律接在行陣列的最後。
     *
     * @param patterns - 一條或多條規則，項目可為字串或另一個 {@link IgnoreFile}
     * @param forceOrOpts - `force` 簡寫或選項物件，見 {@link IIgnoreFileAddOptions}
     *
     * @example
     * const file = new IgnoreFile('/path/to/.gitignore', '# notes\n*.log\n')
     * file.addList(['*.tmp', '*.tmp']).lines // 重複項略過：['# notes', '*.log', '*.tmp']
     * file.addList(['*.tmp']).lines // 最後一列已是 '*.tmp'，略過 → 維持不變
     * file.addList(['*.tmp'], true).lines // force 直接插入 → ['# notes', '*.log', '*.tmp', '*.tmp']
     * file.addList(IgnoreFile.from('/path/to/.npmignore'), { patternsOnly: true }).lines
     * // 只取另一個 IgnoreFile 的規則清單新增；省略選項時保留其註解與空行
     */
    addList(patterns, forceOrOpts) {
        var _b;
        const _options = (0, options_1._normalizeAddOptions)(forceOrOpts);
        /**
         * IgnoreFile 輸入依 `patternsOnly` 展開為規則清單或行陣列，字串項目原樣保留；
         * `expand` 只會為 IgnoreFile 項目呼叫，故 `_hasIgnoreFile` 即「批次含行陣列來源」，
         * `_inputHeaders` 則依輸入順序留下各 IgnoreFile 的抬頭，供取用抬頭時選取
         */
        let _hasIgnoreFile = false;
        const _inputHeaders = [];
        const _patterns = _flattenIgnoreFileInput(patterns, (file) => {
            _hasIgnoreFile = true;
            _inputHeaders.push(file.header);
            return _options.patternsOnly ? file.patterns : file.lines;
        });
        /**
         * 純字串批次維持規則清單行為（同批次去重），只有真正展開過 IgnoreFile 的批次
         * 才原樣併入其行陣列；選項以展開轉傳而非重建，其餘屬性一併帶給 `addPatterns`、不在此被捨棄
         */
        this._lines = (0, lines_1.addPatterns)(this._lines, _patterns, {
            ..._options,
            patternsOnly: _options.patternsOnly || !_hasIgnoreFile,
        });
        /**
         * 內部快取：新增只會加入規則，而 ignore 實例只能 add、不能刪除，
         * 與快取可直接併入，不必像 remove / finalize 那樣清空重建；
         * 註解與空行不參與比對，只併入規則行
         */
        (_b = this._ignore) === null || _b === void 0 ? void 0 : _b.add((0, lines_1.listPatternsOnly)(_patterns));
        /**
         * 抬頭取用與行陣列新增互不相干：行已併入後，才依選項寫入 base 的抬頭
         */
        _applyInputHeader(this, _options, _inputHeaders);
        return this;
    }
    /**
     * 移除規則（保留註解與空行）
     *
     * @param patterns - 一條或多條規則
     *
     * @example
     * const file = new IgnoreFile('/path/to/.gitignore', '# notes\n*.log\n\n!keep.log\n')
     * file.remove('*.log').lines // ['# notes', '', '!keep.log'] —— 註解與空行保留
     */
    remove(...patterns) {
        this._lines = (0, lines_1.removePatterns)(this._lines, patterns);
        /**
         * 內部快取：ignore 實例只能 add、不能刪除，
         * 清空後由 toIgnore() 依新的行陣列重建，確保比對同步
         */
        this._ignore = void 0;
        return this;
    }
    /**
     * 輸出前優化（就地更新行陣列）
     *
     * 依序執行：移除重複的規則與重複的註解（皆只保留最後一筆）、
     * 收合超過上限的連續空行、移除首尾空行；四項皆可個別關閉。
     *
     * 規則行與註解行預設一起去重，傳 `disableDedupePatternsComment: true`
     * 可只對規則行去重，讓重複的註解原樣保留；空行永遠允許重複。
     * 以 {@link this.options.optimizations} 為預設值，`options` 參數覆寫之。
     *
     * @param options - 優化選項
     *
     * @example
     * const file = new IgnoreFile('/path/to/.gitignore', '# notes\n*.log\n*.log\n\n\n!keep.log\n')
     * file.finalize().lines // ['# notes', '*.log', '', '', '!keep.log']
     * // 重複規則只留最後一筆；2 個連續空行未超過上限，原樣保留
     * file.finalize({ disableCollapseBlankLines: true }) // 傳選項覆寫實例設定
     */
    finalize(options) {
        this._lines = (0, lines_1.finalizeIgnoreLines)(this._lines, {
            ...this.options.optimizations,
            ...options,
        });
        /**
         * 內部快取：整理可能移除規則行（去重、收合、裁掉首尾空行），
         * 而 ignore 實例只能 add、不能刪除，
         * 故清空後由 toIgnore() 依新的行陣列重建
         */
        this._ignore = void 0;
        return this;
    }
    /**
     * 取得目前內容（LF 行尾），預設先執行優化再輸出
     *
     * 優化會就地更新行陣列（同 {@link finalize}）；
     * `disableOptimize: false` 可取得未優化的輸出，
     * `optimizations` 則覆寫實例上的設定（見 {@link IIgnoreFileOptions}）。
     *
     * @param opts - 輸出選項，見 {@link IIgnoreFileOptions}
     *
     * @example
     * const file = new IgnoreFile('/path/to/.gitignore', '# notes\n*.log\n*.log\n\n\n!keep.log\n')
     * file.stringify({ disableOptimize: false }) // 原樣輸出，重複規則保留
     * // '# notes\n*.log\n*.log\n\n\n!keep.log\n'
     * file.stringify() // 預設先優化（就地更新行陣列），重複規則只留最後一筆
     * // '# notes\n*.log\n\n\n!keep.log\n'
     */
    stringify(opts) {
        const { disableOptimize: optimize = true, optimizations } = opts !== null && opts !== void 0 ? opts : {};
        if (optimize) {
            this.finalize(optimizations);
        }
        return this.content;
    }
    /**
     * 保存到檔案
     *
     * 內容來自 {@link stringify}：預設先執行優化再寫入；
     * `disableOptimize: false` 可寫入未優化的內容。
     *
     * @param opts - 保存選項，見 {@link IIgnoreFileOptions}
     *
     * @example
     * const file = IgnoreFile.from('/path/to/.gitignore')
     * file.add('*.tmp')
     * file.save() // 優化後寫回 file.path
     * file.save({ disableOptimize: false }) // 寫入未優化的內容
     * // 改寫到其他路徑見 outputFile()
     */
    save(opts) {
        return this.outputFile(this.path, opts);
    }
    /**
     * 將目前內容寫入指定路徑（內容來自 {@link stringify}）
     *
     * @param path - 要寫入的 ignore 檔案路徑
     * @param opts - 輸出選項，見 {@link IIgnoreFileOptions}
     *
     * @example
     * const file = IgnoreFile.from('/path/to/.gitignore')
     * file.outputFile('/path/to/other/.npmignore') // 優化後寫入指定路徑
     * file.outputFile('/path/to/other/.gitignore', { disableOptimize: false }) // 寫入未優化的內容
     */
    outputFile(path, opts) {
        (0, fs_extra_1.outputFileSync)(path, this.stringify(opts), {
            encoding: ENCODING,
        });
        return this;
    }
    /**
     * 建立比對 (matching) 用的 ignore 實例
     *
     * 預設回傳快取以避免重複建立；`force` 為 `true` 時改以目前行陣列重建。
     *
     * @param force - 強制以目前行陣列重建
     *
     * @example
     * const file = new IgnoreFile('/path/to/.gitignore', '*.log\n\n!keep.log\n')
     * file.toIgnore().ignores('a.log') // true —— 重複呼叫回傳同一份快取
     * file.toIgnore(true) // 行陣列變動後強制以目前內容重建
     */
    toIgnore(force) {
        if (!this._ignore || force) {
            this._ignore = (0, ignore_1.default)(this.options.ignoreOptions).add(this.lines);
        }
        return this._ignore;
    }
    /**
     * 判斷路徑是否被忽略
     *
     * @param pathname - 相對路徑（需為正斜線）
     *
     * @example
     * const file = new IgnoreFile('/path/to/.gitignore', '*.log\n\n!keep.log\n')
     * file.isIgnored('a.log') // true
     * file.isIgnored('keep.log') // false —— 被負規則 `!keep.log` 救回
     */
    isIgnored(pathname) {
        return this.toIgnore().ignores(pathname);
    }
    /**
     * 判斷路徑是否被忽略（`isIgnored` 的別名）
     *
     * 刻意沿用 `import ignore from 'ignore'` 的 `ignores()` 名稱：
     * 如此一來，只要求 `{ ignores(pathname: string): boolean }` 的型別
     * 可以同時接受 IgnoreFile 與 ignore 套件建立的實例，兩者可互換使用。
     */
    ignores(pathname) {
        return this.isIgnored(pathname);
    }
    /**
     * 除錯 gitignore / exclude 檔案，語意等同 `git check-ignore -v`；
     * 供其他套件據以在 node-ignore 上實作 `git check-ignore -v`
     *
     * 與 {@link ignores} 幾乎總是同結果：`checkIgnore(path).ignored` 等於 `ignores(path)`
     * （被忽略為 `true`、未被忽略為 `false`）。差別在於 `checkIgnore` 除了「是否被忽略」，
     * 還會回傳「是被哪一條規則命中」的 `rule`，因此比 `ignores()` 更接近模擬
     * `git check-ignore -v` —— 後者同樣會指出命中的模式與其是否為負規則。
     *
     * 一次只接受單一路徑，回傳 `{ ignored, unignored, rule }`：
     * - 被忽略：`ignored: true`，`rule` 為命中的規則（`pattern` 與 `negative`）
     * - 被負規則救回：`unignored: true`，沒有 `rule`
     * - 未命中任何規則：兩者皆為 `false`
     *
     * @param pathname - 相對路徑（需為正斜線）
     *
     * @example
     * const file = new IgnoreFile('/path/to/.gitignore', '# notes\n*.log\n\n!keep.log\n')
     * file.checkIgnore('a.log').ignored // true —— 同 file.ignores('a.log') 的結果
     * file.checkIgnore('a.log') // { ignored: true, unignored: false, rule: { pattern: '*.log', negative: false } }
     * // 比 ignores() 多出 rule，即「命中的規則」，因此較接近模擬 git check-ignore -v
     * file.checkIgnore('keep.log') // { ignored: false, unignored: true } —— 被負規則救回，沒有 rule
     */
    checkIgnore(pathname) {
        return this.toIgnore().checkIgnore(pathname);
    }
    /**
     * 回傳路徑的比對結果，同名相容 `ignore` 套件的 `test()`
     *
     * 與 `ignores()` 相同的理由：同名同回傳值，讓接受 ignore 實例的程式碼也能直接傳入 IgnoreFile。
     *
     * @example
     * const file = new IgnoreFile('/path/to/.gitignore', '# notes\n*.log\n\n!keep.log\n')
     * file.test('a.log') // { ignored: true, unignored: false, rule: { pattern: '*.log', negative: false } }
     * file.test('a.js') // { ignored: false, unignored: false } —— 未命中任何規則
     */
    test(pathname) {
        return this.toIgnore().test(pathname);
    }
    /**
     * 過濾出被忽略的路徑
     *
     * 同名相容 `ignore` 套件的 `filter()`；與 `ignores()` 相同的理由，
     * 接受 ignore 實例的型別也能直接接受 IgnoreFile。
     *
     * @param pathnames - 相對路徑列表
     *
     * @example
     * const file = new IgnoreFile('/path/to/.gitignore', '# notes\n*.log\n\n!keep.log\n')
     * file.filter(['a.log', 'keep.log', 'a.js']) // ['keep.log', 'a.js'] —— 回傳未被忽略的路徑
     */
    filter(pathnames) {
        return this.toIgnore().filter(pathnames);
    }
    /**
     * 產生可直接交給 `Array.filter()` 使用的判斷函式
     *
     * 回傳的函式對「未被忽略」的路徑回傳 `true`，
     * 因此 `paths.filter(file.createFilter())` 與 {@link filter} 結果一致。
     *
     * 同名相容 `ignore` 套件的 `createFilter()`；與 {@link ignores} 相同的理由，
     * 接受 ignore 實例的型別也能直接接受 IgnoreFile。
     *
     * @example
     * const file = new IgnoreFile('/path/to/.gitignore', '# notes\n*.log\n\n!keep.log\n')
     * const keep = file.createFilter()
     * ['a.log', 'keep.log', 'a.js'].filter(keep) // ['keep.log', 'a.js'] —— 同 file.filter()
     */
    createFilter() {
        return this.toIgnore().createFilter();
    }
}
exports.IgnoreFile = IgnoreFile;
_a = IgnoreFile;
/**
 * 以檔案路徑建立實例（檔案不存在時視為空白檔案）
 *
 * @param path - ignore 檔案路徑
 * @param options - 實例設定，控管 {@link finalize}
 *
 * @example
 * const file = IgnoreFile.from('/path/to/.gitignore')
 * file.patterns // 只含規則行，例如 ['*.log', '!keep.log']
 * IgnoreFile.from('/not/exist/.gitignore').lines // [] —— 檔案不存在視為空白檔案
 */
IgnoreFile.from = (path, options) => {
    const content = (0, fs_extra_1.pathExistsSync)(path) ? (0, fs_iconv_1.readFileSync)(path).toString() : '';
    return new _a(path, content, options);
};
/**
 * 複製 ignore 檔案實例
 *
 * @param ignoreFile - 要複製的 ignore 檔案實例
 * @param options - 實例設定，控管 {@link finalize}
 */
IgnoreFile.cloneIgnoreFile = (ignoreFile, options) => {
    return new _a(ignoreFile.path, ignoreFile, options !== null && options !== void 0 ? options : ignoreFile.options);
};
//# sourceMappingURL=IgnoreFile.js.map