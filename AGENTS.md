# AGENTS.md

## CLI 邏輯建制：setupToYargs

建立 cli 相關邏輯時，須一併建立 `setupToYargs` 函數（慣例位置：`lib/cli/yargs-setting.ts`），簽章為 `setupToYargs<T>(yargs: Argv<T>)`，回傳 `IYargsSync<typeof _return>`；函數本體為該 cli 專屬參數定義處。

此函數既可獨立使用，也能作為串接其他 `setupToYargs` 或 yargs 的轉換層：

- **獨立使用**：`setupToYargs(yargs(hideBin(process.argv))).argv` 取得最終 argv。
- **串接使用**：其實體為「接收 `Argv`、回傳 `Argv`」的轉換函數，故可將其他 `setupToYargs` 的回傳值或 yargs 實例傳入，逐層串接組合成更大的 cli；各層參數定義維持各自單一來源，由串接行為負責組裝。

配套 argv 型別須自 `setupToYargs` 的回傳型別推導，維持型別單一來源 (SSoT)。範例內容如下：

`yargs-setting.ts` — setupToYargs 定義與 argv 型別推導：

```typescript
import { Argv } from 'yargs';
import { IYargsSync, IYargsUnPackArgv, IUnpackYargsSyncPartial, IUnpackYargsSync } from '@yarn-tool/types';
import { ITSOmitIndexSignatures } from 'ts-type';

export type IWsPkgSummaryArgv = ITSOmitIndexSignatures<IUnpackYargsSync<ReturnType<typeof setupToYargs>>>;
export type IWsPkgSummaryArgvPartial = Partial<IWsPkgSummaryArgv>;

export function setupToYargs<T>(yargs: Argv<T>)
{
	const _return = yargs
		// .option('cwd', {})
	;

	return _return as any as IYargsSync<typeof _return>
}
```

使用範例：

```typescript
#!/usr/bin/env node

import { setupToYargs } from '../lib/cli/yargs-setting';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';

const argv = setupToYargs(yargs(hideBin(process.argv))).argv;
```

## 型別檢查：忽略 @bluelovers/fast-glob 的 `var default: typeof FastGlob;` 錯誤

執行型別檢查 (Type Check) 時，`@bluelovers/fast-glob` 會產生 `var default: typeof FastGlob;` 相關錯誤。此錯誤源自該套件本身的型別定義 (`.d.ts`)，非專案代碼問題，一律忽略，不得為此修正或改動專案代碼。