"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readManifest = readManifest;
exports.readManifestName = readManifestName;
const fs_json_1 = require("@bluelovers/fs-json");
/**
 * 讀取指定路徑的 package.json 物件；
 * 路徑為空、檔案不存在、解析失敗或非物件內容時回傳 null。
 */
function readManifest(manifestLocation) {
    if (!manifestLocation) {
        return null;
    }
    try {
        const parsed = (0, fs_json_1.readJSONSync)(manifestLocation);
        return parsed && typeof parsed === 'object' ? parsed : null;
    }
    catch {
        return null;
    }
}
/**
 * 讀取 manifest 的 name 欄位；無 manifest 或無 name 欄位時回傳 null。
 */
function readManifestName(manifestLocation) {
    var _a;
    const name = (_a = readManifest(manifestLocation)) === null || _a === void 0 ? void 0 : _a['name'];
    return typeof name === 'string' ? name : null;
}
//# sourceMappingURL=read-manifest.js.map