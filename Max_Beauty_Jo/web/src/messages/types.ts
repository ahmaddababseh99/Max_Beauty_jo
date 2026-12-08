import type { ar } from "./ar";

/** The shape of a messages file: ar.ts's keys, with every text widened to string. */
type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Widen<R>
    : { readonly [K in keyof T]: Widen<T[K]> };

export type Messages = Widen<typeof ar>;
