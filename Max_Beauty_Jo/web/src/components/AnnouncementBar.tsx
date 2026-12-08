"use client";

import { useT } from "@/components/LocaleProvider";
import { useEffect, useState } from "react";
import type { Announcement } from "@/lib/mappers";
import { Icon } from "./Icon";

const ROTATE_MS = 3000;

/* Colours from the approved demo (.ann). The ‹ › buttons: 32px, with a 44px tap area around them (::before,
   2026-12-08); the chevron points down, so in RTL the previous one sits on the right and points right. Their round
   corners give way to the site's :focus-visible ring (6px), as before the move to Tailwind. */
const CTL =
  "relative [display:grid] place-items-center flex-none size-8 p-0 [border:0] not-focus-visible:rounded-[50%] bg-transparent text-inherit cursor-pointer transition-[background] duration-150 before:content-[''] before:absolute before:-inset-1.5 before:rounded-[50%] hover:bg-[rgba(255,255,255,0.12)] focus-visible:[outline:2px_solid_#f6e7ee] focus-visible:outline-offset-1 [&_.ico]:size-4";
// all slides share one grid cell, so the bar keeps the height of the tallest
const ITEM =
  "[grid-area:1/1] flex items-center justify-center gap-1.5 py-2 text-center [&_.ico]:size-4 [&_.ico]:flex-none motion-reduce:[transition:none] motion-reduce:[transform:none]";
const ITEM_ON = "opacity-100 visible [transform:none] [transition:opacity_0.3s_ease-out,transform_0.3s_ease-out]";
const ITEM_OFF =
  "opacity-0 invisible [transform:translateY(4px)] [transition:opacity_0.3s_ease-out,transform_0.3s_ease-out,visibility_0s_0.3s]";

/**
 * Top bar: one announcement at a time with ‹ › arrows (layout after beautyboxjo.com).
 * It rotates on its own every 3 s (owner's request 2026-12-06, which also removed the pause button); rotation
 * stops while the pointer or focus is on the bar, so a message can be read, and never starts for visitors who
 * prefer reduced motion. A single announcement is static.
 */
export function AnnouncementBar({ items }: { items: Announcement[] }) {
  const t = useT();
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false); // pointer or focus on the bar
  const [reduced, setReduced] = useState(false);
  const many = items.length > 1;
  const rotating = many && !hold && !reduced;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const timer = setInterval(() => setI((n) => (n + 1) % items.length), ROTATE_MS);
    return () => clearInterval(timer);
  }, [rotating, items.length]);

  if (!items.length) return null;
  const go = (step: number) => setI((n) => (n + step + items.length) % items.length);

  return (
    <section
      // it scrolls away; only the header below it is sticky
      className="bg-plum text-[#f6e7ee] text-[13.5px] max-tab-xs:text-[12.5px]"
      aria-label={t.a11y.announcements}
      aria-roledescription={many ? "carousel" : undefined}
      onPointerEnter={() => setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setHold(false)}
    >
      <div className="wrap relative flex items-center justify-center gap-2 min-h-10">
        {many && (
          <button type="button" className={`${CTL} [&_.ico]:[transform:rotate(calc(-1_*_var(--fwd)))]`} aria-label={t.a11y.annPrev} onClick={() => go(-1)}>
            <Icon name="chev" />
          </button>
        )}
        {/* announced politely only while it isn't changing by itself */}
        <ul className="relative [display:grid] flex-[0_1_640px] min-w-0 m-0 p-0 list-none" aria-live={rotating ? "off" : "polite"}>
          {items.map((a, k) => (
            <li key={k} className={`${ITEM} ${k === i ? ITEM_ON : ITEM_OFF}`} aria-hidden={k !== i}>
              {a.icon && <Icon name={a.icon} />}
              {a.text}
            </li>
          ))}
        </ul>
        {many && (
          <button type="button" className={`${CTL} [&_.ico]:[transform:rotate(var(--fwd))]`} aria-label={t.a11y.annNext} onClick={() => go(1)}>
            <Icon name="chev" />
          </button>
        )}
      </div>
    </section>
  );
}
