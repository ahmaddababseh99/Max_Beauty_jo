"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { money } from "@/lib/format";
import type { TrackedOrderVM } from "@/lib/mappers";
import { addToCart, startEdit } from "@/lib/saved";
import { OPEN_CART_EVENT } from "@/lib/events";
import { Icon } from "../Icon";
import { OrderTimeline } from "./OrderTimeline";
import { FIELD_LABEL, ROW, TOTAL, fieldInput } from "./CheckoutView";
import { useLocale, useT } from "@/components/LocaleProvider";

/** Loads a placed order into the cart for editing and opens the cart (the shopper's own cart is kept aside). */
export function openOrderForEdit(
  order: { number: string; phone: string; name: string; governorate: string; area: string; address: string },
  items: { slug: string | null; quantity: number }[],
) {
  startEdit(order, items.flatMap((i) => (i.slug ? [{ slug: i.slug, qty: Math.min(20, i.quantity) }] : [])));
  window.dispatchEvent(new Event(OPEN_CART_EVENT));
}

/** /track-order: order number + phone (no accounts). While the order is received/preparing it can be edited. */
export function TrackView() {
  const locale = useLocale();
  const t = useT();
  const [number, setNumber] = useState(useSearchParams().get("number") ?? "");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<TrackedOrderVM | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [checkedPhone, setCheckedPhone] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`/api/track?number=${encodeURIComponent(number.trim())}&phone=${encodeURIComponent(phone.replace(/\s/g, ""))}&locale=${locale}`);
      const j = await r.json();
      if (!r.ok) {
        setOrder(null);
        setError(j?.error?.message ?? t.checkout.unavailable);
      } else {
        setOrder(j.order);
        setCheckedPhone(phone.replace(/\s/g, ""));
      }
    } catch {
      setError(t.checkout.unavailable);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[720px] mx-auto pt-8 pb-16">
      <h1 className="page-title">{t.track.title}</h1>
      <p className="lead">{t.track.lead}</p>
      <form className="[display:grid] grid-cols-[1fr_1fr_auto] gap-3 [align-items:end] max-tab:grid-cols-[1fr]" onSubmit={submit} noValidate>
        <div className="flex flex-col gap-1.5 m-0">
          <label htmlFor="t-no" className={FIELD_LABEL}>{t.track.number}</label>
          <input id="t-no" className={fieldInput(false)} value={number} dir="ltr" placeholder="NA-12345" autoComplete="off" onChange={(e) => setNumber(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5 m-0">
          <label htmlFor="t-ph" className={FIELD_LABEL}>{t.track.phone}</label>
          <input id="t-ph" className={fieldInput(false)} value={phone} dir="ltr" inputMode="tel" placeholder="07XXXXXXXX" autoComplete="tel" onChange={(e) => setPhone(e.target.value)} />
        </div>
        <button className="btn" disabled={busy}>{busy ? t.track.searching : t.track.submit}</button>
      </form>
      <div aria-live="polite">
        {error && <p className="text-bad text-[14px] mt-3.5 mx-0 mb-0" role="alert">{error}</p>}
        {order && (
          <div className="border border-line rounded-[18px] p-4 bg-card mt-4.5">
            <div className="flex justify-between flex-wrap gap-2">
              <span>
                <b dir="ltr">{order.number}</b>
                {order.edited && <span className="note"> · {t.edit.edited}</span>}
              </span>
              <span className="note">
                {[new Date(order.createdAt).toLocaleDateString(t.common.dateLocale), order.governorate, t.checkout.cod].filter(Boolean).join(" · ")}
              </span>
              <b>{money(order.total, locale)}</b>
            </div>
            <OrderTimeline status={order.status} />
            <ul className="mt-0 mx-0 mb-3 ps-4.5 text-[14.5px]">
              {order.items.map((i, k) => <li key={k}>{i.name} × {i.quantity} · {money(i.lineTotal, locale)}</li>)}
            </ul>
            <div className="grid gap-1.5 max-w-[360px]">
              <div className={ROW}><span>{t.checkout.subtotal}</span><span>{money(order.subtotal, locale)}</span></div>
              {order.discount > 0 && <div className={ROW}><span>{t.checkout.couponDiscount(order.couponCode ?? "")}</span><span className="text-ok">−{money(order.discount, locale)}</span></div>}
              <div className={ROW}><span>{t.checkout.deliveryRow(order.governorate)}</span><span>{money(order.deliveryFee, locale)}</span></div>
              <div className={`${ROW} ${TOTAL}`}><span>{t.checkout.total}</span><span>{money(order.total, locale)}</span></div>
            </div>
            {order.editable ? (
              <p className="note mt-3.5 mx-0 mb-0">{t.edit.startHint}</p>
            ) : (
              order.status === "out_for_delivery" && <p className="note mt-3.5 mx-0 mb-0">{t.edit.lockedNote}</p>
            )}
            <div className="cta mt-3.5">
              {order.editable && (
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => {
                    openOrderForEdit(
                      { number: order.number, phone: checkedPhone, name: order.name, governorate: order.governorateId ?? "", area: order.area, address: order.address },
                      order.items,
                    );
                  }}
                >
                  <Icon name="pencil" />
                  {t.edit.start}
                </button>
              )}
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => {
                  order.items.forEach((i) => i.slug && addToCart(i.slug, i.quantity));
                  window.dispatchEvent(new Event(OPEN_CART_EVENT));
                }}
              >
                <Icon name="refresh" />
                {t.track.reorder}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
