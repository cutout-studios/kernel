import type { XOStore } from "@cutout/kernel/document/store";

export type Options = {
  id?: string;
  store?: XOStore[];
};

export type Document = {
  id: string;
  store: XOStore[];
  channel: BroadcastChannel;
};
