"use client";

import Link from "@/components/Link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { OPEN_CART_EVENT } from "@/lib/events";
import { money, round2 } from "@/lib/format";
import { addToCart, restoreWish, toggleWish, useSaved } from "@/lib/saved";
import { toast } from "@/lib/toast";
import { Icon } from "../Icon";
import { SavedCard, type SavedVM } from "./SavedCard";

// the saved products: a size container ("saved"), so the rows lay out by the space they get (SavedCard)
const list = "@container/saved flex flex-col gap-3.5 m-0 p-0 list-none";
// the summary's rows; on tablets and phones the counts sit side by side with the total under them
const row = "flex items-baseline justify-between gap-3 py-2.5 [border-top:1px_dashed_var(--line)] first:pt-0 first:[border-top:0] max-tab-l:flex-[1_1_0] max-tab-l:flex-col-reverse max-tab-l:items-start max-tab-l:justify-end max-tab-l:gap-0 max-tab-l:py-0 max-tab-l:px-3 max-tab-l:[border-top:0] max-tab-l:[border-inline-start:1px_dashed_var(--line)] max-tab-l:first:ps-0 max-tab-l:first:[border-inline-start:0]";
const dt = "text-mut text-[14.5px] max-tab-l:text-[13px]";
const dd = "m-0 text-ink font-bold tabular-nums max-tab-l:text-[18px]";
const moreLink = "flex items-center justify-between min-h-11 text-ink text-[14.5px] font-semibold no-underline hover:text-acc";
const moreChev = "size-4 [transform:rotate(var(--fwd))]";
const addAllBtn = "w-full gap-2 min-h-[52px] h-auto py-2.5 whitespace-normal leading-[1.35] text-center";

const useMounted = () => useSyncExternalStore(() => () => {}, () => true, () => false);

/**
 * /wishlist (rebuilt 2026-12-08, owner: "a perfect layout … special cards"): saved on this device only (no accounts),
 * resolved against the published catalogue. The title and how many are saved; then the saved products as wide rows
 * (SavedCard, newest saves first) beside a summary card that stays in view on wide screens: saved / available to
 * order / already in the cart, the total of what's available, "add what's available to the cart" (in stock, priced,
 * not in the cart yet; then "everything available is in the cart" opens the cart), and a note that the list lives on
 * this device. Removing a product offers an undo that puts it back in its place. Skeleton rows while loading (never a
 * flash of the empty state); an empty state with shop / offers / quiz. Nothing loops.
 */
