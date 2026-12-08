"use client";

import Image from "next/image";
import Link from "@/components/Link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ImageVM } from "@/lib/mappers";
import { initials, normalize } from "@/lib/text";
import { Icon } from "./Icon";
import { useT } from "@/components/LocaleProvider";

export interface BrandEntry {
  slug: string;
  name: string;
  count: number;
  logo: ImageVM | null;
  origin: string | null;
  featured: boolean;
}

const FEATURED_MAX = 12;
/** search results up to this many are shown as large tiles, more as compact rows */
const FEW = 4;
const ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", "#"];
/** A–Z group of a brand name; names that don't start with a Latin letter share "#". */
const letterOf = (name: string) => {
  const c = name.trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : "#";
};
const idOf = (k: string) => `brands-${k === "#" ? "other" : k}`;
const byName = (a: BrandEntry, b: BrandEntry) => a.name.localeCompare(b.name, "en", { sensitivity: "base" });
const css = (vars: Record<string, string | number>) => vars as React.CSSProperties;

/* Styles (redesign 2026-12-06). Logo boxes stay white in dark mode (logos are made for white). */
/** a section title ("ماركات مختارة", "كل الماركات") */
const SEC_TITLE = "flex items-center gap-2.5 text-[clamp(21px,2.2vw,26px)]";
/** logo tiles: 6 / 4 / 3 per row */
const TILES = "list-none m-0 p-0 [display:grid]";
/** a tile's cell; the tiles come in one after another (--i) */
const TILE_LI = "[display:grid] animate-[brandDirectory-up_0.45s_var(--ease)_calc(0.12s_+_var(--i)_*_40ms)_both]";
/** compact rows: 3 / 2 / 1 per row */
const ROWS = "list-none m-0 p-0 [display:grid] gap-2.5 max-lap:grid-cols-2 max-ph-l:grid-cols-[minmax(0,1fr)] max-ph-l:gap-2";
/** no logo yet: initials on a soft tint (the name is written next to it) */
const MONO = "font-head font-semibold leading-none text-[#a8174a] tracking-[0.04em]";
/** the letter bar's letters (a link when the letter has brands, else greyed) */
const LETTER = "flex-none [display:grid] place-items-center min-w-[38px] h-[42px] py-0 px-1.5 rounded-[12px] font-head font-semibold text-[15px] leading-none no-underline";

/**
 * /brands (redesign 2026-12-06): a rose band with the title and a large search; the picked brands ("show in menu" in
 * Strapi, in their order) as logo tiles; then every brand A–Z as compact rows in letter groups, with a letter bar that
 * stays under the site header and marks the letter in view. Typing in the search shows only the matches (or a hint and
 * the picked brands when nothing matches), with room kept above the footer so a single result doesn't pull it up.
 */
