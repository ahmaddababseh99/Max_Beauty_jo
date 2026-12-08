"use client";

import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { useT } from "@/components/LocaleProvider";
import { Icon } from "../Icon";
import { FOLD_MORE, useChipFold } from "../useChipFold";

/**
 * A wrapping list of chips (the brand's sections, a category's sub-categories) that on phones (≤ 700px) shows two rows
 * and a "+N أقسام" chip that opens the rest in place (`useChipFold`; owner 2026-12-08). Wider screens show every chip.
 * `children` are the `<li>` chips, in order; `current` is the index of the one in the address (-1 for none).
 */
export function ChipFold({ id, current, guess = 5, className, children }: { id: string; current: number; guess?: number; className: string; children: ReactNode }) {
  const t = useT();
  const items = Children.toArray(children).filter(isValidElement) as ReactElement<Record<string, unknown>>[];
  const { setBox, setMore, open, hidden, n, toggle } = useChipFold({ count: items.length, current, guess });
  return (
    <ul id={id} ref={setBox} className={`${className} max-tab:[&>[data-fold]]:hidden`}>
      {items.map((li, i) => cloneElement(li, { "data-chip": "", "data-fold": hidden.has(i) ? "" : undefined }))}
      <li ref={setMore} className="tab:hidden flex-none" hidden={!open && n === 0}>
        <button type="button" className={FOLD_MORE} aria-expanded={open} aria-controls={id} onClick={toggle}>
          {open ? t.shop.fewerChips : t.shop.moreChips(n)}
          <Icon name="chev" className={`size-4 [transition:transform_0.2s] motion-reduce:transition-none ${open ? "[transform:rotate(180deg)]" : ""}`} />
        </button>
      </li>
    </ul>
  );
}
