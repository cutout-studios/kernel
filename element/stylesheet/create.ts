/// <reference lib="dom" />

import type { XOSelector } from "@cutout/kernel/selector";

// TBD
type StyleObject = unknown;
type Options = unknown;

// TODO
export const create = (
  _rules: Map<XOSelector, StyleObject>,
  _options?: Options,
): CSSStyleSheet => {
  return new CSSStyleSheet();
};
