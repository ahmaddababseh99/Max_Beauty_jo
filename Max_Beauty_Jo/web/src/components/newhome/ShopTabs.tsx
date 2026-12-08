"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Link from "@/components/Link";
import { useLocale, useT } from "@/components/LocaleProvider";
import type { MenuLink, ProductCardVM } from "@/lib/mappers";
import { Icon } from "../Icon";
import { ProductCard } from "../ProductCard";
import { FOLD_MORE, useChipFold } from "../useChipFold";

export interface ShopTab {
  /** null = every category */
  slug: string | null;
  name: string;
  products: ProductCardVM[];
}

// useLayoutEffect warns during server rendering; the indicator only needs it in the browser
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

// the "see all" link: its arrow points forward and dips on hover
const MORE =
  "inline-flex items-center gap-1.5 min-h-11 text-acc font-semibold no-underline whitespace-nowrap " +
  "[&_.ico]:size-4.5 [&_.ico]:[transform:rotate(var(--fwd))] [&_.ico]:[transition:transform_0.25s] hover:[&_.ico]:[transform:rotate(var(--fwd))_translateY(3px)]";

/**
 * /new-home product rail (home.product-rail) as a tabbed window: the rail's products, then one tab per top-level
 * category with that category's products in the same order. A pill slides under the chosen tab; the cards rise in one
 * after another when the tab changes (not on page load). Tabs follow the WAI-ARIA pattern: arrow keys, Home and End.
 * No delivery line on these cards (2026-12-08: the announcement bar and the hero already say it; on every card it was
 * clutter); a sold-out product still says so.
 */
