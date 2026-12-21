"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.arrayfromAsync = arrayfromAsync;
exports.collectFileSamplesGenerator = collectFileSamplesGenerator;
exports.collectFileSamples = collectFileSamples;
exports.collectFileSamplesByPattern = collectFileSamplesByPattern;
exports.pickOriginalSamples = pickOriginalSamples;
const fast_glob_1 = require("fast-glob");
const const_1 = require("./const");
const parse_file_name_1 = require("./parse-file-name");
const resolve_file_1 = require("./resolve-file");
/**
 * 以 objectMode 串流取得 glob 命中 (Entry) 的迭代器 (Iterator)，
 * 呼叫端可以 next() 逐筆推進並在達取樣上限時中止迭代。
 */
function globAsyncIterator(...argv) {
    var _a;
    const opts = argv[1];
    const stream = (0, fast_glob_1.globStream)(argv[0], {
        ...opts,
        objectMode: true,
        unique: true,
        deep: Math.min(((_a = opts === null || opts === void 0 ? void 0 : opts.deep) !== null && _a !== void 0 ? _a : 0) > 0 ? opts === null || opts === void 0 ? void 0 : opts.deep : 4, 6),
    });
    return stream[Symbol.asyncIterator]();
}
async function arrayfromAsync(asyncIterable) {
    const result = [];
    for await (const element of asyncIterable) {
        result.push(element);
    }
    return result;
}
/**
 * 串流取樣：依純 .ts 段與其餘段的式逐筆解析並收集前 limit 筆有效命中，取滿即中止串流，避免掃描整個目錄樹。
 *
 * 取樣依序推進三個階段：genTs 先取 WS_PKG_FILE_TS_FIRST_LIMIT 筆 .ts 樣本；
 * genOther 與 genTs 輪流各取一筆直到 stop()；最後由 genTs 接力至延伸上限。
 */
