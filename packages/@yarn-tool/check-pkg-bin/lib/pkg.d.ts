/**
 * Created by user on 2020/6/13.
 */
/**
 * 讀取指定目錄的 package.json，並檢查其所有 bin 檔案是否含 shebang。
 * 預設使用 process.cwd()，讓 CLI 與 API 在未指定路徑時行為一致。
 *
 * @param pkgDir 套件根目錄
 */
export declare function checkPkgDir(pkgDir?: string): {
    name: string;
    pkg: import("@ts-type/package-dts").IPackageJson<unknown>;
    pkgDir: string;
    result: {
        file: string;
        filename: string;
        hasShebang: boolean;
    }[];
    reasons: string[];
    /**
     * valid 只描述「已存在的 bin 是否皆通過」；
     * 沒有任何 bin 時 result 為空、every 回傳 true，
     * 由呼叫方以 result.length 決定是否顯示為 none。
     */
    valid: boolean;
};
