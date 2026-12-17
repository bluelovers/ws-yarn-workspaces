"use strict";

Object.defineProperty(exports, "__esModule", {
  value: !0
});

var e = require("@cjser/supports-hyperlinks");

function isVSCodeTerminal(e = process.stdout, r = process.env) {
  return e.isTTY && "vscode" === r.TERM_PROGRAM;
}

Object.defineProperty(exports, "createSupportsHyperlinks", {
  enumerable: !0,
  get: function() {
    return e.createSupportsHyperlinks;
  }
}), exports.default = e, exports.supportsHyperlinks = e, exports.isSupportsHyperlinks = function isSupportsHyperlinks(r = process.stdout, s) {
  return !!isVSCodeTerminal(r, s) || (r === process.stderr ? e.stderr : e.stdout);
}, exports.isVSCodeTerminal = isVSCodeTerminal;
//# sourceMappingURL=index.cjs.production.min.cjs.map