async function* collectFileSamplesGenerator(options) {
    const { root, patterns, ignore, limit, parse, deep } = options;
    /**
     * 取樣的兩道預算：samples 以有效樣本數計，取滿 limit 即停；
     * processed 以已推進的命中數計（含解析失敗），樣本稀少時仍能收尾
     */
    const samples = [];
    let processed = 0;
    /**
     * processed 的延伸上限；第三階段放寬至此，使 .ts 樣本不足時仍有掃描餘裕
     */
    const maxProcessed = limit + 20;
    /**
     * 同一路徑僅處理一次：patterns 由呼叫端給定，兩段式若有重疊命中，
     * 不重複計入預算也不重複回傳樣本
     */
    const seen = new Set();
    /**
     * 處理單筆命中：解析成功即收進 samples 並回傳樣本供 yield；
     * 解析失敗仍計入 processed，作為預算消耗但不產生樣本
     */
    const fn = (entry) => {
        if (seen.has(entry.path)) {
            return;
        }
        seen.add(entry.path);
        const value = parse(entry);
        processed++;
        if (value) {
            const sample = { entry, value };
            samples.push(sample);
            return sample;
        }
    };
    /**
     * 中止判定：樣本達 limit 即滿額；尚未滿額時改以 processed 達上限收尾；
     * extend 只放寬 processed 的上限，樣本滿額條件不受影響
     */
    const stop = (extend) => {
        return samples.length >= limit || processed >= (extend ? maxProcessed : limit);
    };
    /**
     * 以手動 next() 推進串流並回傳下一筆有效樣本；
     * 不以 for-await 迭代是因為 break 會關閉串流，使 genTs 無法於後續階段接力。
     *
     * 迴圈逐筆跳過解析失敗的命中，直到串流耗盡、取得樣本或 stop() 命中才回傳；
     * skip 判定為真的命中直接略過，不進入 fn 處理
     */
    const pull = async (gen, skip) => {
        for (;;) {
            const { value, done } = await gen.next();
            if (done) {
                return { sample: null, done: true };
            }
            /**
             * 被略過的命中不入 seen、不計 processed，
             * 仍可由另一段串流取到
             */
            if (skip === null || skip === void 0 ? void 0 : skip(value)) {
                continue;
            }
            const sample = fn(value);
            if (sample) {
                return { sample, done: false };
            }
            if (stop()) {
                return { sample: null, done: false };
            }
        }
    };
    /**
     * .ts 段串流的推進：宣告檔 (.d.ts) 交由其餘段取樣，
     * 於此略過且不入 seen、不計 processed
     */
    const pullTs = (gen) => pull(gen, parse_file_name_1.isDeclarationEntry);
    /**
     * 兩段共用的 glob 選項；deep 未設定時不寫入該鍵，
     * 交由 glob 採用其預設的目錄深度
     */
    const globOptions = {
        cwd: root,
        ignore: ignore,
        ...(deep == null ? {} : { deep }),
    };
    /**
     * .ts 段迭代器：三個階段共用同一實例與掃描進度，
     * 第一、二階段中斷後才能於第三階段原地接力；
     * 推進時略過宣告檔 (.d.ts)，交由 genOther 取樣
     */
    const genTs = globAsyncIterator(patterns.ts, globOptions);
    let tsDone = false;
    /**
     * 第一階段：genTs 優先取滿 WS_PKG_FILE_TS_FIRST_LIMIT 筆 .ts 樣本；
     * 宣告檔 (.d.ts) 與解析失敗的命中皆不計入 taken，
     * 串流提前耗盡則以 tsDone 收束
     */
    for (let taken = 0; taken < const_1.WS_PKG_FILE_TS_FIRST_LIMIT && !tsDone;) {
        const { sample, done } = await pullTs(genTs);
        tsDone = done;
        if (sample) {
            yield sample;
            taken++;
        }
        if (stop()) {
            break;
        }
    }
    /**
     * 其餘段迭代器：於第二階段才建立，第一階段不啟動其餘段的掃描；
     * 宣告檔 (.d.ts) 與其餘副檔名皆由此段取樣
     */
    const genOther = globAsyncIterator(patterns.other, globOptions);
    let otherDone = false;
    /**
     * 第二階段：每輪固定先取 genOther、再取 genTs，直到 stop()；
     * 迴圈條件與各側守衛只在自身未耗盡時推進，
     * 使單側先耗盡時由另一側承接，交替不因此中斷
     */
    while (!otherDone || !tsDone) {
        if (!otherDone) {
            const { sample, done } = await pull(genOther);
            otherDone = done;
            if (sample) {
                yield sample;
            }
            if (stop()) {
                break;
            }
        }
        if (!tsDone) {
            const { sample, done } = await pullTs(genTs);
            tsDone = done;
            if (sample) {
                yield sample;
            }
            if (stop()) {
                break;
            }
        }
    }
    /**
     * 第三階段：由 genTs 接力掃描至延伸上限 (Extended Limit)，補足 .ts 樣本；
     * genTs 已於前兩階段耗盡時以 tsDone 直接跳過，
     * stop(true) 放寬的預算只會推進 .ts 段的命中
     */
    while (!tsDone) {
        const { sample, done } = await pullTs(genTs);
        tsDone = done;
        if (sample) {
            yield sample;
        }
        if (stop(true)) {
            break;
        }
    }
}
/**
 * 串流取樣：依純 .ts 段與其餘段的式逐筆解析並收集前 limit 筆有效命中，取滿即中止串流，避免掃描整個目錄樹。
 */
async function collectFileSamples(options) {
    const gen = collectFileSamplesGenerator(options);
    return [...await arrayfromAsync(gen)].sort((a, b) => a.entry.path.localeCompare(b.entry.path));
}
/**
 * 以單一 glob 式取樣：用於不需分段優先序的場景（如一般語言偵測），
 * 逐筆收集前 limit 筆有效命中即止，同樣以 deep 限制目錄深度。
 */
async function collectFileSamplesByPattern(options) {
    const { root, pattern, ignore, limit, parse, deep } = options;
    const samples = [];
    const gen = globAsyncIterator(pattern, {
        cwd: root,
        ignore: ignore,
        ...(deep == null ? {} : { deep }),
    });
    for (;;) {
        const { value: entry, done } = await gen.next();
        if (done) {
            break;
        }
        const parsed = parse(entry);
        if (parsed) {
            samples.push({ entry, value: parsed });
        }
        if (samples.length >= limit) {
            break;
        }
    }
    return samples.sort((a, b) => a.entry.path.localeCompare(b.entry.path));
}
/**
 * 取樣完成後過濾編譯產物，使次數與清單只反映原始檔。
 */
function pickOriginalSamples(root, samples) {
    return samples.filter(({ entry, value }) => !(0, resolve_file_1.isCompiledArtifact)(root, entry, value.ext));
}
//# sourceMappingURL=collect-file-samples.js.map