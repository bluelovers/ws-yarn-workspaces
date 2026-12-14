# @yarn-tool/ws-yarn-to-pnpm

把 yarn workspace 的設定轉換成 pnpm：可安全改寫的項目直接轉換，不確定的項目只回報、交由人工確認，用來消除轉換過程中反覆摸索造成的雜訊。

## Features

- 依規則表改寫可安全轉換的寫法：`yarn run` / `yarn install` / `yarn add` / `yarn workspace`、`-W` → `-w`、傳參分隔符 `--`
- script 名稱含符號且原指令帶 `--` 時改走 `node --run`，其餘走 `pnpm run`
- 以 `echo ` 註解停用 `@yarn-tool/fix-ws-links` 與 `sync-lockfile`，並移除對已停用 script 的參照
- 刪除 `packageManager`，更新 `lerna.json` 的 `npmClient` 與 `useWorkspaces`
- `npx` 改寫為 `ynpx`：已宣告為依賴者直接呼叫，本就該經執行器的指令保留 ynpx 且不回報，其餘才回報是否保留執行器
- 不確定的項目（`--ignore-engines`、yarn cache 步驟等）只回報，不擅自改動

## Installation

```bash
# Using yarn
yarn add @yarn-tool/ws-yarn-to-pnpm

# Using yarn-tool
yarn-tool add @yarn-tool/ws-yarn-to-pnpm
# yt is an alias for yarn-tool
yt add @yarn-tool/ws-yarn-to-pnpm

# Using pnpm
pnpm add @yarn-tool/ws-yarn-to-pnpm

# Using npm
npm install @yarn-tool/ws-yarn-to-pnpm
```

## Usage

以 `ynpx` 執行：

```bash
ynpx @yarn-tool/ws-yarn-to-pnpm --cwd <dir>
```

以 `pnpm dlx` 執行：

```bash
pnpm dlx @yarn-tool/ws-yarn-to-pnpm --cwd <dir>
```

以 `npx` 執行：

```bash
npx @yarn-tool/ws-yarn-to-pnpm --cwd <dir>
```

安裝後也可直接呼叫指令：

```bash
ws-yarn-to-pnpm --cwd <dir>
```

### Options

| Option | Description |
| --- | --- |
| `--cwd <dir>` | 起始目錄，預設為目前目錄，會向上解析 workspace 根目錄 |
| `--write` | 寫入安全改寫 |
| `--dry-run` | 只回報不寫入；與 `--write` 同時給時優先 |
| `--verbose` | 逐筆列出自動改寫 |
| `--json` | 以 JSON 輸出，供腳本後續處理 |

不帶 `--write` 時只產生報告，不會更動任何檔案。

### Scope

- `package.json` — `scripts` 指令與 `packageManager` 欄位
- `lerna.json` — `npmClient` 與 `useWorkspaces`
- `.github/workflows/**/*.yml` — workflow 內的指令，註解行不參與改寫

### Output

預設每個模組一行統計，只展開需要人工確認的項目：

```text
package.json  auto 4, manual 0

packages/example/package.json  auto 7, manual 2
  [!] npx rewritten to ynpx; decide whether to keep the runner or call the dependency directly (2)
    scripts.test:mocha  npx mocha
    scripts.npm:publish:lerna  npx lerna

.github/workflows/build.yml  auto 3, manual 3
  [!] yarn cache usage; replace the cache step with pnpm/setup@v1 (cache: true) (3)
    line 47  - name: get yarn cache dir
    line 49  run: echo "::set-output name=dir::$(yarn cache dir)"
    line 58  - name: yarn cache
```

`--verbose` 才逐筆列出每一筆自動改寫。