export function WishlistView() {
  const t = useT();
  const locale = useLocale();
  const mounted = useMounted();
  const { wish, cart } = useSaved();
  const [data, setData] = useState<{ key: string; products: SavedVM[]; deliveryTime: string } | null>(null);
  const key = wish.join(",");

  useEffect(() => {
    if (!key) return;
    const ctrl = new AbortController();
    fetch(`/api/products?slugs=${encodeURIComponent(key)}&locale=${locale}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { products: SavedVM[]; deliveryTime: string }) => setData({ key, ...d }))
      .catch(() => {});
    return () => ctrl.abort();
  }, [key, locale]);

  const empty = mounted && !wish.length;
  // keep showing what we have while a newer list loads; drop products removed since; the newest saves first
  const shown = (data?.products ?? []).filter((p) => wish.includes(p.slug)).sort((a, b) => wish.indexOf(b.slug) - wish.indexOf(a.slug));
  const loading = mounted && wish.length > 0 && !data;
  const inCart = new Map(cart.map((l) => [l.slug, l.qty]));
  const available = shown.filter((p) => p.priced && p.stock !== "out");
  const addable = available.filter((p) => !inCart.has(p.slug));
  const already = available.length - addable.length;
  const total = round2(available.reduce((n, p) => n + p.finalPrice, 0));

  const addAll = () => {
    for (const p of addable) addToCart(p.slug);
    toast({ text: t.wishlist.addedAll(addable.length), icon: "check", action: { label: t.toast.viewCart, event: OPEN_CART_EVENT } });
  };
  const remove = (slug: string, name: string) => {
    const at = wish.indexOf(slug);
    toggleWish(slug);
    toast({ text: t.wishlist.removed(name), action: { label: t.wishlist.undo, run: () => restoreWish(slug, at) } });
  };

  return (
    <>
      <header className="mt-1 mb-[22px]">
        <h1 className="page-title m-0">{t.wishlist.title}</h1>
        <p className="min-h-[1.6em] mt-1.5 mb-0 text-mut text-[15.5px]" aria-live="polite">{!mounted ? " " : wish.length ? t.wishlist.summary(wish.length) : t.wishlist.emptyLead}</p>
      </header>

      {empty ? (
        <div className="[display:grid] justify-items-center gap-1.5 py-[clamp(36px,6vw,64px)] px-5 text-center border border-dashed border-[color-mix(in_srgb,var(--acc)_30%,var(--line))] rounded-[26px] bg-card">
          <span className="[display:grid] place-items-center w-[104px] h-[104px] mb-2.5 rounded-[50%] bg-blush text-acc" aria-hidden="true"><Icon name="heart" className="size-[46px]" /></span>
          <h2 className="m-0 text-[22px]">{t.wishlist.emptyTitle}</h2>
          <p className="max-w-[30em] m-0 text-mut">{t.wishlist.emptyText}</p>
          <div className="flex flex-wrap justify-center gap-2.5 mt-4 max-tab-xs:w-full">
            <Link className="btn max-tab-xs:w-full" href="/shop">{t.wishlist.shopAll}</Link>
            <Link className="btn ghost max-tab-xs:w-full" href="/offers">{t.wishlist.offers}</Link>
            <Link className="btn ghost max-tab-xs:w-full" href="/skin-quiz">{t.wishlist.quiz}</Link>
          </div>
        </div>
      ) : (
        // tablets and phones: one column, the summary first and compact
        <div className="[display:grid] grid-cols-[minmax(0,1fr)_330px] gap-6 [align-items:start] max-tab-l:grid-cols-[minmax(0,1fr)] max-tab-l:gap-4">
          {!mounted || loading ? (
            // loading: rows the size of the real ones (they pulse, not with reduced motion)
            <div className={list} aria-hidden="true">
              {Array.from({ length: Math.min(Math.max(wish.length, 3), 6) }, (_, i) => <div key={i} className="h-[162px] rounded-[22px] bg-tile animate-[wishlist-skPulse_1.4s_ease-in-out_infinite] motion-reduce:[transition:none] motion-reduce:animate-none" />)}
            </div>
          ) : (
            <ul className={list} aria-label={t.wishlist.listLabel} aria-busy={data?.key !== key}>
              {shown.map((p) => (
                <SavedCard key={p.slug} p={p} deliveryTime={data!.deliveryTime} qty={inCart.get(p.slug) ?? 0} onRemove={() => remove(p.slug, p.name)} />
              ))}
            </ul>
          )}

          {/* the summary card: stays in view on wide screens */}
          <aside className="sticky top-[130px] flex flex-col gap-3.5 p-[22px] rounded-[24px] bg-card border border-line max-tab-l:static max-tab-l:-order-1 max-tab-l:gap-3 max-tab-l:p-4 max-tab-l:rounded-[20px]" aria-labelledby="wish-sum">
            <h2 id="wish-sum" className="m-0 text-[18px] max-tab-l:text-[16px]">{t.wishlist.summaryTitle}</h2>
            <dl className="flex flex-col m-0 max-tab-l:flex-row max-tab-l:flex-wrap">
              <div className={row}><dt className={dt}>{t.wishlist.saved}</dt><dd className={dd}>{mounted ? wish.length : "–"}</dd></div>
              <div className={row}><dt className={dt}>{t.wishlist.available}</dt><dd className={dd}>{data ? available.length : "–"}</dd></div>
              {already > 0 && <div className={row}><dt className={dt}>{t.wishlist.inCart}</dt><dd className={dd}>{already}</dd></div>}
              {available.length > 0 && (
                // the total: under the counts, on its own full-width line on tablets and phones
                <div className="flex items-baseline justify-between gap-3 mt-1 pt-[14px] pb-2.5 [border-top:1px_solid_var(--line)] max-tab-l:flex-[1_0_100%] max-tab-l:gap-0 max-tab-l:mt-3 max-tab-l:pt-3 max-tab-l:pb-0">
                  <dt className="text-ink font-semibold text-[14.5px] max-tab-l:text-[13px]">{t.wishlist.totalAvailable}</dt>
                  <dd className="m-0 text-ink font-bold tabular-nums font-head text-[22px] whitespace-nowrap max-tab-l:text-[20px]">{money(total, locale)}</dd>
                </div>
              )}
            </dl>
            {data && (available.length === 0 ? (
              <p className="m-0 py-3 px-3.5 rounded-[14px] bg-blush2 text-mut text-[14px] leading-[1.6]">{t.wishlist.nothingAvailable}</p>
            ) : addable.length > 0 ? (
              <button type="button" className={`btn ${addAllBtn}`} onClick={addAll}>
                <Icon name="bag" className="size-[18px]" />
                {t.wishlist.addAll(addable.length)}
              </button>
            ) : (
              <button type="button" className={`btn ghost ${addAllBtn}`} onClick={() => window.dispatchEvent(new Event(OPEN_CART_EVENT))}>
                <Icon name="check" className="size-[18px]" />
                {t.wishlist.allInCart}
              </button>
            ))}
            <p className="flex items-start gap-2 m-0 text-mut text-[13.5px] leading-[1.6]"><Icon name="shield" className="size-4 flex-none mt-[3px] text-ok" />{t.wishlist.localNote}</p>
            <div className="flex flex-col pt-1 [border-top:1px_solid_var(--line)] max-tab-l:hidden">
              <Link className={moreLink} href="/offers">{t.wishlist.offers}<Icon name="chev" className={moreChev} /></Link>
              <Link className={moreLink} href="/shop">{t.wishlist.shopAll}<Icon name="chev" className={moreChev} /></Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
