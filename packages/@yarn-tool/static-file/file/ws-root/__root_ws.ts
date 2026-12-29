/**
 * Test Directory Structure
 *
 * test/
 * ├── fixtures/              # Static test fixtures (read-only)
 * ├── temp/                  # Temporary files (writable; always use dedicated subdirectories)
 * │   ├── fake-lib/
 * │   └── temp-pkg/
 * ├── scripts/               # Project or workspace test scripts and utilities
 * ├── cache/                 # Cache files generated during tests
 * ├── test-helper/           # Test utilities and shared helpers (e.g. lib/, util/)
 * ├── benchmark/             # Benchmark tests and related resources
 * __root_ws.ts               # Entry point for resolving stable test paths (this file)
 *
 */
/// <reference types="node" />
/**
 * 如果不需要 upath2 可改用 path
 * 或環境未安裝 upath2 時
 */
// import path from 'path';
import path from 'upath2';

export const __ROOT_WS = path.join(__dirname);

export const isWin = process.platform === "win32";

export const __ROOT_WS_TEST = path.join(__ROOT_WS, "test");

export const __ROOT_WS_TEMP = path.join(__ROOT_WS_TEST, "temp");

export const __ROOT_WS_CACHE = path.join(__ROOT_WS_TEST, "cache");

export const __ROOT_WS_BENCHMARK = path.join(__ROOT_WS_TEST, "benchmark");
