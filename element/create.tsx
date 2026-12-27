/// <reference lib="dom" />

import type { XOJSX } from "@cutout/kernel/jsx";
import {
  tokenizeValue,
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
  XO_STRING_TOKEN_ID,
  XO_SYMBOL_TOKEN_ID,
  XO_UNDEFINED_TOKEN_ID,
} from "@cutout/kernel/jsx/token";
import type { XOSelector } from "@cutout/kernel/selector";

import type { Element, Options } from "./types.ts";

type RenderState = [
  pointers: [element?: HTMLElement, attribute?: string],
  root: ShadowRoot,
  stack: HTMLElement[],
];

type InteractionState = [
  focus: boolean,
  popover: boolean,
  scroll?: [left: number, top: number],
];

/**
 * TODO
 * @param render
 * @param {Options} options
 * @returns
 */
export const create = (
  render: (attributes: Record<string, unknown>) => XOJSX,
  { tagName: _tagName, document: documents = [], stylesheet = [] }: Options =
    {},
): Element<Record<string, unknown>> => {
  const tagName = _tagName ??
    `xo-${
      crypto.subtle.digest("SHA-1", new TextEncoder().encode(render.toString()))
    }`;

  customElements.define(
    tagName,
    class extends HTMLElement {
      #rendering = false;
      #controller = new AbortController();
      #observer = new MutationObserver(this.#render);

      connectedCallback() {
        this.#observer.observe(this, {
          attributes: true,
          attributeOldValue: true,
        });

        // TODO (#109): subscribe to document selector
        for (const { channel } of documents) {
          channel.addEventListener("message", this.#render, {
            signal: this.#controller.signal,
          });
        }

        this.#render();
      }

      disconnectedCallback() {
        this.#controller.abort();
        this.#observer.disconnect();
      }

      get #attributeObject() {
        const result: Record<string, unknown> = {};

        for (const { name, value } of this.attributes) {
          result[name] = value;
        }

        return result;
      }

      #render() {
        if (this.#rendering) return;

        requestAnimationFrame(() => {
          this.#rendering = true;

          const root = this.attachShadow({ mode: "open" });

          root.adoptedStyleSheets = stylesheet;

          const state: RenderState = [[], root, []];

          for (const [type, value] of render(this.#attributeObject)[1]()) {
            switch (type) {
              case XO_ELEMENT_OPEN_TOKEN_ID:
                _openElement(state, value);
                break;
              case XO_ELEMENT_CLOSE_TOKEN_ID:
                _closeElement(state);
                break;
              case XO_ATTRIBUTE_TOKEN_ID:
                _targetAttribute(state, value);
                break;
              case XO_NUMBER_TOKEN_ID:
              case XO_STRING_TOKEN_ID:
              case XO_BOOLEAN_TOKEN_ID:
                _handlePrimitive(state, value);
                break;
              case XO_OBJECT_TOKEN_ID:
              case XO_ARRAY_TOKEN_ID:
                _handleObject(state, value);
                break;
              case XO_FUNCTION_TOKEN_ID:
                _addEventListener(
                  state,
                  (event: Event) => (value as EventListener)(event),
                  { signal: this.#controller.signal },
                );
                break;
              case XO_SYMBOL_TOKEN_ID:
              case XO_NULL_TOKEN_ID:
              case XO_UNDEFINED_TOKEN_ID:
              default:
                break;
            }
          }

          root.appendChild(root.cloneNode(true));

          _applyInteractionStates(root, _getInteractionStates(root));

          this.#rendering = false;
        });
      }
    },
  );

  const _ = { tagName };
  return (attributes) => (
    <_.tagName {...attributes}>
      <template shadowrootmode="open">{render(attributes)}</template>
    </_.tagName>
  );
};

// Cognitive convenience methods: rendering

const ELEMENT_POINTER = 0, ATTRIBUTE_POINTER = 1;

function _openElement(
  [pointers, root, stack]: RenderState,
  value: string,
) {
  if (value === XO_FRAGMENT_LABEL) return;

  const previous = pointers[ELEMENT_POINTER] ?? root;

  pointers[ELEMENT_POINTER] = globalThis.document.createElement(value);

  stack.push(pointers[ELEMENT_POINTER]);
  previous.appendChild(pointers[ELEMENT_POINTER]);
}

function _closeElement(
  [pointers, , stack]: RenderState,
) {
  stack.pop();
  pointers[ELEMENT_POINTER] = stack.at(-1);
}

