/// <reference lib="dom" />

import type { XOSelector } from "@cutout/kernel/selector";

export const create = (
  // TODO (#108): Exhaustive CSS ruleset types
  rules: Map<XOSelector[], Record<string, string | number>>,
  options?: CSSStyleSheetInit,
): CSSStyleSheet => {
  const sheet = new CSSStyleSheet(options);

  for (const [selectors, rule] of rules) {
    let ruleset = "";

    for (const property in rule) {
      ruleset += `${property}:${rule[property]};`;
    }

    sheet.insertRule(`${selectors} { ${ruleset} }`);
  }

  return sheet;
};
