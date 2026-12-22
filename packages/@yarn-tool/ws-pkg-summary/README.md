# @yarn-tool/ws-pkg-summary

Detect test file naming conventions, source extensions and common script languages for a package or a whole workspace, and report them as a human-readable CLI report or JSON.

## Installation

```bash
# Using yarn
yarn add @yarn-tool/ws-pkg-summary

# Using yarn-tool
yarn-tool add @yarn-tool/ws-pkg-summary
# yt is an alias for yarn-tool
yt add @yarn-tool/ws-pkg-summary

# Using pnpm
pnpm add @yarn-tool/ws-pkg-summary

# Using npm
npm install @yarn-tool/ws-pkg-summary
```

## Usage

### CLI

The binary is `ws-pkg-summary`.

```bash
# list options, examples and defaults
ws-pkg-summary --help

# scan the nearest package of the current directory
ws-pkg-summary

# scan every package of the workspace
ws-pkg-summary --workspaces

# machine readable output
ws-pkg-summary --json
```

#### Run without installing

```bash
# pnpm
pnpm dlx @yarn-tool/ws-pkg-summary --workspaces

# ynpx
ynpx @yarn-tool/ws-pkg-summary

# npx
npx @yarn-tool/ws-pkg-summary --cwd-first
```

#### Options

| Option | Alias | Default | Description |
| --- | --- | --- | --- |
| `--help` | | | show the list of options and examples |
| `--cwd` | | `process.cwd()` | directory of the package to detect test files |
| `--json` | | `false` | print results as JSON instead of a human-readable report |
| `--workspaces` | `--workspace` `-w` `-W` | `false` | scan every package of the workspace instead of the nearest package |
| `--cwd-first` | | `false` | use cwd directly as the sampling root |
| `--deep` | | glob default | limit the directory depth of glob sampling |
| `--max-results` | | `10` | limit the number of packages to report |
| `--start-from` | | `0` | skip the first N packages before reporting |

#### Report

```text
Note: files are a quick detection sample, not the complete contents.

cwd: D:/project/packages/foo
ws:  D:/project
pkg: D:/project/packages/foo

@scope/foo
  root:   D:/project/packages/foo
  scripts:
    - test: node --run test:node
  test:   3 files, ext .ts, patterns: test, spec
    - test/a.test.ts
    - test/b.spec.ts
    - test/c.node-test.ts
  source: 8 files, ext .ts
    - index.ts
    - lib/core.ts
    ...
    ... and 3 more (.js, .ts)
  languages:
    - .py: scripts/build.py

results: showing ( 0 to 10 ) of 108 ( start-from 0, display 10 )

hint: use --workspaces to scan all packages of this workspace
```

- `test` — detected test file naming conventions (`test`, `spec`, `node-test`, `node-spec`, `test-d`) and test framework configs (`playwright.config`), plus the sampled test files.
- `source` — sampled source files and the resolved extension.
- `languages` — common non-JS/TS script files (`.py`, `.rs`, `.ps1`, `.bat`, `.php`, …) plus language project configs such as `pyproject.toml` (grouped under its language).
- `scripts` / `bin` — read from the package manifest, omitted when empty.
- `results:` — how many packages of how many were returned; the `hint:` line appears when the cwd is inside a workspace but `--workspaces` was not used.

#### JSON

`--json` prints the same result as data:

```json
{
  "cwd": "D:/project/packages/foo",
  "root": "D:/project",
  "rootData": {
    "cwd": "D:/project/packages/foo",
    "pkg": "D:/project/packages/foo",
    "ws": "D:/project",
    "root": "D:/project",
    "hasWorkspace": true,
    "isWorkspace": false,
    "isRoot": false,
    "isPkg": true
  },
  "workspaces": false,
  "startFrom": 0,
  "total": 1,
  "count": 1,
  "truncated": false,
  "results": [
    {
      "root": "D:/project/packages/foo",
      "name": "@scope/foo",
      "manifestLocation": "D:/project/packages/foo/package.json",
      "test": {
        "exists": true,
        "patterns": ["test"],
        "ext": ".ts",
        "files": ["test/a.test.ts"]
      },
      "source": {
        "exists": true,
        "ext": ".ts",
        "files": ["index.ts"]
      },
      "languages": [
        { "ext": ".py", "files": ["scripts/build.py"] }
      ]
    }
  ]
}
```

### API

```ts
import { detectWsPkgTestFile } from '@yarn-tool/ws-pkg-summary';

const { cwd, root, rootData, results } = await detectWsPkgTestFile(process.cwd(), { workspaces: true });
```

Also exported: `detectTestFileAt`, `detectSourceFileAt`.
