import type { XOStore } from "@cutout/kernel/document/store";

/**
 * TODO
 */
export type Options = {
  id?: string;
  store?: XOStore[];
};

/**
 * TODO
 */
export type Document = {
  id: string;
  store: XOStore[];
  channel: BroadcastChannel;
};
