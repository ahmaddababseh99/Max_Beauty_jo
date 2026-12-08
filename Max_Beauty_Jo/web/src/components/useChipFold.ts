"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

const PHONE = "(max-width: 700px)";
const NONE: ReadonlySet<number> = new Set();
const chipsIn = (box: HTMLElement | null) => [...(box?.querySelectorAll<HTMLElement>("[data-chip]") ?? [])];
// useLayoutEffect warns during server rendering; the measuring only runs in the browser
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Chip rows that on phones (≤ 700px) show two rows and a "+N أقسام" chip that opens the rest in place ("أقل" folds it
 * back). Owner 2026-12-08, option "1 + 2" of the demo, for the brand sections, the category pills and the homepage's
 * product tabs and brand chips: a sideways-scrolling row showed 2–3 of 8–13. Wider screens show every chip, as before.
 *
 * The component marks each chip with `data-chip`, gives it `data-fold` when `hidden` has its index (and the container
 * the class `max-tab:[&_[data-fold]]:hidden`), gives the container `ref={setBox}` and the "+N" chip `ref={setMore}` (`hidden` while
 * nothing is folded). The server render folds after `guess` chips; in the browser the chips are measured so exactly
 * two rows show (again on resize and when the web fonts load). The chip at `current` (the one in the address or
 * selected) is never folded.
 */
export function useChipFold({ count, current, guess = 5 }: { count: number; current: number; guess?: number }) {
  const box = useRef<HTMLElement | null>(null);
  const more = useRef<HTMLElement | null>(null);
  const [hidden, setHidden] = useState<Set<number>>(() => new Set([...Array(count).keys()].filter((i) => i >= guess && i !== current)));
  const [open, setOpen] = useState(false);
  const reveal = useRef<number | null>(null);
  const setBox = useCallback((el: HTMLElement | null) => { box.current = el; }, []);
  const setMore = useCallback((el: HTMLElement | null) => { more.current = el; }, []);

  // hide chips from the end (never the current one) until the "+N" chip sits on the second row
  const fit = useCallback(() => {
    const m = more.current;
    if (!box.current || !m || open || !matchMedia(PHONE).matches) return;
    const items = chipsIn(box.current);
    const top = (el: Element) => Math.round(el.getBoundingClientRect().top);
    items.forEach((el) => el.removeAttribute("data-fold"));
    m.hidden = true;
    const tops = [...new Set(items.map(top))].sort((a, b) => a - b);
    const next = new Set<number>();
    if (tops.length > 2) {
      m.hidden = false;
      const maxTop = tops[1] + 2;
      for (let i = items.length - 1; i >= 0 && top(m) > maxTop; i--) {
        if (i === current) continue;
        items[i].setAttribute("data-fold", "");
        next.add(i);
      }
    }
    m.hidden = next.size === 0; // what the render gives it
    setHidden((h) => (h.size === next.size && [...h].every((i) => next.has(i)) ? h : next));
  }, [open, current]);

  useIsoLayoutEffect(() => {
    fit();
    const el = box.current;
    if (!el) return;
    let w = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== w) {
        w = el.clientWidth;
        fit();
      }
    });
    ro.observe(el);
    let live = true;
    document.fonts?.ready.then(() => live && fit());
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [fit]);

  // after opening, keyboard focus goes to the first chip that was hidden
  useIsoLayoutEffect(() => {
    if (open && reveal.current != null) {
      const el = chipsIn(box.current)[reveal.current];
      (el?.matches("a, button") ? el : el?.querySelector<HTMLElement>("a, button"))?.focus();
    }
    reveal.current = null;
  }, [open]);

  const toggle = useCallback(() => {
    if (!open && hidden.size) reveal.current = Math.min(...hidden);
    setOpen(!open);
  }, [open, hidden]);

  return {
    /** ref callbacks: the container, and the "+N" chip */
    setBox,
    setMore,
    open,
    /** the folded chips' indexes (none while open) */
    hidden: open ? NONE : hidden,
    /** how many are folded (for the "+N" label) */
    n: hidden.size,
    toggle,
  };
}

/** The "+N أقسام" / "أقل" chip's look (dashed raspberry), shared by every folding row. */
export const FOLD_MORE =
  "inline-flex items-center gap-1.5 min-h-11 px-3.5 rounded-[999px] border border-dashed border-acc bg-blush2 text-acc font-body text-[13.5px] font-semibold leading-[1.4] whitespace-nowrap cursor-pointer";
