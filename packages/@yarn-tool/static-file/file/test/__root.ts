/**
 * Test Directory Structure
 *
 * test/
 * ├── fixtures/              # Static test fixtures (pre-prepared read-only)
 * ├── temp/                  # Temporary files (writable; always use dedicated subdirectories)
 * │   ├── fake-lib/
 * │   └── temp-pkg/
 * ├── scripts/               # Project or workspace test scripts and utilities
 * ├── cache/                 # Cache files generated during tests
 * ├── test-helper/           # Test utilities and shared helpers (e.g. lib/, util/)
 * ├── benchmark/             # Benchmark tests and related resources
 * └── __root.ts              # Entry point for resolving stable test paths (this file)
 *
 */
/// <reference types="node" />
/**
 * 如果不需要 upath2 可改用 path
 * 或環境未安裝 upath2 時
 */
// import path from 'path';
import path from 'upath2';
// @ts-ignore
import { __ROOT_CORE } from './__root-core.cjs';

/**
 * 專案根目錄
 */
export const __ROOT = path.normalize(__ROOT_CORE);

export const isWin = process.platform === "win32";

/**
 * 測試資料夾
 * 基於 {@link __ROOT}
 *
 * @default test
 */
export const __TEST_ROOT = path.join(__ROOT, 'test');

/**
 * 測試資料夾（預先準備的唯讀，用於存放測試用的靜態檔案）
 * 基於 {@link __TEST_ROOT}
 *
 * @default test/fixtures
 */
export const __TEST_FIXTURES = path.join(__TEST_ROOT, 'fixtures');

/**
 * 臨時檔案（可寫，永遠建立子資料夾）
 * 基於 {@link __TEST_ROOT}
 *
 * test/
 * ├── fixtures/              ← 測試資料夾（唯讀）
 * └── temp/                 ← 臨時檔案（可寫，永遠建立子資料夾）
 *     ├── fake-lib/
 *     └── temp-pkg/
 *
 * @default test/temp
 */
export const __TEST_TEMP = path.join(__TEST_ROOT, 'temp');

/**
 * @default test/cache
 */
export const __TEST_CACHE = path.join(__TEST_ROOT, 'cache');

/**
 * @default test/benchmark
 */
export const __TEST_BENCHMARK = path.join(__TEST_ROOT, 'benchmark');
