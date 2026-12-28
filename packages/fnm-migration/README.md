# fnm-migration

> CLI to migrate globally installed packages between fnm-managed Node.js versions

補足 fnm 升級 Node.js 版本後無法遷移已安裝全域套件的問題：
以 CLI 詢問（或以參數指定）從版本A 遷移到版本B，將選取的套件以 `npm install -g` 重裝到目標版本，並在結束前查核目標版本內的存在性與版本編號。

需在 fnm 管理的環境中執行（偵測依 `process.execPath` 與 `FNM_DIR`、`FNM_MULTISHELL_PATH` 環境變數）。

### 範例

```bash
# 互動模式
pnpm dlx fnm-migration

# 預演：只列印將執行的安裝指令
ynpx fnm-migration -- --dry-run --from v20.11.0 --to v22.14.0 --all

# 不詢問 + 全部安裝
bunx fnm-migration --no-prompt --from v20.11.0 --to v22.14.0 --all

# 指定特定套件（規格照使用者輸入使用，不詢問版本號提示）
npx fnm-migration --no-prompt --from v20.11.0 --to v22.14.0 --packages lodash@4.17.21
```

## Usage

### 互動流程

1. 選擇遷移來源版本（版本A）：清單以 `default` 別名優先、其餘依 semver 由新至舊，標籤格式為 `版本號 (別名)`。
2. 選擇遷移目標版本（版本B）：排除版本A。
3. 列舉版本A已安裝的全域套件並複選：第 1 項 `(none)`、第 2 項 `全部`、其餘為套件清單（標籤附安裝版本）。
4. 詢問安裝時是否附帶版本號：預設不帶（安裝最新版），可改為沿用版本A安裝的版本。
5. 逐套件 `npm install -g` 至目標版本（以 `npm_config_prefix` 指向目標安裝目錄）。
6. 結束前查核：逐套件確認是否已存在於目標版本，並列出其版本編號。

### 參數

| 參數 | 說明 |
|------|------|
| `--from <version\|alias>` | 遷移來源版本或別名（版本A），提供後略過對應詢問；可傳 `default` 等別名 |
| `--to <version\|alias>` | 遷移目標版本或別名（版本B），提供後略過對應詢問 |
| `--packages <spec...>` | 要遷移的套件規格 `name@version`（可多個），提供後略過套件列表詢問，規格原文照用 |
| `--all` | 整批安裝版本A的全部已安裝套件，跳過套件列表詢問 |
| `--no-prompt` | 不詢問模式：缺少必要參數（`--from`、`--to`、`--packages` 或 `--all`）即拋錯，以結束碼 1 結束 |
| `--dry-run` | 只列印 `npm install -g` 指令，不實際安裝，並跳過結束查核 |

套件範圍優先序：`--packages` ＞ `--all` ＞ 互動列表選擇。
不詢問模式下的版本號提示沿用預設（不帶版本號）。

安裝後可直接使用 `fnm-migration` 指令（`bin` 指向 `./bin/index.js`，需先完成編譯）。

### 結束查核與結束碼

結束查核輸出：

- 存在：`Found in v22.14.0: lodash@4.17.21`（附目標版本內實際安裝的版本）
- 不存在：`Not found in v22.14.0: lodash`

結束碼：

| 結束碼 | 情境 |
|--------|------|
| `0` | 全部安裝成功、未選擇任何套件，或使用者取消 |
| `1` | 未偵測到 fnm 與已安裝版本、版本未知、安裝失敗，或不詢問模式缺少必要參數（拋錯） |

結束查核為資訊性輸出，結束碼以安裝結果為準。
