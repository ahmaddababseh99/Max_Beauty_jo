"use client";

import Link from "@/components/Link";
import { useEffect, useRef, useState } from "react";
import { OPEN_CART_EVENT } from "@/lib/events";
import { money, percent } from "@/lib/format";
import { removeLines, setQty, useSaved } from "@/lib/saved";
import { toast } from "@/lib/toast";
import { useQuote } from "@/lib/use-quote";
import { Icon } from "../Icon";
import { EditBanner } from "../checkout/EditBanner";
import { ProductImage } from "../ProductImage";
import { useLocale, useT } from "@/components/LocaleProvider";

// Styling ported from the demo's cart drawer (.drawer .dh .db .df .ci .row, as Tailwind utilities).
// `[display:grid]`, not `grid`: the shared `.grid` class (globals.css) would add its own columns and gap.
const DB = "flex-1 overflow-auto py-4 px-[18px] flex flex-col gap-3.5";
const ROW = "flex justify-between gap-2.5";
const QTY_BTN =
  "w-[34px] h-[34px] [border:0] bg-transparent [display:grid] place-items-center text-inherit disabled:opacity-40 disabled:cursor-not-allowed";

/** Cart drawer (demo #cart): server-priced lines, stock caps, conflict warnings. Also edits a placed order. */
export function CartDrawer() {
  const locale = useLocale();
  const t = useT();
  const saved = useSaved();
  const [open, setOpen] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const opener = useRef<Element | null>(null);
  const { data, loading, reason } = useQuote(saved, "", open && saved.cart.length > 0);
  const edit = saved.edit;
  const locked = !!edit && (reason === "locked" || reason === "not_found");
  const q = data?.quote ?? null;
  const count = saved.cart.reduce((n, c) => n + c.qty, 0);

  useEffect(() => {
    const onOpen = () => {
      opener.current = document.activeElement;
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener(OPEN_CART_EVENT, onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_CART_EVENT, onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  useEffect(() => {
    if (open) closeBtn.current?.focus();
    else if (opener.current instanceof HTMLElement) opener.current.focus();
  }, [open]);

  // keep the saved cart in step with what Strapi can sell: cap quantities, drop products that are gone
  useEffect(() => {
    if (!q) return;
    const capped = q.lines.filter((l) => l.adjusted);
    capped.forEach((l) => setQty(l.slug, l.quantity));
    if (q.unavailable.length) {
      removeLines(q.unavailable.map((u) => u.slug));
      toast({ text: t.cart.removedUnavailable(q.unavailable.map((u) => u.name).join(t.common.sep)) });
    } else if (capped.length) toast({ text: t.toast.maxQty });
  }, [q, t]);

  const close = () => setOpen(false);
  const inc = (slug: string, qty: number, maxReached: boolean) => (maxReached ? toast({ text: t.toast.maxQty }) : setQty(slug, qty + 1));

  return (
    <>
      <div
        className={`fixed inset-0 bg-[rgba(20,6,14,0.45)] z-55 [transition:opacity_0.2s] ${open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
        aria-hidden="true"
        onClick={close}
      />
      <aside
        className={`fixed top-0 bottom-0 inset-e-0 w-[min(440px,100vw)] bg-bg z-60 flex flex-col [box-shadow:0_0_40px_rgba(0,0,0,0.2)] ${open ? "[transform:none] visible [transition:transform_0.25s]" : "[transform:translateX(calc(105%_*_var(--x-fwd)))] invisible [transition:transform_0.25s,visibility_0s_0.25s]"}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
      >
        <div className="flex justify-between items-center py-3.5 px-[18px] [border-bottom:1px_solid_var(--line)]">
          <h2 id="cart-title" className="text-[18px] font-medium">{t.cart.title(count)}</h2>
          <button ref={closeBtn} type="button" className="btn ghost sm [border:0] w-11 h-11 p-0" aria-label={t.a11y.close} onClick={close}>
            <Icon name="x" />
          </button>
        </div>

        {!saved.cart.length ? (
          <div className={DB}>
            {edit && <EditBanner edit={edit} hint={false} />}
            {edit ? (
              <div className="empty mt-2">
                <p className="note">{t.edit.keepOne}</p>
                <div className="cta justify-center">
                  <Link className="btn sm" href="/shop" onClick={close}>{t.cart.addMore}</Link>
                </div>
              </div>
            ) : (
            <div className="empty mt-5">
              <h3>{t.cart.emptyTitle}</h3>
              <p className="note">{t.cart.emptyText}</p>
              <div className="cta justify-center">
                <Link className="btn sm" href="/skin-quiz" onClick={close}>{t.cart.startQuiz}</Link>
                <Link className="btn ghost sm" href="/shop" onClick={close}>{t.cart.shop}</Link>
              </div>
            </div>
            )}
          </div>
        ) : (
          <>
            <div className={`${DB} ${loading ? "opacity-65 [transition:opacity_0.15s]" : ""}`} aria-busy={loading}>
              {edit && <EditBanner edit={edit} locked={locked} />}
              {data?.conflicts.map((c, i) => (
                <div key={i} className="flex gap-2.5 bg-[color-mix(in_srgb,var(--warn)_12%,transparent)] rounded-[14px] p-3 text-[14.5px]">
                  <Icon name="alert" className="text-warn" />
                  <div>
                    <b>{c.a}</b> ({c.aProduct}) {t.common.and}<b>{c.b}</b> ({c.bProduct}): {t.cart.conflict}
                  </div>
                </div>
              ))}
              {!q && !locked && <p className="note">{t.cart.loading}</p>}
              {q?.lines.map((l) => (
                <div key={l.slug} className="[display:grid] grid-cols-[72px_minmax(0,1fr)] gap-3">
                  <Link
                    className="w-[72px] h-[72px] bg-tile not-focus-visible:rounded-[12px] overflow-hidden block [&>*]:w-full [&>*]:h-full [&>*]:block"
                    href={`/products/${l.slug}`}
                    onClick={close}
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    <ProductImage image={l.image} bottle={l.bottle} sizes="72px" />
                  </Link>
                  <div className="flex flex-col gap-1 text-[14px]">
                    <Link className="font-semibold no-underline leading-[1.35]" href={`/products/${l.slug}`} onClick={close}>{l.name}</Link>
                    <span className="note">
                      {[l.brand, l.discountPercent > 0 ? t.cart.ownDiscount(percent(l.discountPercent)) : null].filter(Boolean).join(" · ")}
                      {l.stock === "low" && <> · <span className="text-warn">{t.cart.lowStock}</span></>}
                    </span>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center [border:1px_solid_var(--line)] rounded-[999px] h-[38px] bg-card" role="group" aria-label={`${t.a11y.quantity}: ${l.name}`}>
                        <button type="button" className={QTY_BTN} aria-label={t.a11y.increase} aria-disabled={l.maxReached} onClick={() => inc(l.slug, l.quantity, l.maxReached)}>
                          <Icon name="plus" className="size-[18px]" />
                        </button>
                        <output className="min-w-[26px] text-center font-semibold">{l.quantity}</output>
                        <button type="button" className={QTY_BTN} aria-label={t.a11y.decrease} onClick={() => setQty(l.slug, l.quantity - 1)}>
                          <Icon name="minus" className="size-[18px]" />
                        </button>
                      </div>
                      <b className="text-[15px]">{money(l.lineTotal, locale)}</b>
                    </div>
                    <button type="button" className="[border:0] bg-transparent text-mut text-[13px] underline p-1 self-start min-h-8" aria-label={t.cart.removeItem(l.name)} onClick={() => setQty(l.slug, 0)}>
                      {t.cart.remove}
                    </button>
                  </div>
                </div>
              ))}
              {!locked && (
                // "إضافة منتجات أخرى": back to the shop, under the lines (.btn.sm's height and .btn's gap win, as before)
                <Link className="btn ghost sm self-start" href="/shop" onClick={close}>
                  <Icon name="plus" className="size-[18px]" />
                  {t.cart.addMore}
                </Link>
              )}
            </div>
            <div className="[border-top:1px_solid_var(--line)] py-4 px-[18px] flex flex-col gap-2.5">
              {q && (
                <>
                  <div className={ROW}><span>{t.cart.subtotal}</span><b>{money(q.subtotal, locale)}</b></div>
                  {q.discount > 0 && q.coupon && (
                    <div className={ROW}><span>{t.cart.discount(q.coupon.code)}</span><b className="text-ok">−{money(q.discount, locale)}</b></div>
                  )}
                </>
              )}
              <div className={`${ROW} note`}>{q && <span>{t.cart.delivery(q.deliveryTime)}</span>}<span>{t.cart.feeNext}</span></div>
              {!locked && <Link className="btn w-full" href="/checkout" onClick={close}>{edit ? t.cart.saveEdit : t.cart.checkout}</Link>}
            </div>
          </>
        )}
      </aside>
    </>
  );
}
