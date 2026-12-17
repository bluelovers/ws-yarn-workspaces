'use strict';

Object.defineProperty(exports, '__esModule', { value: true });

var supportsHyperlinks = require('@cjser/supports-hyperlinks');

/// <reference types="node" />
/**
 * 判斷指定終端機流是否為 VSCode 終端機
 *
 * @param std - 待檢查的終端機流，預設 process.stdout
 * @param env - 終端機環境變數，預設 process.env
 * @returns 型別守衛 (Type Guard)：為 true 時 env 被收窄為 TERM_PROGRAM 為 'vscode' 的型別
 */
function isVSCodeTerminal(std = process.stdout, env = process.env) {
  return std.isTTY && env['TERM_PROGRAM'] === 'vscode';
}
/**
 * 判斷指定輸出流是否支援終端機超連結 (Hyperlink)
 *
 * @param std - 待檢查的輸出流，預設 process.stdout
 * @param env - 終端機環境變數；未提供時交由 isVSCodeTerminal 取用 process.env
 * @returns 是否支援超連結
 */
function isSupportsHyperlinks(std = process.stdout, env) {
  if (isVSCodeTerminal(std, env)) {
    return true;
  }
  return std === process.stderr ? supportsHyperlinks.stderr : supportsHyperlinks.stdout;
}

Object.defineProperty(exports, 'createSupportsHyperlinks', {
	enumerable: true,
	get: function () { return supportsHyperlinks.createSupportsHyperlinks; }
});
exports.default = supportsHyperlinks;
exports.supportsHyperlinks = supportsHyperlinks;
exports.isSupportsHyperlinks = isSupportsHyperlinks;
exports.isVSCodeTerminal = isVSCodeTerminal;
//# sourceMappingURL=index.cjs.development.cjs.map