function _targetAttribute([pointers]: RenderState, value: string) {
  if (value === XO_CHILDREN_LABEL) {
    return pointers[ATTRIBUTE_POINTER] = undefined;
  }

  pointers[ATTRIBUTE_POINTER] = value;
}

function _handlePrimitive(
  state: RenderState,
  value: string | number | boolean,
) {
  const [pointers] = state;

  if (pointers[ATTRIBUTE_POINTER]) {
    return pointers[ELEMENT_POINTER]?.setAttribute(
      pointers[ATTRIBUTE_POINTER],
      typeof value === "boolean" && value ? "" : String(value),
    );
  }

  _appendTextNode(state, value);
}

function _handleObject(state: RenderState, value: object) {
  const [pointers] = state;

  if (!pointers[ELEMENT_POINTER]) return;

  // "style", "dataset" and "classlist" are
  // the only (?) valid HTML object properties that are not
  // implicitly representable by JSX.
  switch (pointers[ATTRIBUTE_POINTER]) {
    case "style": {
      const style = value as CSSStyleDeclaration;
      for (let i = 0; i < style.length; i++) {
        pointers[ELEMENT_POINTER].style.setProperty(
          style[i],
          style.getPropertyValue(style[i]),
          style.getPropertyPriority(style[i]),
        );
      }
      return;
    }
    case "dataset": {
      for (const key in value) {
        pointers[ELEMENT_POINTER].dataset[key] = (value as DOMStringMap)[key];
      }
      return;
    }
    case "classlist": {
      (value as DOMTokenList).forEach((token) => {
        pointers[ELEMENT_POINTER]?.classList.add(token);
      });
      return;
    }
    default:
      _appendTextNode(state, value);
  }
}

function _appendTextNode([[element]]: RenderState, value: unknown) {
  if (!element) return;

  element.appendChild(
    globalThis.document.createTextNode(
      typeof value === "object" ? JSON.stringify(value) : String(value),
    ),
  );
}

function _addEventListener(
  [[element, attribute]]: RenderState,
  value: EventListener,
  options?: AddEventListenerOptions,
) {
  if (!element || !attribute) return;

  element.addEventListener(attribute.replace(/^on/, ""), value, options);
}

// Cognitive convenience methods: Interaction States

function _getInteractionStates(
  root: ShadowRoot,
): [string, InteractionState][] {
  const selectorStates: [string, InteractionState][] = [];
  const elementStack: [element: HTMLElement, index: number][] = [];

  for (let n = 0; n < root.childNodes.length; n++) {
    elementStack.push([root.childNodes[n] as HTMLElement, n]);
  }

  const selectorStack = [];
  while (elementStack.length) {
    const [currentElement] = elementStack.pop()!;

    selectorStack.push(_getBestSelector(currentElement));

    if (currentElement.childNodes.length) {
      for (let n = 0; n < currentElement.childNodes.length; n++) {
        elementStack.push([currentElement.childNodes[n] as HTMLElement, n]);
      }

      continue;
    }

    const state: InteractionState = [
      document.activeElement === currentElement,
      currentElement?.matches(":popover-open"),
      [currentElement.scrollTop, currentElement.scrollLeft],
    ];

    if (
      state.some((value) =>
        Array.isArray(value) ? value.some((coord) => coord) : value
      )
    ) {
      selectorStates.push([selectorStack.join(" > "), state]);
    }

    selectorStack.pop();
  }

  return selectorStates;
}

const _applyInteractionStates = (
  root: ShadowRoot,
  selectorStates: [string, InteractionState][],
) => {
  for (const [selector, [focus, popover, [left, top] = []]] of selectorStates) {
    const element = root.querySelector(selector) as HTMLElement;

    if (!element) continue;
    if (focus) element.focus();
    if (left || top) element.scrollBy({ left, top });
    if (popover) element.showPopover();
    else element.hidePopover();
  }
};

const _getBestSelector = (element: HTMLElement): XOSelector => {
  const { id, tagName } = element,
    keyValue = element.getAttribute("key"),
    attribute = id || keyValue;

  return Object.assign([
    [XO_ELEMENT_OPEN_TOKEN_ID, tagName],
    attribute
      ? [[
        [XO_ATTRIBUTE_TOKEN_ID, attribute === id ? "id" : "key"],
        tokenizeValue(attribute),
      ]]
      : undefined,
  ], {
    toString() {
      return tagName + attribute
        ? attribute === id ? `#${id}` : `["key"=${keyValue}]`
        : undefined;
    },
  }) as XOSelector;
};
