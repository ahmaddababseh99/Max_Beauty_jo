"use client";

import Image from "next/image";
import Link from "@/components/Link";
import { useState } from "react";
import type { ShowcaseBrand } from "@/lib/catalog";
import type { MenuLink } from "@/lib/mappers";
import { Icon } from "../Icon";
import { useT } from "@/components/LocaleProvider";
import { FOLD_MORE, useChipFold } from "../useChipFold";

/**
 * Homepage "ماركات بتثق فيها": a plum panel with the title, the category chips and the "all brands" link on one side and a
 * wall of logo tiles on the other (no carousel). The first brand shown gets a large tile; the last tile is a link onward.
 * Choosing a category keeps only the brands that have products in it. Idea from sifsaf.com's brands block, own layout.
 */
// Homepage (rose) on small phones (wall ≤ 330px, i.e. screens up to ~390px; 2026-12-08): the [@container_(max-width:330px)]
// classes below drop the featured tile's "تسوّق الماركة" pill (the whole tile is the link) so the logo keeps its room, and
// give the onward tile no arrow and smaller type so "كل الماركات · 237 ماركة" is never cut. The wall's box is the container.

export function BrandShowcase({ title, subtitle, link, brands, tabs, total, tone = "plum", flushTop = true }: {
  title: string;
  subtitle: string | null;
  link: MenuLink | null;
  brands: ShowcaseBrand[];
  tabs: { slug: string; name: string }[];
  total: number;
  /** panel colour: "rose" (light blush, follows dark mode) on the homepage, "plum" in the older homepage design (HomeSections) */
  tone?: "plum" | "rose";
  /** no top padding (the homepage places it right under the previous band) */
  flushTop?: boolean;
}) {
  const t = useT();
  const [tab, setTab] = useState<string | null>(null);
  // animate the tiles only after the visitor changes the category, not on page load
  const [changed, setChanged] = useState(false);
  const active = tabs.find((t) => t.slug === tab) ?? null;
  const shown = active ? brands.filter((b) => b.cats.includes(active.slug)) : brands;
  const pick = (slug: string | null) => {
    setTab(slug);
    setChanged(true);
  };
  // the closing tile: with a category chosen it opens that category, otherwise the brands page
  const onward = active
    ? { href: `/categories/${active.slug}`, label: t.brands.shopCategory(active.name), sub: null }
    : link
      ? { href: link.href, label: link.label, sub: t.brands.total(total) }
      : null;
  const rose = tone === "rose";
  // homepage (rose) on phones (≤ 700px, owner 2026-12-08): two rows of chips and "+N أقسام" for the rest (it was one
  // sideways row showing 3 of 8); the plum version on content pages keeps its wrapped chips
  const { setBox, setMore, open, hidden, n, toggle } = useChipFold({ count: tabs.length + 1, current: active ? tabs.indexOf(active) + 1 : 0, guess: 4 });
  const fold = (i: number) => (rose ? { "data-chip": "", "data-fold": hidden.has(i) ? "" : undefined } : {});
  // keyboard focus ring: white on plum, raspberry on rose
  const ring = rose ? "focus-visible:[outline:3px_solid_var(--acc)] focus-visible:outline-offset-3" : "focus-visible:[outline:3px_solid_#fff] focus-visible:outline-offset-3";
  // category chips: wrap, never clipped (rose on phones: two rows and "+N أقسام", see above)
  const chip = `min-h-11 py-0 px-4 rounded-[999px] border [font:500_14.5px/1.2_var(--font-body)] cursor-pointer [transition:background_0.18s,border-color_0.18s,color_0.18s] aria-pressed:font-semibold max-tab:px-[13px] max-tab:text-[14px] ${ring} ${
    rose
      ? "border-[color-mix(in_srgb,var(--acc)_30%,transparent)] bg-[color-mix(in_srgb,var(--card)_65%,transparent)] text-ink hover:border-acc hover:bg-card hover:text-acc aria-pressed:border-acc aria-pressed:bg-acc aria-pressed:text-acc-ink"
      : "border-[rgba(255,255,255,0.3)] bg-transparent text-white hover:border-white hover:bg-[rgba(255,255,255,0.08)] aria-pressed:bg-white aria-pressed:border-white aria-pressed:text-[#2b1426]"
  }`;
  // after a category change the tiles come in one after another
  const li = changed ? "min-w-0 [animation:brandShowcase-pop_0.38s_cubic-bezier(0.2,0.8,0.2,1)_calc(var(--i)_*_28ms)_both] motion-reduce:[animation:none]" : "min-w-0";

  return (
    <section className="band" style={flushTop ? { paddingTop: 0 } : undefined} aria-labelledby="home-brands-title">
      <div className="wrap">
        {/* plum panel (text on it is white: plum is dark in both modes); rose (homepage): a light blush panel with dark
            text and raspberry chips that follows dark mode through the tokens. The logo tiles stay white in both
            (logos are made for white; on rose with a hairline so they read on the light panel). The ::before is a soft
            raspberry glow behind the intro. */}
        <div
          className={`relative isolate overflow-hidden [display:grid] grid-cols-[minmax(250px,300px)_minmax(0,1fr)] gap-9 [align-items:start] p-9 rounded-[28px] before:content-[''] before:absolute before:-z-1 before:-top-40 before:-inset-s-35 before:size-[440px] before:rounded-[50%] before:opacity-70 before:pointer-events-none max-lap:grid-cols-[1fr] max-lap:gap-6 max-lap:p-7 max-tab:py-[22px] max-tab:px-4 max-tab:rounded-[22px] max-tab:before:size-[300px] max-tab:before:-top-30 ${
            rose
              ? "[background:radial-gradient(70%_90%_at_100%_100%,color-mix(in_srgb,#ff9f7a_16%,transparent),transparent_70%),linear-gradient(150deg,var(--blush),var(--blush2)_65%)] text-ink border border-[color-mix(in_srgb,var(--acc)_12%,var(--line))] before:bg-[radial-gradient(circle,color-mix(in_srgb,var(--acc)_22%,transparent),transparent_68%)]"
              : "bg-plum text-white before:bg-[radial-gradient(circle,color-mix(in_srgb,#a8174a_60%,transparent),transparent_68%)]"
          }`}
        >
          <div>
            <h2 id="home-brands-title" className={`mt-0 mx-0 mb-2.5 ${rose ? "text-ink" : "text-white"}`}>{title}</h2>
            {subtitle && <p className={`mt-0 mx-0 mb-[22px] leading-[1.8] max-w-[60ch] ${rose ? "text-mut max-tab:mb-4" : "text-[rgba(255,255,255,0.8)]"}`}>{subtitle}</p>}
            {tabs.length > 1 && (
              // homepage (rose) on phones: two rows (not four wrapped rows above the logos, the page was too long)
              <div
                ref={rose ? setBox : undefined}
                id="home-brand-chips"
                className={`flex flex-wrap gap-2 ${rose ? "max-tab:[&_[data-fold]]:hidden" : ""}`}
                role="group"
                aria-label={t.brands.filterBy}
              >
                <button type="button" className={chip} aria-pressed={!active} onClick={() => pick(null)} {...fold(0)}>
                  {t.brands.allTab}
                </button>
                {tabs.map((x, i) => (
                  <button key={x.slug} type="button" className={chip} aria-pressed={active?.slug === x.slug} onClick={() => pick(x.slug)} {...fold(i + 1)}>
                    {x.name}
                  </button>
                ))}
                {rose && (
                  <button
                    ref={setMore}
                    type="button"
                    className={`${FOLD_MORE} tab:hidden [&[hidden]]:hidden`}
                    hidden={!open && n === 0}
                    aria-expanded={open}
                    aria-controls="home-brand-chips"
                    onClick={toggle}
                  >
                    {open ? t.shop.fewerChips : t.shop.moreChips(n)}
                    <Icon name="chev" className={`size-4 [transition:transform_0.2s] motion-reduce:transition-none ${open ? "[transform:rotate(180deg)]" : ""}`} />
                  </button>
                )}
              </div>
            )}
            <p className="absolute w-px h-px -m-px overflow-hidden [clip:rect(0_0_0_0)] whitespace-nowrap" role="status">{active ? t.brands.shown(shown.length) : ""}</p>
          </div>

          <div className="@container">
          {/* the wall: 5 columns (3 on phones), rows sized from the column width (container units) so tiles keep their shape at any width */}
          <ul className="list-none m-0 p-0 [display:grid] gap-2.5 grid-flow-dense grid-cols-5 auto-rows-[calc((100cqi_-_40px)_/_5_*_0.74)] max-tab:grid-cols-3 max-tab:auto-rows-[calc((100cqi_-_16px)_/_3_*_0.74)] max-tab:gap-2" key={tab ?? "all"}>
            {shown.map((b, i) => (
              // featured: the first brand shown, 2×2, name and count always visible plus a "shop the brand" pill
              <li key={b.slug} className={i === 0 ? `${li} [grid-column:span_2] [grid-row:span_2]` : li} style={{ "--i": i } as React.CSSProperties}>
                <Link
                  href={`/brands/${b.slug}`}
                  className={`group/tile relative flex flex-col h-full overflow-hidden rounded-[16px] text-[#2b1426] no-underline [transition:transform_0.2s,box-shadow_0.2s] motion-safe:hover:[transform:translateY(-3px)] motion-reduce:[transition:none] ${ring} ${
                    i === 0 ? "bg-[linear-gradient(160deg,#fff_55%,#fdf0ee)]" : "bg-white"
                  } ${
                    rose
                      ? "shadow-[0_0_0_1px_color-mix(in_srgb,var(--acc)_10%,#efe3e3)] hover:shadow-[0_16px_30px_-14px_rgb(120_20_60/0.35),0_0_0_1px_color-mix(in_srgb,var(--acc)_25%,#efe3e3)]"
                      : "hover:shadow-[0_14px_30px_rgba(0,0,0,0.35)]"
                  }`}
                >
                  <span className={b.logo ? "relative flex-1 min-h-0" : "relative flex-1 min-h-0 [display:grid] place-items-center p-2 bg-[#fdf3f0]"}>
                    {b.logo ? (
                      // the brand name is in the link text below, so the logo is decorative
                      <Image
                        className={`absolute inset-0 w-full h-full object-contain [transition:transform_0.25s] motion-safe:group-hover/tile:[transform:scale(1.06)] motion-reduce:[transition:none] ${
                          i === 0
                            ? `pt-[26px] px-8 pb-1.5 max-tab:pt-[18px] max-tab:px-5 max-tab:pb-1 ${rose ? "[@container_(max-width:330px)]:pt-3 [@container_(max-width:330px)]:px-3.5 [@container_(max-width:330px)]:pb-0.5" : ""}`
                            : "py-3.5 px-4 max-tab:p-2.5"
                        }`}
                        src={b.logo.url}
                        alt=""
                        width={b.logo.width}
                        height={b.logo.height}
                        sizes={i === 0 ? "(max-width: 700px) 60vw, 300px" : "(max-width: 700px) 30vw, 150px"}
                      />
                    ) : (
                      <bdi
                        className="[font:600_15px/1.25_var(--font-head)] text-[#a8174a] uppercase text-center tracking-[0.03em] [overflow-wrap:anywhere] line-clamp-2"
                        aria-hidden="true"
                      >
                        {b.name}
                      </bdi>
                    )}
                  </span>
                  {/* name + count: a strip that slides up on hover / keyboard focus (always in the link's accessible name);
                      on the featured tile always shown, under the logo */}
                  <span
                    className={`inset-x-0 bottom-0 flex justify-between [transition:transform_0.2s] motion-reduce:[transition:none] ${
                      i === 0
                        ? `static flex-col items-start gap-0 py-0 px-[18px] text-[#2b1426] [transform:none] max-tab:px-3 ${rose ? "[@container_(max-width:330px)]:pt-0 [@container_(max-width:330px)]:px-2.5 [@container_(max-width:330px)]:pb-2.5" : ""}`
                        : "absolute items-baseline gap-1.5 py-1.5 px-2.5 bg-[rgba(43,20,38,0.94)] text-white [transform:translateY(101%)] group-hover/tile:[transform:none] group-focus-visible/tile:[transform:none]"
                    }`}
                  >
                    <b
                      className={`whitespace-nowrap overflow-hidden text-ellipsis ${
                        i === 0 ? `[font:600_17px/1.4_var(--font-head)] max-tab:text-[15px] ${rose ? "[@container_(max-width:330px)]:text-[14px]" : ""}` : "text-[12.5px] font-semibold"
                      }`}
                    >
                      <bdi>{b.name}</bdi>
                    </b>
                    <small className={`whitespace-nowrap ${i === 0 ? `text-[13px] text-[#6d6470] opacity-100 ${rose ? "[@container_(max-width:330px)]:text-[12px]" : ""}` : "text-[11.5px] opacity-85"}`}>
                      {b.count ? t.common.productsCount(b.count) : t.brands.noProducts}
                    </small>
                  </span>
                  {i === 0 && (
                    // small phones (rose): the pill is dropped (the whole tile is the link) so the logo keeps its room
                    <span
                      className={`inline-flex items-center gap-1 self-start mt-2 mx-[18px] mb-4 pt-1.5 pr-3 pb-1.5 pl-2.5 rounded-[999px] bg-[#a8174a] text-white text-[13px] font-semibold max-tab:mt-1.5 max-tab:mx-3 max-tab:mb-3 ${rose ? "[@container_(max-width:330px)]:hidden" : ""}`}
                      aria-hidden="true"
                    >
                      {t.brands.shopBrand}
                      <Icon name="chev" className="size-3.5 [transform:rotate(var(--fwd))]" />
                    </span>
                  )}
                </Link>
              </li>
            ))}
            {onward && (
              // onward tile: all brands, or the chosen category (small phones, rose: no arrow and smaller type, so
              // "كل الماركات · 237 ماركة" is never cut)
              <li className={`${li} [grid-column:span_2] max-tab:[grid-column:span_1]`} style={{ "--i": shown.length } as React.CSSProperties}>
                <Link
                  href={onward.href}
                  className={`group/onward flex items-center justify-between gap-2.5 h-full py-3 px-5 rounded-[16px] bg-[#a8174a] text-white no-underline [transition:background_0.2s] hover:bg-[#c01d57] motion-reduce:[transition:none] max-tab:flex-col max-tab:items-start max-tab:justify-center max-tab:gap-0.5 max-tab:py-2.5 max-tab:px-3 ${ring} ${
                    rose ? "[@container_(max-width:330px)]:py-1.5 [@container_(max-width:330px)]:px-2.5 [@container_(max-width:330px)]:gap-0" : ""
                  }`}
                >
                  <span>
                    <b className={`block [font:600_17px/1.35_var(--font-head)] max-tab:text-[14px] ${rose ? "[@container_(max-width:330px)]:text-[13px] [@container_(max-width:330px)]:leading-[1.3]" : ""}`}>{onward.label}</b>
                    {onward.sub && <small className={`block text-[13px] opacity-85 max-tab:text-[12px] ${rose ? "[@container_(max-width:330px)]:text-[11px]" : ""}`}>{onward.sub}</small>}
                  </span>
                  <Icon
                    name="chev"
                    className={`size-[22px] flex-none [transform:rotate(var(--fwd))] [transition:transform_0.2s] motion-safe:group-hover/onward:[transform:rotate(var(--fwd))_translateY(4px)] motion-reduce:[transition:none] max-tab:size-[18px] ${rose ? "[@container_(max-width:330px)]:hidden" : ""}`}
                  />
                </Link>
              </li>
            )}
          </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
