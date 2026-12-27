import {
  isDocument,
  queryDocument,
  type XODocument,
} from "@cutout/kernel/document";
import type { XOJSX } from "@cutout/kernel/jsx";
import {
  XO_GENERATOR_TOKEN,
  XO_TOKEN_VALUE_INDEX,
} from "@cutout/kernel/jsx/token";
import type { XOSelector } from "@cutout/kernel/selector";

import { XO_OPERATION_UNSUPPORTED_ERROR_CODE, XOError } from "@internal";
import { create } from "./create.ts";

export const query = (
  _selector: XOSelector[] | string,
  source: XOJSX | XODocument,
): XOJSX => [
  XO_GENERATOR_TOKEN,
  function* () {
    const selector = typeof _selector === "string"
      ? create(_selector)
      : _selector;

    if (isDocument(source)) {
      yield* queryDocument(source, selector)[XO_TOKEN_VALUE_INDEX]();
      return;
    }

    // TODO(#110): query raw JSX with selector
    throw new XOError(XO_OPERATION_UNSUPPORTED_ERROR_CODE);
  },
];
