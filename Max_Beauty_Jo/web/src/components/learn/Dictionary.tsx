"use client";

import Link from "@/components/Link";
import { useEffect, useRef, useState } from "react";
import { normalize } from "@/lib/text";
import { Icon } from "../Icon";
import { useT } from "@/components/LocaleProvider";
import { symbolOf } from "@/lib/ingredient-symbol";

export interface DictionaryEntry {
  slug: string;
  name: string;
  nameEn: string | null;
  whatItDoes: string | null;
  goodFor: string | null;
  avoidWith: string | null;
  pregnancyNote: string | null;
  count: number;
}

/** A two-letter "element symbol" from the English name (Niacinamide → Ni); the Arabic name's first letters without one. */
/**
 * Ingredient dictionary (redesign 2026-12-06): an "element table". Each ingredient is a tile (symbol, product count,
 * name, English name) in Strapi's order; the search box narrows them. A tile opens a details card (a modal dialog,
 * a bottom sheet on phones): what it does, good for, avoid with, pregnancy, the products that have it, and ‹ › to
 * step through the ingredients without closing it. Esc, the × or a click outside closes it, and focus goes back to the tile.
 */
/** a row of the details card's facts (good for · avoid with · pregnancy); two columns, one on phones */
const FACT = "[display:grid] grid-cols-[112px_minmax(0,1fr)] gap-2.5 py-3 px-3.5 rounded-[14px] bg-blush2 max-tab-xs:grid-cols-[minmax(0,1fr)] max-tab-xs:gap-1";
const FACT_DT = "flex items-center gap-2 font-semibold text-[14px]";
const FACT_DD = "m-0 text-[14.5px] leading-[1.7]";
const FACT_ICO = "flex-none size-[18px]";
/** ‹ › in the details card */
const STEP =
  "inline-flex items-center gap-1.5 min-h-11 py-0 px-2.5 [border:0] rounded-[12px] [background:none] text-acc text-[14px] font-semibold cursor-pointer hover:bg-blush2 max-tab-xs:text-[13.5px]";

