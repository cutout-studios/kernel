import type { XOStore } from "@cutout/kernel/document/store";
import type { XOJSX } from "@cutout/kernel/jsx";

import { isJSXToken } from "@cutout/kernel/jsx/token";

import { prepend } from "./prepend.ts";
import { createMemoryStore } from "./store/memory.ts";
import type { Document, Options } from "./types.ts";

export function create(_options?: Options): Document;
export function create(_initial: XOJSX, _options?: Options): Document;
export function create(
  _initial?: XOJSX | Options,
  _options: Options = {},
): Document {
  const { store }: Options = _initial && "store" in _initial
      ? _initial
      : _options,
    document: Document = {
      store: store
        ? (Array.isArray(store) ? store : [store]) as XOStore[]
        : [createMemoryStore()],
    };

  if (isJSXToken(_initial)) {
    prepend(document, _initial);
  }

  return document;
}