export function BrandDirectory({ brands, crumb, title, subtitle }: { brands: BrandEntry[]; crumb: ReactNode; title: string; subtitle: string | null }) {
  const t = useT();
  const [q, setQ] = useState("");
  const term = normalize(q);
  const input = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  const [active, setActive] = useState<string | null>(null);

  const featured = useMemo(() => brands.filter((b) => b.featured).slice(0, FEATURED_MAX), [brands]);
  const groups = useMemo(() => {
    const m = new Map<string, BrandEntry[]>();
    for (const b of [...brands].sort(byName)) {
      const k = letterOf(b.name);
      m.set(k, [...(m.get(k) ?? []), b]);
    }
    return ALPHABET.filter((k) => m.has(k)).map((k) => [k, m.get(k)!] as const);
  }, [brands]);
  const has = useMemo(() => new Set(groups.map(([k]) => k)), [groups]);
  const shown = useMemo(() => (term ? brands.filter((b) => normalize(b.name).includes(term)).sort(byName) : brands), [brands, term]);

  // the letter bar sticks right under the site header, whatever its height (it changes with the screen size)
  useEffect(() => {
    const el = root.current;
    const hdr = document.querySelector("header");
    if (!el || !hdr) return;
    const set = () => el.style.setProperty("--stick", `${Math.round(hdr.getBoundingClientRect().height)}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(hdr);
    return () => ro.disconnect();
  }, []);

  // mark the letter whose group is under the bar
  useEffect(() => {
    if (term) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = root.current;
        const line = (el ? parseFloat(getComputedStyle(el).getPropertyValue("--stick")) || 0 : 0) + (bar.current?.offsetHeight ?? 0) + 24;
        let cur: string | null = null;
        for (const [k] of groups) {
          const g = document.getElementById(idOf(k));
          if (g && g.getBoundingClientRect().top <= line) cur = k;
        }
        setActive(cur);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [groups, term]);

  // on narrow screens the letters scroll sideways: keep the marked one in sight (scrolling the bar, not the page)
  useEffect(() => {
    const b = bar.current?.querySelector<HTMLElement>("[data-letters]");
    const a = active ? b?.querySelector<HTMLElement>(`[data-k="${active}"]`) : null;
    if (!b || !a || b.scrollWidth <= b.clientWidth) return;
    const ar = a.getBoundingClientRect();
    const br = b.getBoundingClientRect();
    b.scrollBy({ left: ar.left + ar.width / 2 - (br.left + br.width / 2), behavior: "smooth" });
  }, [active]);

  const clear = () => {
    setQ("");
    input.current?.focus();
  };

  return (
    <div className="[--ease:cubic-bezier(0.2,0.8,0.2,1)] pb-[clamp(56px,7vw,96px)]" ref={root}>
      {/* the rose band: title, subtitle and the search */}
      <div className="relative isolate overflow-hidden pt-1 pb-[clamp(34px,4.5vw,56px)] [background:radial-gradient(55%_90%_at_90%_0%,color-mix(in_srgb,var(--acc)_13%,transparent),transparent_70%),radial-gradient(45%_80%_at_5%_100%,color-mix(in_srgb,#ff9f7a_16%,transparent),transparent_70%),linear-gradient(180deg,var(--blush2),var(--bg))] border-b border-b-line">
        <span className="absolute -z-1 w-[420px] aspect-[1] rounded-[50%] inset-bs-[-220px] left-[50%] [translate:-50%_0] [background:radial-gradient(circle,color-mix(in_srgb,var(--acc)_10%,transparent),transparent_70%)]" aria-hidden="true" />
        <div className="wrap">
          {crumb}
          <div className="[display:grid] justify-items-center text-center pt-[clamp(4px,1.5vw,14px)]">
            <h1 className="text-[clamp(32px,4.2vw,52px)] animate-[brandDirectory-up_0.5s_var(--ease)_both]">{title}</h1>
            {subtitle && <p className="mt-2.5 mb-0 max-w-[36em] text-mut text-[clamp(16px,1.3vw,18px)] animate-[brandDirectory-up_0.5s_var(--ease)_0.06s_both]">{subtitle}</p>}
            <div className="flex items-center gap-2.5 w-[min(100%,620px)] min-h-15 mt-[26px] ps-5 pe-2 rounded-[999px] bg-card border border-[color-mix(in_srgb,var(--acc)_18%,var(--line))] shadow-[0_20px_40px_-26px_rgb(120_20_60/0.45)] [transition:border-color_0.2s,box-shadow_0.2s] animate-[brandDirectory-up_0.5s_var(--ease)_0.12s_both] focus-within:border-acc focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--acc)_16%,transparent),0_20px_40px_-26px_rgb(120_20_60/0.45)] max-ph-l:min-h-[54px] max-ph-l:mt-5 max-ph-l:ps-4 max-ph-l:pe-1.5">
              <Icon name="search" className="size-[22px] text-acc" />
              <input
                ref={input}
                className="flex-1 min-w-0 min-h-14 [border:0] [background:none] [outline:0] text-[17px] max-ph-l:min-h-[50px] max-ph-l:text-[16px] [&::-webkit-search-cancel-button]:appearance-none"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && q) {
                    e.preventDefault();
                    setQ("");
                  }
                }}
                placeholder={t.brands.search}
                aria-label={t.brands.search}
                autoComplete="off"
                enterKeyHint="search"
              />
              {q && (
                <button
                  type="button"
                  className="[display:grid] place-items-center size-11 flex-none [border:0] rounded-[50%] bg-blush2 text-ink [transition:background_0.2s,color_0.2s] hover:bg-acc hover:text-acc-ink"
                  onClick={clear}
                  aria-label={t.brands.clear}
                >
                  <Icon name="x" className="size-[18px]" />
                </button>
              )}
            </div>
            <p className="mt-3 mb-0 min-h-[1.6em] text-[14px] text-mut" role="status" aria-live="polite">
              {term ? t.brands.results(shown.length, q.trim()) : t.brands.count(brands.length)}
            </p>
          </div>
        </div>
      </div>

      {term ? (
        <section className="wrap pt-[clamp(28px,3.5vw,44px)] min-h-[46vh]" aria-label={t.brands.results(shown.length, q.trim())}>
          {shown.length > 0 && shown.length <= FEW ? (
            // a few matches: large logo tiles in the middle, so one result doesn't sit alone in a corner
            // (from 761px to 1100px they take the 4 columns of the picked brands' tiles, as before; the name and the padding
            // under the logo are a little larger than on those tiles)
            <ul className={`${TILES} grid-cols-[repeat(auto-fit,minmax(180px,240px))] justify-center gap-4 max-lap:grid-cols-4 max-tab-m:grid-cols-[repeat(auto-fit,minmax(140px,220px))] max-tab-m:gap-2.5 [&_a>span+span]:pt-3 [&_a>span+span]:px-4 [&_a>span+span]:pb-3.5 [&_b]:text-[16.5px]`}>
              {shown.map((b, i) => (
                <li key={b.slug} className={TILE_LI} style={css({ "--i": i })}><BrandTile b={b} /></li>
              ))}
            </ul>
          ) : shown.length > 0 ? (
            // (from 1100px down they follow the A–Z rows' columns, as before)
            <ul className={`${ROWS} grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))]`}>
              {shown.map((b, i) => (
                <li key={b.slug} className="[display:grid] animate-[brandDirectory-up_0.3s_var(--ease)_calc(var(--i)_*_25ms)_both]" style={css({ "--i": Math.min(i, 12) })}><BrandRow b={b} /></li>
              ))}
            </ul>
          ) : (
            <>
              <div className="[display:grid] justify-items-center gap-2 text-center py-[clamp(32px,5vw,52px)] px-5 border border-dashed border-[color-mix(in_srgb,var(--acc)_28%,var(--line))] rounded-[24px] bg-blush2">
                <span className="[display:grid] place-items-center size-16 mb-1 rounded-[50%] bg-card text-acc shadow-[0_10px_24px_-16px_rgb(80_10_40/0.5)]"><Icon name="search" className="size-7" /></span>
                <h2 className="text-[20px]">{t.brands.noMatch}</h2>
                <p className="mt-0 mb-2 max-w-[34em] text-mut">{t.brands.noMatchHint}</p>
                <button type="button" className="btn ghost sm" onClick={clear}>{t.brands.clear}</button>
              </div>
              {featured.length > 0 && <Featured list={featured} title={t.brands.featured} id="brands-suggest" />}
            </>
          )}
        </section>
      ) : (
        <>
          {featured.length > 0 && (
            <div className="wrap">
              <Featured list={featured} title={t.brands.featured} id="brands-featured" />
            </div>
          )}

          <section className="pt-[clamp(36px,4.5vw,56px)]" aria-labelledby="brands-all">
            <div className="wrap">
              <h2 id="brands-all" className={`${SEC_TITLE} mb-3`}>{t.brands.all}</h2>
            </div>
            {/* the letter bar sticks right under the site header (--stick, set above) */}
            <nav className="sticky top-[var(--stick,0px)] z-30 bg-[color-mix(in_srgb,var(--bg)_90%,transparent)] [backdrop-filter:blur(10px)] border-y border-y-line" ref={bar} aria-label={t.brands.jump}>
              <div className="wrap flex justify-between gap-1 py-2.5 overflow-x-auto [scrollbar-width:none] overscroll-x-contain [&::-webkit-scrollbar]:hidden max-tab-m:justify-start max-tab-m:py-2" data-letters="">
                {ALPHABET.map((k) =>
                  has.has(k) ? (
                    <a
                      key={k}
                      className={`${LETTER} text-ink [transition:background_0.2s,color_0.2s] hover:bg-blush2 hover:text-acc aria-[current]:bg-acc aria-[current]:text-acc-ink aria-[current]:shadow-[0_8px_16px_-10px_color-mix(in_srgb,var(--acc)_80%,transparent)]`}
                      href={`#${idOf(k)}`}
                      data-k={k}
                      aria-current={active === k ? "location" : undefined}
                      onClick={() => setActive(k)}
                    >
                      {k}
                    </a>
                  ) : (
                    <span key={k} className={`${LETTER} text-[color-mix(in_srgb,var(--mut)_45%,transparent)]`} aria-hidden="true">{k}</span>
                  ),
                )}
              </div>
            </nav>
            <div className="wrap">
              {groups.map(([k, list]) => (
                // the reveal moves the list only: a transform on the group itself would throw off the letter jumps
                // a jump lands below the header and the letter bar: html already keeps 140px for the header, add the bar and a gap
                <div
                  key={k}
                  id={idOf(k)}
                  className="[display:grid] grid-cols-[110px_minmax(0,1fr)] gap-6 py-7 border-t border-t-line first:[border-top:0] scroll-mt-[calc(var(--stick,140px)_+_76px_-_140px)] max-lap:grid-cols-[84px_minmax(0,1fr)] max-tab-m:grid-cols-[minmax(0,1fr)] max-tab-m:gap-3 max-tab-m:py-[22px]"
                >
                  <h3 className="sticky top-[calc(var(--stick,0px)_+_84px)] [align-self:start] [display:grid] gap-1.5 m-0 max-tab-m:static max-tab-m:flex max-tab-m:items-baseline max-tab-m:gap-2.5">
                    <span className="font-head font-semibold text-[60px] leading-[0.9] text-acc max-lap:text-[48px] max-tab-m:text-[36px]">{k}</span>
                    <small className="font-body font-medium text-[13px] leading-[1.4] text-mut">{t.brands.count(list.length)}</small>
                  </h3>
                  <ul className={`${ROWS} grid-cols-3 reveal`}>
                    {list.map((b) => <li key={b.slug} className="[display:grid]"><BrandRow b={b} /></li>)}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

/** The picked brands as logo tiles (they come in one after another on load). */
function Featured({ list, title, id }: { list: BrandEntry[]; title: string; id: string }) {
  return (
    <section className="pt-[clamp(30px,4vw,48px)]" aria-labelledby={id}>
      <h2 id={id} className={`${SEC_TITLE} mb-[18px]`}>
        <svg className="w-[15px] flex-none text-acc" viewBox="329.98 83.93 83.97 102.4" aria-hidden="true" focusable="false">
          <path fill="currentColor" d="M371.97 83.93Q380.36 124.89 413.95 135.13Q380.36 145.37 371.97 186.33Q363.57 145.37 329.98 135.13Q363.57 124.89 371.97 83.93Z" />
        </svg>
        {title}
      </h2>
      <ul className={`${TILES} grid-cols-6 gap-3.5 max-lap:grid-cols-4 max-tab-m:grid-cols-3 max-tab-m:gap-2.5`}>
        {list.map((b, i) => (
          <li key={b.slug} className={TILE_LI} style={css({ "--i": i })}><BrandTile b={b} /></li>
        ))}
      </ul>
    </section>
  );
}

/** A brand as a logo tile: white logo area, then name and product count. */
function BrandTile({ b }: { b: BrandEntry }) {
  const t = useT();
  return (
    <Link
      className="group/tile flex flex-col overflow-hidden rounded-[20px] bg-card border border-line text-ink no-underline [transition:transform_0.3s_var(--ease),box-shadow_0.3s,border-color_0.3s] hover:[transform:translateY(-4px)] hover:border-[color-mix(in_srgb,var(--acc)_35%,var(--line))] hover:shadow-[0_22px_36px_-26px_rgb(80_10_40/0.5)]"
      href={`/brands/${b.slug}`}
    >
      <span className={`relative [display:grid] place-items-center aspect-[4/3] border-b border-b-line ${b.logo ? "bg-white" : "bg-[color-mix(in_srgb,#a8174a_7%,#fff)]"}`}>
        {b.logo ? (
          // the name is written right below, so the logo itself is decorative
          <Image
            className="absolute inset-0 w-full h-full py-4 px-[18px] object-contain [transition:scale_0.4s_var(--ease)] group-hover/tile:scale-[1.06] max-tab-m:py-2.5 max-tab-m:px-3"
            src={b.logo.url}
            alt=""
            width={b.logo.width}
            height={b.logo.height}
            sizes="(max-width: 760px) 45vw, 240px"
          />
        ) : (
          <span className={`${MONO} text-[22px]`} aria-hidden="true">{initials(b.name)}</span>
        )}
      </span>
      <span className="[display:grid] gap-px pt-2.5 px-3.5 pb-3 max-tab-m:pt-2 max-tab-m:px-2.5 max-tab-m:pb-2.5">
        <b className="font-head font-semibold text-[15px] leading-[1.35] [overflow-wrap:anywhere] max-tab-m:text-[13.5px]"><bdi>{b.name}</bdi></b>
        <small className="text-[13px] text-mut max-tab-m:text-[12px]">{b.count ? t.common.productsCount(b.count) : t.brands.noProducts}</small>
      </span>
    </Link>
  );
}

/** One brand in the A–Z list and in search results: small logo box, name, product count (and origin when set). */
function BrandRow({ b }: { b: BrandEntry }) {
  const t = useT();
  const count = b.count ? t.common.productsCount(b.count) : t.brands.noProducts;
  return (
    <Link
      className="group/row flex items-center gap-3.5 min-h-[76px] py-2.5 ps-2.5 pe-3.5 rounded-[18px] bg-card border border-line text-ink no-underline [transition:transform_0.25s_var(--ease),box-shadow_0.25s,border-color_0.25s] hover:[transform:translateY(-2px)] hover:border-[color-mix(in_srgb,var(--acc)_35%,var(--line))] hover:shadow-[0_14px_28px_-20px_rgb(80_10_40/0.5)] max-ph-l:min-h-[68px] max-ph-l:py-2 max-ph-l:ps-2 max-ph-l:pe-3 max-ph-l:gap-3"
      href={`/brands/${b.slug}`}
    >
      {/* the logo box is white even without a logo (the initials keep the tint's ink) */}
      <span className="relative [display:grid] place-items-center flex-none w-24 h-14 overflow-hidden rounded-[12px] bg-white border border-line max-ph-l:w-[84px] max-ph-l:h-[50px]">
        {b.logo ? (
          <Image
            className="absolute inset-0 w-full h-full py-1.5 px-2 object-contain [transition:scale_0.3s_var(--ease)] group-hover/row:scale-[1.06]"
            src={b.logo.url}
            alt=""
            width={b.logo.width}
            height={b.logo.height}
            sizes="96px"
          />
        ) : (
          <span className={`${MONO} text-[17px]`} aria-hidden="true">{initials(b.name)}</span>
        )}
      </span>
      <span className="[display:grid] gap-0.5 flex-1 min-w-0">
        <b className="font-head font-semibold text-[15px] leading-[1.35] [overflow-wrap:anywhere]"><bdi>{b.name}</bdi></b>
        <small className="text-[13px] text-mut">{b.origin ? `${count} · ${b.origin}` : count}</small>
      </span>
      <Icon
        name="chev"
        className="size-[18px] text-acc [transform:rotate(var(--fwd))] opacity-35 [transition:opacity_0.2s,transform_0.25s_var(--ease)] group-hover/row:opacity-100 group-hover/row:[transform:rotate(var(--fwd))_translateY(3px)] group-focus-visible/row:opacity-100 group-focus-visible/row:[transform:rotate(var(--fwd))_translateY(3px)]"
      />
    </Link>
  );
}
