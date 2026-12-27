import type { XOStore } from "@cutout/kernel/document/store";
import type { XOJSX } from "@cutout/kernel/jsx";
import {
  isPrimitiveToken,
  tokenizeValue,
  XO_ARRAY_TOKEN_ID,
  XO_ATTRIBUTE_TOKEN_ID,
  XO_BOOLEAN_TOKEN_ID,
  XO_CHILDREN_LABEL,
  XO_ELEMENT_CLOSE_TOKEN_ID,
  XO_ELEMENT_OPEN_TOKEN_ID,
  XO_FUNCTION_TOKEN_ID,
  XO_IDENTIFIER_TOKEN_ID,
  XO_NULL_TOKEN_ID,
  XO_NUMBER_TOKEN_ID,
  XO_OBJECT_TOKEN_ID,
  XO_PROMISE_TOKEN_ID,
  XO_STRING_TOKEN_ID,
  XO_SYMBOL_TOKEN_ID,
  XO_TOKEN_TYPE_INDEX,
  XO_TOKEN_VALUE_INDEX,
  XO_UNDEFINED_TOKEN_ID,
  type XOAttributeToken,
  type XOElementToken,
  type XOIdentifierToken,
  type XONumberToken,
  type XOOutputToken,
  type XOPrimitiveToken,
} from "@cutout/kernel/jsx/token";
import {
  throwError,
  XO_DATA_MALFORMED_ERROR_CODE,
  XO_OPERATION_UNSUPPORTED_ERROR_CODE,
} from "@internal";
import {
  ELEMENT_STORE_PREFIX,
  ELEMENT_STORE_PREFIX__ATTRIBUTES,
  ELEMENT_STORE_PREFIX__CHILDREN,
  ELEMENT_STORE_PREFIX__PARENT,
  ELEMENT_STORE_PREFIX__TAGS,
  ROOT_ELEMENT_TOKEN,
} from "./constants.ts";
import { createIdentifierTokenFactory } from "./identifier.ts";
import type { Document } from "./types.ts";

/**
 * TBD
 * @param document
 * @param value
 * @returns {Document}
 */
export const prepend = (
  document: Document,
  value: XOJSX,
): Document => {
  const store = document.store[0],
    createElementID = createIdentifierTokenFactory(),
    ancestryStack = [ROOT_ELEMENT_TOKEN],
    descendantCounter = new Map<XOIdentifierToken, number>();

  let currentParent = ROOT_ELEMENT_TOKEN,
    currentElement = createElementID(),
    currentAttribute = null;
  for (const token of value[XO_TOKEN_VALUE_INDEX]()) {
    switch (token[XO_TOKEN_TYPE_INDEX]) {
      case XO_ELEMENT_OPEN_TOKEN_ID: {
        _storeElementTag(store, currentElement, token);
        _storeElementChild(
          store,
          currentParent,
          currentElement,
          tokenizeValue(descendantCounter.getOrInsert(currentParent, 0)),
        );

        ancestryStack.push(currentElement);

        _incrementMapKey(descendantCounter, currentParent);

        currentAttribute = null;
        break;
      }
      case XO_ATTRIBUTE_TOKEN_ID:
        if (token[XO_TOKEN_VALUE_INDEX] === XO_CHILDREN_LABEL) break;
        currentAttribute = token;
        break;
      case XO_ELEMENT_CLOSE_TOKEN_ID:
        ancestryStack.pop();
        currentElement = createElementID();
        currentParent = ancestryStack.at(-1)!;
        /* falls through */
      case XO_UNDEFINED_TOKEN_ID:
        currentAttribute = null;
        break;
      case XO_BOOLEAN_TOKEN_ID:
      case XO_STRING_TOKEN_ID:
      case XO_NUMBER_TOKEN_ID:
      case XO_SYMBOL_TOKEN_ID:
      case XO_ARRAY_TOKEN_ID:
      case XO_OBJECT_TOKEN_ID:
      case XO_NULL_TOKEN_ID:
        if (currentAttribute) {
          _storeElementAttribute(
            store,
            currentElement,
            currentAttribute,
            token,
          );

          currentAttribute = null;
          break;
        }

        if (!isPrimitiveToken(token)) {
          throwError(XO_OPERATION_UNSUPPORTED_ERROR_CODE);
        }

        _storeElementChild(
          store,
          currentParent,
          token as XOPrimitiveToken,
          tokenizeValue(descendantCounter.getOrInsert(currentParent, 0)),
        );

        _incrementMapKey(descendantCounter, currentParent);

        break;
      case XO_PROMISE_TOKEN_ID:
        throwError(XO_OPERATION_UNSUPPORTED_ERROR_CODE);
        /* falls through */
      case XO_FUNCTION_TOKEN_ID:
        throwError(XO_DATA_MALFORMED_ERROR_CODE);
    }
  }

  // TODO(#109): Subscribe to document selector
  document.channel.postMessage(Date.now());

  return document;
};

const _incrementMapKey = <T>(map: Map<T, number>, key: T) =>
  map.set(key, map.getOrInsert(key, 0) + 1);

const _storeElementTag = (
  [, write]: XOStore,
  elementID: XOIdentifierToken,
  elementTag: XOElementToken,
) => {
  write([
    ELEMENT_STORE_PREFIX,
    elementID,
    ELEMENT_STORE_PREFIX__TAGS,
    elementTag,
  ]);
  write([ELEMENT_STORE_PREFIX__TAGS, elementTag, elementID]);
};

const _storeElementAttribute = (
  [, write]: XOStore,
  elementID: XOIdentifierToken,
  attributeKey: XOAttributeToken,
  attributeValue: XOOutputToken,
) => {
  // ISSUE(#99): Unwrap raw arrays/objects into paths.
  if (!isPrimitiveToken(attributeValue)) {
    throwError(XO_OPERATION_UNSUPPORTED_ERROR_CODE);
  }

  write([
    ELEMENT_STORE_PREFIX,
    elementID,
    ELEMENT_STORE_PREFIX__ATTRIBUTES,
    attributeKey,
    attributeValue as XOPrimitiveToken,
  ]);

  // The attribute reverse lookup table require further processing
  // so the system can match them:

  // => The Store Selector is string-based, so too should the value be so we can match.
  let reverseLookupStrings = [String(attributeValue[XO_TOKEN_VALUE_INDEX])];

  // The class list is an implicit array; we must add each class separately.
  if (
    attributeKey[XO_TOKEN_VALUE_INDEX] === "class" &&
    attributeValue[XO_TOKEN_TYPE_INDEX] === XO_STRING_TOKEN_ID
  ) {
    reverseLookupStrings = attributeValue[XO_TOKEN_VALUE_INDEX].trim()
      .split(/\s+/);
  }

  for (const string of reverseLookupStrings) {
    write([
      ELEMENT_STORE_PREFIX__ATTRIBUTES,
      attributeKey,
      tokenizeValue(string),
      elementID,
    ]);
  }
};

const _storeElementChild = (
  [, write]: XOStore,
  elementID: XOIdentifierToken,
  child: XOIdentifierToken | XOPrimitiveToken,
  position: XONumberToken,
) => {
  if (child[XO_TOKEN_TYPE_INDEX] === XO_IDENTIFIER_TOKEN_ID) {
    write([
      ELEMENT_STORE_PREFIX,
      child,
      ELEMENT_STORE_PREFIX__PARENT,
      elementID,
      position,
    ]);
  }

  write([
    ELEMENT_STORE_PREFIX,
    elementID,
    ELEMENT_STORE_PREFIX__CHILDREN,
    position,
    child,
  ]);
};
