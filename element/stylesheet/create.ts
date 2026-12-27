/// <reference lib="dom" />

import type { XOSelector } from "@cutout/kernel/selector";

/**
 * TODO
 * @param rules 
 * @returns {CSSStyleSheet}
 */
export function create(
  // TODO (#108): Exhaustive CSS ruleset types
  ...rules: [string | XOSelector[], Record<string, string | number>][]
): CSSStyleSheet {
  const sheet = new CSSStyleSheet();

  for (const [selectors, rule] of rules) {
    let ruleset = "";

    for (const property in rule) {
      ruleset += `${property}:${rule[property]};`;
    }

    sheet.insertRule(`${selectors} { ${ruleset} }`);
  }

  return sheet;
}