export function ShopTabs({ title, subtitle, more, tabs }: {
  title: string;
  subtitle: string | null;
  more: MenuLink;
  tabs: ShopTab[];
}) {
  const t = useT();
  const rtl = useLocale() === "ar";
  const id = useId();
  const [active, setActive] = useState(0);
  const [changed, setChanged] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  // phones (≤ 700px, owner 2026-12-08): the tabs wrap into two rows of chips with "+N أقسام" for the rest, in place of
  // the sideways-scrolling track (2–3 of 8 showed); the pill is not used there, the chosen chip fills itself
  const { setBox, setMore, open, hidden, n, toggle } = useChipFold({ count: tabs.length, current: active, guess: 4 });

  const measure = useCallback(() => {
    const b = btns.current[active];
    if (b) setPill({ x: b.offsetLeft, w: b.offsetWidth });
  }, [active]);

  useIsoLayoutEffect(measure, [measure]);
  // measure again when the row or any tab changes size: the web fonts arrive after the first paint and change the
  // tabs' widths without resizing the row, which left the pill beside "الكل" (2026-12-08)
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const b of btns.current) if (b) ro.observe(b);
    let live = true;
    document.fonts?.ready.then(() => live && measure());
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [measure]);

  const pick = (i: number, focus = false) => {
    setActive(i);
    setChanged(true);
    const b = btns.current[i];
    if (focus) b?.focus();
    b?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  };

  const onKey = (e: React.KeyboardEvent) => {
    const n = tabs.length;
    const next = rtl ? "ArrowLeft" : "ArrowRight";
    const prev = rtl ? "ArrowRight" : "ArrowLeft";
    let i: number | null = null;
    if (e.key === next) i = (active + 1) % n;
    else if (e.key === prev) i = (active - 1 + n) % n;
    else if (e.key === "Home") i = 0;
    else if (e.key === "End") i = n - 1;
    if (i === null) return;
    e.preventDefault();
    pick(i, true);
  };

  const tab = tabs[active] ?? tabs[0];
  const link = tab.slug ? { href: `/categories/${tab.slug}`, label: t.brands.shopCategory(tab.name) } : more;

  return (
    <section className="band" aria-labelledby={`${id}-h`}>
      <div className="wrap">
        <div className="flex [align-items:end] justify-between gap-[12px_20px] flex-wrap mb-5 reveal">
          <div>
            <h2 id={`${id}-h`}>{title}</h2>
            {subtitle && <p className="m-[6px_0_0] text-mut max-w-[40em]">{subtitle}</p>}
          </div>
          <Link className={MORE} href={link.href}>
            {link.label}
            <span className="inline-grid" aria-hidden="true"><Icon name="chev" /></span>
          </Link>
        </div>

        {tabs.length > 1 && (
          <div ref={setBox} className="mb-6 reveal max-tab:flex max-tab:flex-wrap max-tab:gap-2 max-tab:[&_[data-fold]]:hidden">
            <div
              id={`${id}-tl`}
              className="relative flex gap-1 p-[5px] w-max max-w-full overflow-x-auto [scrollbar-width:none] overscroll-x-contain rounded-[999px] bg-tile border border-line [&::-webkit-scrollbar]:hidden max-tab:contents"
              role="tablist"
              aria-label={t.newHome.tabsLabel}
              ref={list}
              onKeyDown={onKey}
            >
              {/* slides with left / width: one small absolutely placed element, so no page reflow */}
              {pill && (
                <span
                  className="absolute top-[5px] bottom-[5px] max-tab:hidden rounded-[999px] bg-acc shadow-[0_8px_18px_-8px_color-mix(in_srgb,var(--acc)_75%,transparent)] [transition:left_0.42s_cubic-bezier(0.2,0.8,0.2,1),width_0.42s_cubic-bezier(0.2,0.8,0.2,1)]"
                  style={{ left: pill.x, width: pill.w }}
                  aria-hidden="true"
                />
              )}
              {tabs.map((x, i) => (
                <button
                  key={x.slug ?? "all"}
                  ref={(el) => { btns.current[i] = el; }}
                  type="button"
                  role="tab"
                  id={`${id}-t${i}`}
                  aria-selected={i === active}
                  aria-controls={`${id}-p`}
                  tabIndex={i === active ? 0 : -1}
                  data-chip=""
                  data-fold={hidden.has(i) ? "" : undefined}
                  // until the pill is measured, the chosen tab fills itself
                  className={`relative z-1 flex-none min-h-11 p-[0_18px] [border:0] rounded-[999px] ${i === active && !pill ? "bg-acc" : "bg-transparent"} text-ink text-[15px] font-medium whitespace-nowrap [transition:color_0.3s] hover:text-acc aria-selected:text-acc-ink focus-visible:[outline:3px_solid_var(--ink)] focus-visible:[outline-offset:-3px] max-tab-s:p-[0_14px] max-tab-s:text-[14.5px] max-tab:border ${i === active ? "max-tab:bg-acc max-tab:border-acc" : "max-tab:bg-card max-tab:border-line"}`}
                  onClick={() => pick(i)}
                >
                  {x.name}
                </button>
              ))}
            </div>
            <button
              ref={setMore}
              type="button"
              className={`${FOLD_MORE} tab:hidden [&[hidden]]:hidden`}
              hidden={!open && n === 0}
              aria-expanded={open}
              aria-controls={`${id}-tl`}
              onClick={toggle}
            >
              {open ? t.shop.fewerChips : t.shop.moreChips(n)}
              <Icon name="chev" className={`size-4 [transition:transform_0.2s] motion-reduce:transition-none ${open ? "[transform:rotate(180deg)]" : ""}`} />
            </button>
          </div>
        )}

        <div id={`${id}-p`} role={tabs.length > 1 ? "tabpanel" : undefined} aria-labelledby={tabs.length > 1 ? `${id}-t${active}` : undefined}>
          {/* the card's brand link is 22px tall: 6px more tap area above and below, nothing moves (2026-12-08) */}
          <ul
            className="list-none m-0 p-0 [display:grid] grid-cols-[repeat(4,minmax(0,1fr))] gap-4.5 max-lap-s:grid-cols-[repeat(3,minmax(0,1fr))] max-tab-s:grid-cols-[repeat(2,minmax(0,1fr))] max-tab-s:gap-2.5 [&_a[href*='/brands/']]:py-1.5 [&_a[href*='/brands/']]:-my-1.5"
            key={tab.slug ?? "all"}
          >
            {tab.products.map((p, i) => (
              // 3 columns (≤ 1000px) show 6 cards; cards rise in one by one only after the visitor changes the tab
              <li
                key={p.slug}
                className={`[display:grid] ${i >= 6 ? "max-lap-s:hidden max-tab-s:[display:grid]" : ""} ${changed ? "animate-[shopTabs-cardIn_0.45s_cubic-bezier(0.2,0.8,0.2,1)_both] [animation-delay:calc(var(--i)_*_45ms)]" : "reveal"}`}
                style={{ "--i": i, "--d": i % 4 } as React.CSSProperties}
              >
                <ProductCard p={p} deliveryTime="" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
