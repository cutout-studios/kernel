import {
  XO_ARRAY_TOKEN_ID,
  XO_ATTRIBUTE_TOKEN_ID,
  XO_BOOLEAN_TOKEN_ID,
  XO_CHILDREN_LABEL,
  XO_ELEMENT_CLOSE_TOKEN_ID,
  XO_ELEMENT_OPEN_TOKEN_ID,
  XO_FRAGMENT_LABEL,
  XO_FUNCTION_TOKEN_ID,
  XO_NULL_TOKEN_ID,
  XO_NUMBER_TOKEN_ID,
  XO_OBJECT_TOKEN_ID,
  XO_PROMISE_TOKEN_ID,
  XO_STRING_TOKEN_ID,
  XO_SYMBOL_TOKEN_ID,
  XO_UNDEFINED_TOKEN_ID,
} from "@cutout/kernel/jsx/token";

import type { Transform } from "./types.ts";

/**
 * A spartan projection that attempts to provide an as-close-to-the-source as possible text representation of the provided JSX.
 *
 * > [!NOTE]
 * > The result is raw - not escaped, nor processed in any intelligent way. Do NOT consume it insecurely.
 *
 * @param JSX The JSX IR to project.
 * @returns The raw JSX text.
 *
 * @example
 * ```tsx
 * rawText(<div></div>); // => "<div></div>"
 * ```
 */
export const rawText: Transform<string> = (jsx): string => {
  const state: _FormatState = {
    result: "",
    context: {
      property: false,
      fragment: false,
    },
  };

  for (const [type, value] of jsx[1]()) {
    switch (type) {
      case XO_ELEMENT_OPEN_TOKEN_ID:
        _openElement(state, value);
        break;
      case XO_ELEMENT_CLOSE_TOKEN_ID:
        _closeElement(state, value);
        break;
      case XO_ATTRIBUTE_TOKEN_ID:
        _addAttribute(state, value);
        break;
      case XO_STRING_TOKEN_ID:
      case XO_SYMBOL_TOKEN_ID:
      case XO_FUNCTION_TOKEN_ID:
      case XO_OBJECT_TOKEN_ID:
      case XO_ARRAY_TOKEN_ID:
      case XO_BOOLEAN_TOKEN_ID:
      case XO_NUMBER_TOKEN_ID:
        _addAttributeValue(state, value);
        break;
      case XO_NULL_TOKEN_ID:
      case XO_UNDEFINED_TOKEN_ID:
      case XO_PROMISE_TOKEN_ID:
      default:
        break;
    }
  }

  return state.result;
};

type _FormatState = {
  result: string;
  context: {
    property: boolean;
    fragment: boolean;
  };
};

// Cognitive convenience methods
function _openElement(
  state: _FormatState,
  value: string,
) {
  if (value === XO_FRAGMENT_LABEL) {
    return state.context.fragment = true;
  }

  state.result += `<${value}`;
  state.context.fragment = false;
  state.context.property = true;
}

function _closeElement(
  state: _FormatState,
  value: string,
) {
  if (value === XO_FRAGMENT_LABEL) {
    return state.context.fragment = false;
  }

  if (state.context.property) {
    state.result += ">";
    state.context.property = false;
  }

  state.result += `</${value}>`;
}

function _addAttribute(
  state: _FormatState,
  value: string,
) {
  if (state.context.fragment) return;

  if (value === XO_CHILDREN_LABEL) {
    state.result += ">";
    return state.context.property = false;
  }

  state.result += ` ${value}=`;
  state.context.property = true;
}

function _addAttributeValue(state: _FormatState, value: unknown) {
  value = String(value);

  if (state.context.property) {
    return state.result += `"${value}"`;
  }

  state.result += value;
}
