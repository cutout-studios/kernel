import type { XOJSX } from "@cutout/kernel/jsx";

import { isJSXToken } from "@cutout/kernel/jsx/token";

import { prepend } from "./prepend.ts";
import { createMemoryStore } from "./store/memory.ts";
import type { Document, Options } from "./types.ts";

/**
 * TODO
 * @param _options 
 */
export function create(_options?: Options): Document;
/**
 * TODO
 * @param _initial 
 * @param _options 
 */
export function create(_initial: XOJSX, _options?: Options): Document;
export function create(
  _initial?: XOJSX | Options,
  _options: Options = {},
): Document {
  const { store, id: _id }: Options = _initial && "store" in _initial
      ? _initial
      : _options,
    id = String(_id || crypto.randomUUID),
    document: Document = {
      id,
      store: store ? store : [createMemoryStore()],
      channel: new BroadcastChannel(id),
    };

  if (isJSXToken(_initial)) prepend(document, _initial);

  return document;
}
