/** @jsxImportSource @cutout/kernel */

import {
  isDocument,
  prependDocument,
  type XODocument,
} from "@cutout/kernel/document";
import type { XOJSX } from "@cutout/kernel/jsx";

export function prepend(target: XOJSX, value: XOJSX): XOJSX;
export function prepend(target: XODocument, value: XOJSX): XODocument;
export function prepend(
  target: XOJSX | XODocument,
  value: XOJSX,
): XOJSX | XODocument {
  if (isDocument(target)) return prependDocument(target, value);

  return <>{value}{target}</>;
}