export function Dictionary({ entries, disclaimer }: { entries: DictionaryEntry[]; disclaimer: string | null }) {
  const t = useT();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const term = normalize(q);
  const shown = term ? entries.filter((e) => normalize(`${e.name} ${e.nameEn ?? ""}`).includes(term)) : entries;
  const cur = open ? (entries.find((e) => e.slug === open) ?? null) : null;
  // ‹ › step through what's on screen (all of them when the open one isn't among the search results)
  const list = cur && shown.some((e) => e.slug === cur.slug) ? shown : entries;
  const at = cur ? list.findIndex((e) => e.slug === cur.slug) : -1;
  const go = (step: number) => setOpen(list[(at + step + list.length) % list.length].slug);

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (cur && !d.open) d.showModal();
    else if (!cur && d.open) d.close();
  }, [cur]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-y-3 gap-x-6 mb-[18px]">
        <p className="m-0 text-mut text-[14.5px]">{t.learn.hint}</p>
        <label className="flex items-center gap-2.5 flex-[0_1_380px] min-h-12 px-4 border border-line rounded-[999px] bg-card text-mut focus-within:border-acc focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--acc)_18%,transparent)] max-tab-xs:basis-full">
          <Icon name="search" className="flex-none size-[18px]" />
          <input
            className="flex-1 min-w-0 min-h-[46px] [border:0] [background:none] text-ink text-[16px] [outline:0]"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.learn.search}
            aria-label={t.learn.search}
          />
        </label>
      </div>
      {shown.length === 0 && <p className="note" role="status">{t.learn.noMatch}</p>}
      {/* the element table: tiles two by two on phones */}
      <ul className="[display:grid] grid-cols-[repeat(auto-fill,minmax(156px,1fr))] gap-3 mt-0 mb-[18px] p-0 list-none max-tab-xs:grid-cols-2 max-tab-xs:gap-2.5">
        {shown.map((e) => (
          <li key={e.slug} className="flex">
            <button
              type="button"
              className="relative flex-1 flex flex-col items-start min-h-[156px] pt-3.5 px-3.5 pb-4 border border-line rounded-[18px] [background:linear-gradient(165deg,var(--blush2),var(--card)_75%)] text-ink [font:inherit] text-start cursor-pointer [transition:transform_0.15s,box-shadow_0.15s,border-color_0.15s] can-hover:hover:[transform:translateY(-2px)] can-hover:hover:border-[color-mix(in_srgb,var(--acc)_40%,var(--line))] can-hover:hover:shadow-[0_14px_28px_-18px_rgba(43,20,38,0.45)] max-tab-xs:min-h-[140px] motion-reduce:transition-none"
              aria-haspopup="dialog"
              onClick={() => setOpen(e.slug)}
            >
              <span className="mt-2 mb-auto text-acc font-head font-bold text-[36px] leading-none tracking-[-0.01em] [direction:ltr] max-tab-xs:text-[32px]" aria-hidden="true">{symbolOf(e)}</span>
              {e.count > 0 && <span className="absolute top-3 inset-e-3 py-0.5 px-2 rounded-[999px] bg-card border border-line text-mut text-[12px] tabular-nums">{t.learn.products(e.count)}</span>}
              <b className="mt-4 text-[15px] font-semibold leading-[1.4]">{e.name}</b>
              {e.nameEn && <span className="text-mut text-[12.5px]" dir="ltr">{e.nameEn}</span>}
            </button>
          </li>
        ))}
      </ul>

      {/* the details card: a centred modal, a bottom sheet on phones */}
      <dialog
        ref={dlg}
        className="w-[min(560px,calc(100vw_-_32px))] max-h-[calc(100dvh_-_48px)] p-0 overflow-auto [border:0] rounded-[24px] bg-card text-ink shadow-[0_30px_80px_rgba(20,8,16,0.35)] backdrop:[background:rgba(31,14,26,0.55)] backdrop:[backdrop-filter:blur(3px)] open:animate-[learnPage-dlgIn_0.22s_ease-out] max-tab-xs:w-full max-tab-xs:max-w-full max-tab-xs:max-h-[88dvh] max-tab-xs:mt-auto max-tab-xs:mx-0 max-tab-xs:mb-0 max-tab-xs:rounded-b-none max-tab-xs:open:[animation-name:learnPage-sheetIn] motion-reduce:open:animate-none"
        aria-labelledby="ing-name"
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && setOpen(null)}
      >
        {cur && (
          <div className="relative [display:grid] gap-4 p-6 max-tab-xs:pt-5 max-tab-xs:px-4 max-tab-xs:pb-[calc(16px_+_env(safe-area-inset-bottom))]">
            <button
              type="button"
              className="absolute top-3.5 inset-e-3.5 [display:grid] place-items-center size-11 [border:0] rounded-[50%] bg-blush2 text-ink cursor-pointer hover:bg-blush"
              aria-label={t.a11y.close}
              onClick={() => setOpen(null)}
            >
              <Icon name="x" className="size-[18px]" />
            </button>
            <div className="flex items-center gap-4 pe-[52px]">
              <span className="flex-none [display:grid] place-items-center size-[76px] rounded-[20px] bg-acc text-acc-ink font-head font-bold text-[34px] leading-none [direction:ltr] max-tab-xs:size-16 max-tab-xs:text-[28px]" aria-hidden="true">{symbolOf(cur)}</span>
              <div>
                <h3 id="ing-name" className="m-0 text-[24px]">{cur.name}</h3>
                {cur.nameEn && <p className="mt-0.5 mb-0 text-mut text-[14px]" dir="ltr">{cur.nameEn}</p>}
              </div>
            </div>
            {cur.whatItDoes && <p className="m-0 text-[16px] leading-[1.8]">{cur.whatItDoes}</p>}
            {(cur.goodFor || cur.avoidWith || cur.pregnancyNote) && (
              <dl className="[display:grid] gap-2 m-0">
                {cur.goodFor && <div className={FACT}><dt className={`${FACT_DT} text-ok`}><Icon name="check" className={FACT_ICO} />{t.learn.goodFor}</dt><dd className={FACT_DD}>{cur.goodFor}</dd></div>}
                {cur.avoidWith && <div className={FACT}><dt className={`${FACT_DT} text-warn`}><Icon name="alert" className={FACT_ICO} />{t.learn.avoid}</dt><dd className={FACT_DD}>{cur.avoidWith}</dd></div>}
                {cur.pregnancyNote && <div className={FACT}><dt className={`${FACT_DT} text-acc`}><Icon name="baby" className={FACT_ICO} />{t.learn.pregnancy}</dt><dd className={FACT_DD}>{cur.pregnancyNote}</dd></div>}
              </dl>
            )}
            {cur.count > 0 && (
              <Link className="btn w-full min-h-[50px]" href={`/shop?ingredient=${cur.slug}`}>
                {t.learn.productsWith(cur.name, cur.count)}
              </Link>
            )}
            {list.length > 1 && (
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-t-line">
                <button type="button" className={STEP} onClick={() => go(-1)}>
                  <Icon name="chev" className="size-4 [transform:rotate(calc(-1_*_var(--fwd)))]" />
                  {t.learn.prev}
                </button>
                <span className="note" aria-live="polite">{`${at + 1} / ${list.length}`}</span>
                <button type="button" className={STEP} onClick={() => go(1)}>
                  {t.learn.next}
                  <Icon name="chev" className="size-4 [transform:rotate(var(--fwd))]" />
                </button>
              </div>
            )}
            {disclaimer && <p className="m-0 text-mut text-[12.5px]">{disclaimer}</p>}
          </div>
        )}
      </dialog>
    </>
  );
}
