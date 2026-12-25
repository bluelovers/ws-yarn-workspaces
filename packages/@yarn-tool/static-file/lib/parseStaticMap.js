"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseStaticMap = parseStaticMap;
/**
 * parseStaticMap 的實現
 * @internal
 */
function parseStaticMap(file_map) {
    let ls;
    /**
     * 陣列格式直接取值即可（索引即為順序）
     */
    if (Array.isArray(file_map)) {
        ls = Object.values(file_map);
    }
    /**
     * 記錄 (Record) 格式轉成 [key, value] 條目，
     * 與陣列格式共用後續的過濾邏輯
     */
    else {
        // @ts-ignore
        ls = Object.entries(file_map);
    }
    /**
     * 過濾無效條目：缺值或長度不足的條目無法還原成 [target, source]，
     * 若放行會在複製階段造成難以理解的錯誤
     */
    return ls.filter(v => v && Array.isArray(v) && v.length > 1);
}
//# sourceMappingURL=parseStaticMap.js.map