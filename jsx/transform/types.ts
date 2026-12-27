import type { XOJSX } from "@cutout/kernel/jsx";
import type { AnyShape, EmptyShape } from "@internal";

/**
 * A "transform" is a function used to cast JSX to a different format.
 */
export type Transform<T = unknown, O extends AnyShape = EmptyShape> = (
  jsx: XOJSX,
  options?: O,
) => T;
