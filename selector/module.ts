export type {
  AttributeOperator as XOAttributeSelectorOperator,
  AttributeSelector as XOAttributeSelector,
  Combinator as XOSelectorCombinator,
  Selector as XOSelector,
} from "./types.ts";

export {
  ATTRIBUTE_OPERATORS as XO_SELECTOR_ATTRIBUTE_OPERATORS,
  COMBINATORS as XO_SELECTOR_COMBINATORS,
} from "./constants.ts";

export { create as createSelector } from "./create.ts";
