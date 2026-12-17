# supports-hyperlinks2

Detect whether the current terminal supports clickable hyperlinks, per output stream (`stdout` / `stderr`), with a special case for VSCode terminals.

- Re-exports the upstream `supports-hyperlinks` detection results as `{ stdout, stderr }` flags.
- Provides `isSupportsHyperlinks()` / `isVSCodeTerminal()` helpers for checking a specific stream.
- Augments Node.js `process.env` with the `TERM_PROGRAM` type for typed terminal identification.

## Installation

```bash
# Using yarn
yarn add supports-hyperlinks2

# Using yarn-tool
yarn-tool add supports-hyperlinks2
# yt is an alias for yarn-tool
yt add supports-hyperlinks2

# Using pnpm
pnpm add supports-hyperlinks2

# Using npm
npm install supports-hyperlinks2
```

## Usage

```ts
import supportsHyperlinks, {
	isSupportsHyperlinks,
	isVSCodeTerminal,
	createSupportsHyperlinks,
} from 'supports-hyperlinks2';

// Detection results for each output stream
supportsHyperlinks.stdout; // boolean
supportsHyperlinks.stderr; // boolean

// Check a specific stream (defaults to process.stdout)
isSupportsHyperlinks();
isSupportsHyperlinks(process.stderr);

// Detect VSCode terminals; narrows env to TERM_PROGRAM: 'vscode'
isVSCodeTerminal();

// Re-exported upstream factory
createSupportsHyperlinks;
```

## API

- `supportsHyperlinks` (default & named export) — hyperlink support flags for `stdout` and `stderr`.
- `isSupportsHyperlinks(std?, env?)` — whether the given output stream supports hyperlinks; VSCode terminals always return `true`.
- `isVSCodeTerminal(std?, env?)` — type guard (Type Guard) detecting a TTY stream with `TERM_PROGRAM === 'vscode'`.
- `createSupportsHyperlinks` — re-exported from `@cjser/supports-hyperlinks`.
- `ISupportsHyperlinks`, `ITerminalProcess`, `ITerminalProcessEnv` — supporting types; `process.env` is globally augmented with `TERM_PROGRAM`.

