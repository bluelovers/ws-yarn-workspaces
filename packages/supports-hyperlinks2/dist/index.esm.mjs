import s from "@cjser/supports-hyperlinks";

export { createSupportsHyperlinks, default, default as supportsHyperlinks } from "@cjser/supports-hyperlinks";

function isVSCodeTerminal(s = process.stdout, r = process.env) {
  return s.isTTY && "vscode" === r.TERM_PROGRAM;
}

function isSupportsHyperlinks(r = process.stdout, e) {
  return !!isVSCodeTerminal(r, e) || (r === process.stderr ? s.stderr : s.stdout);
}

export { isSupportsHyperlinks, isVSCodeTerminal };
//# sourceMappingURL=index.esm.mjs.map
