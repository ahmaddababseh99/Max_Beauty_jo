"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import Link from "@/components/Link";
import { useT } from "@/components/LocaleProvider";
import type { MenuColumn } from "@/lib/mappers";
import { Icon } from "./Icon";
import { Sparkle } from "./newhome/Sparkle";

const WIDE = "(min-width: 901px)";
const onWideChange = (cb: () => void) => {
  const m = matchMedia(WIDE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
/** desktop layout (rail + panel) or the phone drawer (accordion); the server renders the desktop one */
const useWide = () => useSyncExternalStore(onWideChange, () => matchMedia(WIDE).matches, () => true);

/* Styling (Tailwind utilities). The panel's position / show / hide is SiteHeader's.
   Desktop: one grid, the category buttons in column 1 (one row each, then "كل المنتجات"), the open category's panel in
   column 2 spanning every row. Each item is `display: contents`, so a button and its panel stay together in the reading
   and Tab order. The last row is flexible: when a panel is taller than the rail, it takes the extra height (the button
   rows keep their own). Phones and tablets (≤ 900px, the drawer): an accordion, all closed at first.
   `[display:grid]` rather than `grid`: the shared `.grid` class (globals.css) would add its columns and gap.
   Radii are `not-focus-visible:`: the site's :focus-visible ring (6px corners) used to win over them, and still does. */

// rail: a category = name + product count; the open one is filled, with an accent bar and an arrow to its panel
const TAB =
  "col-[1] row-[var(--row)] relative flex items-center gap-2.5 w-full min-h-[50px] m-0 py-1.5 ps-4 pe-3 [border:0] not-focus-visible:rounded-[14px] text-[15.5px] leading-[1.45] text-start cursor-pointer [transition:background_0.15s,color_0.15s] max-tab-l:min-h-12 max-tab-l:px-1 max-tab-l:not-focus-visible:rounded-none motion-reduce:transition-none";
const TAB_OFF = "bg-transparent text-ink font-medium can-hover:hover:bg-blush2";
const TAB_ON =
  "bg-blush text-acc font-semibold max-tab-l:bg-transparent before:content-[''] before:absolute before:inset-y-3 before:inset-s-0 before:w-[3px] before:rounded-[3px] before:bg-acc max-tab-l:before:hidden";
const TAB_ICO = "size-4 [transform:rotate(var(--fwd))] [transition:opacity_0.15s,transform_0.2s] max-tab-l:opacity-100 motion-reduce:transition-none";

/**
 * "تسوّق الآن" (redesign 2026-12-06, owner's request: no images, never A–Z): the categories tree in Strapi's order as
 * a category explorer. Desktop: the top-level categories in a rail (name + product count); pointing at one (after a
 * short pause, so crossing others on the way to the panel doesn't switch), or clicking it, shows its sub-categories
 * beside it as tiles (name + count, "قريباً" while empty) under "تسوّق كل …". The first category is open on arrival.
 * Phones (the drawer): the same buttons as an accordion, all closed at first. Each category button is a disclosure
 * (aria-expanded) with its panel right after it, so Tab goes from a category into its sub-categories; ↑ / ↓ move
 * between the categories.
 */
export function CategoriesMenu({ id, className, columns }: { id: string; className: string; columns: MenuColumn[] }) {
  const t = useT();
  const wide = useWide();
  const [picked, setPicked] = useState<number | null>(null);
  // -1: closed on purpose (phones); with nothing picked, desktop shows the first category and phones none
  const open = picked !== null && picked >= 0 ? picked : wide ? 0 : null;
  const timer = useRef<number | undefined>(undefined);
  const want = useRef<number | null>(null);
  const box = useRef<HTMLDivElement>(null);

  // started by the mouse really moving over a category (pointermove, not pointerenter): when the menu scrolls under a
  // resting mouse, the categories sliding beneath it must not switch the panel the customer is reading
  const hoverIn = (k: number) => {
    if (want.current === k) return;
    want.current = k;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPicked(k), 110);
  };
  const hoverOut = () => {
    want.current = null;
    window.clearTimeout(timer.current);
  };
  const onKey = (e: React.KeyboardEvent<HTMLButtonElement>, k: number) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const tabs = box.current?.querySelectorAll<HTMLButtonElement>(":scope > div > button[aria-expanded]");
    if (!tabs?.length) return;
    tabs[(k + (e.key === "ArrowDown" ? 1 : -1) + tabs.length) % tabs.length].focus();
  };

  return (
    <div id={id} className={className}>
      <div
        ref={box}
        className="[display:grid] grid-cols-[270px_minmax(0,1fr)] grid-rows-[repeat(var(--n),auto)_1fr] gap-x-[22px] [align-items:start] max-lap:grid-cols-[236px_minmax(0,1fr)] max-lap:gap-x-4 max-tab-l:block"
        role="group" aria-label={t.catMenu.label} style={{ "--n": columns.length + 1 } as React.CSSProperties}>
        {columns.map((c, k) => {
          const on = open === k;
          const pid = `${id.replace("mega", "cm")}-${k}`;
          return (
            <div key={k} className="contents max-tab-l:block max-tab-l:[border-bottom:1px_solid_var(--line)]" style={{ "--row": k + 1 } as React.CSSProperties}>
              <button
                type="button"
                className={`${TAB} ${on ? TAB_ON : TAB_OFF}`}
                aria-expanded={on}
                aria-controls={pid}
                onPointerMove={(e) => e.pointerType === "mouse" && wide && hoverIn(k)}
                onPointerLeave={hoverOut}
                onClick={() => setPicked(wide || !on ? k : -1)}
                onKeyDown={(e) => onKey(e, k)}
              >
                <span className="flex-1 min-w-0">{c.title}</span>
                {c.count ? (
                  <small className={`text-[12.5px] tabular-nums ${on ? "text-[color-mix(in_srgb,var(--acc)_75%,var(--ink))]" : "text-mut"}`}>{c.count}</small>
                ) : null}
                <Icon name="chev" className={`${TAB_ICO} ${on ? "opacity-100 max-tab-l:[transform:rotate(180deg)]" : "opacity-0 max-tab-l:[transform:none]"}`} />
              </button>
              {/* the open category's panel */}
              <div
                id={pid}
                className="col-[2] row-[1/-1] self-stretch relative isolate overflow-hidden flex flex-col pt-[22px] px-6 pb-6 rounded-[20px] bg-[linear-gradient(160deg,var(--blush2),color-mix(in_srgb,var(--blush2)_40%,var(--card)))] [border:1px_solid_var(--line)] animate-[categoriesMenu-panelIn_0.2s_ease-out] [&[hidden]]:hidden max-tab-l:mb-3 max-tab-l:p-3 max-tab-l:rounded-[14px] max-tab-l:animate-none motion-reduce:animate-none"
                hidden={!on}
                onPointerEnter={hoverOut}
              >
                {/* the logo's sparkle, faint, in the panel's far corner (behind the tiles) */}
                <Sparkle className="absolute -z-1 inset-be-[18px] inset-e-[22px] w-24 h-auto text-acc opacity-10 pointer-events-none max-tab-l:hidden" />
                <div className="flex items-center justify-between gap-y-3 gap-x-5 flex-wrap pb-4 mb-[18px] [border-bottom:1px_solid_var(--line)] max-tab-l:p-0 max-tab-l:mb-2.5 max-tab-l:[border:0]">
                  {/* phones: hidden, the button above already names it */}
                  <div className="max-tab-l:hidden">
                    <p className="m-0 font-head text-[22px] font-semibold leading-[1.35] text-ink">{c.title}</p>
                    <p className="mt-0.5 mx-0 mb-0 text-mut text-[14px]">
                      {[c.count ? t.catMenu.count(c.count) : null, c.links.length ? t.catMenu.subs(c.links.length) : null].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  {c.href && (
                    <Link
                      className="inline-flex items-center gap-1.5 min-h-11 py-0 px-[18px] not-focus-visible:rounded-[999px] bg-acc text-acc-ink text-[14.5px] font-semibold no-underline whitespace-nowrap [transition:filter_0.15s] hover:[filter:brightness(1.08)] max-tab-l:w-full max-tab-l:justify-center"
                      href={c.href}
                    >
                      {t.catMenu.all(c.title ?? "")}
                      <Icon name="chev" className="size-4 [transform:rotate(var(--fwd))]" />
                    </Link>
                  )}
                </div>
                {c.links.length > 0 && (
                  // sub-categories: tiles in Strapi's order
                  <ul className="list-none m-0 p-0 [display:grid] grid-cols-[repeat(3,minmax(0,1fr))] gap-2.5 max-lap:grid-cols-[repeat(2,minmax(0,1fr))] max-tab-l:grid-cols-[1fr_1fr] max-tab-l:gap-2">
                    {c.links.map((l, j) => (
                      <li key={j} className="flex">
                        <Link
                          className="group/tile flex-1 flex items-center gap-3 min-h-16 py-2.5 ps-4 pe-3 not-focus-visible:rounded-[14px] bg-card [border:1px_solid_var(--line)] text-ink no-underline [transition:border-color_0.15s,box-shadow_0.15s,transform_0.15s] can-hover:hover:[border-color:color-mix(in_srgb,var(--acc)_40%,var(--line))] can-hover:hover:[box-shadow:0_10px_22px_-14px_rgba(43,20,38,0.4)] can-hover:hover:[transform:translateY(-1px)] max-tab-l:min-h-14 max-tab-l:py-2 max-tab-l:px-2.5 motion-reduce:transition-none"
                          href={l.href}
                        >
                          <span className="flex-1 min-w-0 flex flex-col">
                            <b className="text-[15px] font-semibold leading-[1.45] max-tab-l:text-[14px]">{l.label}</b>
                            {l.count ? (
                              <small className="text-mut text-[13px] leading-[1.5] max-tab-l:text-[12px]">{t.catMenu.count(l.count)}</small>
                            ) : (
                              <small className="text-mut text-[12px] leading-[1.5] self-start mt-0.5 py-0 px-2 rounded-[999px] bg-tile">{t.catMenu.soon}</small>
                            )}
                          </span>
                          <span
                            className="[display:grid] place-items-center flex-none size-[30px] rounded-[50%] bg-blush2 text-acc [transition:background_0.15s,color_0.15s] can-hover:group-hover/tile:bg-acc can-hover:group-hover/tile:text-acc-ink max-tab-l:hidden"
                            aria-hidden="true"
                          >
                            <Icon name="chev" className="size-[15px] [transform:rotate(var(--fwd))]" />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          );
        })}
        <Link
          className="group/all col-[1] row-[var(--row)] [align-self:start] flex items-center justify-between gap-2 min-h-12 mt-2 ps-4 pe-3 [border-top:1px_solid_var(--line)] text-acc font-semibold text-[15px] no-underline max-tab-l:mt-1 max-tab-l:[border-top:0] max-tab-l:px-1"
          href="/shop"
          style={{ "--row": columns.length + 1 } as React.CSSProperties}
        >
          {t.catMenu.everything}
          <Icon
            name="chev"
            className="size-4 [transform:rotate(var(--fwd))] [transition:translate_0.2s] can-hover:group-hover/all:[translate:calc(3px_*_var(--x-fwd))_0] motion-reduce:transition-none"
          />
        </Link>
      </div>
    </div>
  );
}
