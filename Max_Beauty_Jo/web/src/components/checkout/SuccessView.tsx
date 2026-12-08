"use client";

import Link from "@/components/Link";
import { useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import { money } from "@/lib/format";
import type { TrackedOrderVM } from "@/lib/mappers";
import { Icon } from "../Icon";
import { LAST_ORDER_KEY, NARROW, OK_CIRCLE, ROW, TOTAL, type LastOrder } from "./CheckoutView";
import { OrderTimeline } from "./OrderTimeline";
import { openOrderForEdit } from "./TrackView";
import { useLocale, useT } from "@/components/LocaleProvider";

const readLast = () => {
  try {
    return sessionStorage.getItem(LAST_ORDER_KEY);
  } catch {
    return null;
  }
};

/**
 * /checkout/success?order=… (&edited=1 after saving changes): the order number and its money breakdown, kept in
 * this tab's session, plus "add more products", which reopens the order for editing while it is still editable.
 */
export function SuccessView() {
  const locale = useLocale();
  const t = useT();
  const params = useSearchParams();
  const number = params.get("order") ?? "";
  const edited = params.get("edited") === "1";
  const raw = useSyncExternalStore(() => () => {}, readLast, () => null);
  let order: LastOrder | null = null;
  try {
    const o = raw ? (JSON.parse(raw) as LastOrder) : null;
    if (o && o.number === number && o.quote) order = o;
  } catch {
    order = null;
  }
  const q = order?.quote;
  const status = (order?.status ?? "received") as TrackedOrderVM["status"];
  const canEdit = !!order?.details && (status === "received" || status === "preparing");
  return (
    <div className={`${NARROW} text-center`}>
      <div className={OK_CIRCLE}><Icon name="check" className="size-9" /></div>
      <h1 className="page-title">{edited ? t.edit.savedTitle : t.success.title}</h1>
      <p className="lead mx-auto">
        {q ? t.success.lead(number, q.deliveryTime) : <>{t.success.number} <b dir="ltr">{number}</b></>}
      </p>
      {q && (
        <div className="bg-card border border-line rounded-[20px] p-5 text-start max-w-[420px] mt-0 mx-auto mb-4.5 grid gap-2">
          <div className={ROW}><span>{t.checkout.subtotal}</span><span>{money(q.subtotal, locale)}</span></div>
          {q.discount > 0 && q.coupon && <div className={ROW}><span>{t.checkout.couponDiscount(q.coupon.code)}</span><span className="text-ok">−{money(q.discount, locale)}</span></div>}
          <div className={ROW}><span>{t.checkout.deliveryRow(q.governorate)}</span><span>{money(q.deliveryFee ?? 0, locale)}</span></div>
          <div className={`${ROW} ${TOTAL}`}><span>{t.checkout.total}</span><span>{money(q.total, locale)}</span></div>
        </div>
      )}
      <OrderTimeline status={status} />
      <p className="note">{t.success.keep}</p>
      {canEdit && <p className="note mt-0">{t.edit.startHint}</p>}
      <div className="cta justify-center">
        {canEdit && order && (
          <button type="button" className="btn ghost" onClick={() => openOrderForEdit({ number: order.number, ...order.details }, order.items.map((i) => ({ slug: i.slug, quantity: i.qty })))}>
            <Icon name="plus" />
            {t.cart.addMore}
          </button>
        )}
        <Link className="btn" href={`/track-order?number=${encodeURIComponent(number)}`}>{t.success.track}</Link>
        <Link className="btn ghost" href="/">{t.success.home}</Link>
      </div>
    </div>
  );
}
