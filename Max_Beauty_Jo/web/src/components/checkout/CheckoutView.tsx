"use client";

import Link from "@/components/Link";
import { useState, useSyncExternalStore } from "react";
import { money, percent } from "@/lib/format";
import type { GovernorateVM, QuoteVM } from "@/lib/mappers";
import { clearCart, endEdit, setCoupon, useSaved, type Saved } from "@/lib/saved";
import { useQuote } from "@/lib/use-quote";
import { Icon } from "../Icon";
import { ProductImage } from "../ProductImage";
import { EditBanner } from "./EditBanner";
import { useLocale, useT, useLocaleRouter } from "@/components/LocaleProvider";

export const LAST_ORDER_KEY = "nadra:last-order";

/** What the success page keeps for this tab: the breakdown, plus what "add more products" needs to reopen the order. */
export interface LastOrder {
  number: string;
  status: string;
  edited: boolean;
  quote: QuoteVM;
  details: { phone: string; name: string; governorate: string; area: string; address: string };
  items: { slug: string; qty: number }[];
}
const PHONE_RE = /^07[789]\d{7}$/;
type Field = "name" | "phone" | "governorate" | "area" | "address";
const FIELDS: Field[] = ["name", "phone", "governorate", "area", "address"];

const focusField = (k: Field) => document.getElementById(`co-${k}`)?.focus();

const useMounted = () => useSyncExternalStore(() => () => {}, () => true, () => false);

/* The shared field styles (demo .fld .err .bad), also used by the tracking form and the consultation form. A field
   in an error state has a red border (the focus ring still wins); name and phone are read-only while a placed order is
   edited (tile background, a plain ring on focus). */
export const FIELD = "flex flex-col gap-1.5 mb-3";
export const FIELD_LABEL = "font-medium text-[14.5px]";
const FIELD_INPUT =
  "min-h-12 border rounded-[12px] bg-bg py-2.5 px-3.5 text-[16px] w-full focus:border-acc focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--acc)_18%,transparent)] focus:[outline:0] [&[readonly]]:bg-tile [&[readonly]]:text-mut [&[readonly]]:cursor-default [&[readonly]]:focus:border-line [&[readonly]]:focus:shadow-none [&[readonly]]:focus:[outline:2px_solid_var(--acc)] [&[readonly]]:focus:outline-offset-2";
export const fieldInput = (bad: boolean) => `${FIELD_INPUT} ${bad ? "border-bad" : "border-line"}`;
export const FIELD_ERR = "text-bad text-[13px] m-0";
/** two fields side by side, one column under 700px */
export const TWO = "[display:grid] grid-cols-[1fr_1fr] gap-3 max-tab:grid-cols-[1fr]";
export const ERRBOX = "text-bad text-[14px] m-0";
export const ROW = "flex justify-between gap-2.5";
export const TOTAL = "font-bold text-[18px]";
/** success page + tracking: the narrow centred column; the big round tick (also on the sent consultation form) */
export const NARROW = "max-w-[780px] mx-auto pt-8 pb-16";
export const OK_CIRCLE = "size-[72px] rounded-[50%] bg-acc text-acc-ink [display:grid] place-items-center mx-auto mb-4";

/* checkout (redesign 2026-12-06): numbered steps on a line that fills in as each is completed, beside a sticky
   summary card. On phones (≤ 600px) the number sits in the card's heading and there is no line between the cards. */
const CARD = "border border-line shadow-[0_18px_40px_-34px_rgba(43,20,38,0.45)] transition-[border-color] duration-200 motion-reduce:[transition:none]";
const NOTE_BOX = "mt-1.5 mb-0 py-2 px-2.5 rounded-[10px] text-[13.5px] leading-[1.55]";
const BAD_T = "text-warn mt-1.5 mb-0 text-[13.5px]";
const CTAG = "self-start mt-0.5 text-[12px] font-semibold py-0.5 px-[9px] rounded-[999px]";
const ASSURE_LI = "flex items-center gap-2.5 text-[14px] font-semibold";
const ASSURE_ICO = "flex-none size-8 p-[7px] rounded-[50%] bg-blush text-acc";

/**
 * Checkout (redesign 2026-12-06): two numbered steps (details, address) that tick off as they're filled in, beside a
 * sticky order summary (lines, coupon, totals, confirm, delivery + cash-on-delivery facts). The governorate select lists
 * names only; the fee shows in the summary's delivery row. Every total comes from Strapi's quote.
 * While a placed order is being edited, the same page saves the changes to that order instead.
 */
export function CheckoutView({ governorates, priceNote }: { governorates: GovernorateVM[]; priceNote: string | null }) {
  const t = useT();
  const mounted = useMounted();
  const saved = useSaved();

  if (!mounted) return <div className="empty my-12 mx-0" aria-busy="true" />;
  if (!saved.cart.length) {
    if (saved.edit) {
      return (
        <div className="grid gap-4 mt-2 mx-0 mb-12 max-w-[640px]">
          <EditBanner edit={saved.edit} hint={false} />
          <p className="note m-0">{t.edit.keepOne}</p>
          <div><Link className="btn" href="/shop">{t.cart.addMore}</Link></div>
        </div>
      );
    }
    return (
      <div className="empty my-12 mx-0">
        <h2>{t.checkout.emptyTitle}</h2>
        <p className="note">{t.checkout.emptyText}</p>
        <Link className="btn" href="/shop">{t.checkout.shop}</Link>
      </div>
    );
  }
  // a new key when an edit starts or ends, so the form starts from that order's details
  return <CheckoutForm key={saved.edit?.number ?? "new"} saved={saved} governorates={governorates} priceNote={priceNote} />;
}

function CheckoutForm({ saved, governorates, priceNote }: { saved: Saved; governorates: GovernorateVM[]; priceNote: string | null }) {
  const locale = useLocale();
  const t = useT();
  const router = useLocaleRouter();
  const edit = saved.edit;
  const [form, setForm] = useState(() =>
    edit
      ? { name: edit.name, phone: edit.phone, governorate: edit.governorate, area: edit.area, address: edit.address }
      : { name: "", phone: "", governorate: "", area: "", address: "" },
  );
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState<string | null>(null);
  const [couponHint, setCouponHint] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const { data, loading, error: quoteError, reason } = useQuote(saved, form.governorate, true);
  const q = data?.quote ?? null;
  const locked = !!edit && (reason === "locked" || reason === "not_found");

  const set = (k: Field, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = () => {
    const e: Partial<Record<Field, string>> = {};
    if (!form.name.trim()) e.name = t.checkout.errors.name;
    if (!PHONE_RE.test(form.phone.replace(/\s/g, ""))) e.phone = t.checkout.errors.phone;
    if (!form.governorate) e.governorate = t.checkout.errors.governorate;
    if (!form.area.trim()) e.area = t.checkout.errors.area;
    if (!form.address.trim()) e.address = t.checkout.errors.address;
    return e;
  };

  const place = async () => {
    const e = validate();
    setErrors(e);
    setFormError(null);
    const first = FIELDS.find((f) => e[f]);
    if (first) {
      setFormError(t.checkout.fixFields);
      focusField(first);
      return;
    }
    if (q?.unavailable.length) {
      setFormError(t.checkout.unavailableItems);
      return;
    }
    setPlacing(true);
    try {
      const res = edit
        ? await fetch(`/api/orders/edit?locale=${locale}`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ number: edit.number, phone: edit.phone, items: saved.cart, governorate: form.governorate, area: form.area, address: form.address }),
          })
        : await fetch(`/api/checkout?locale=${locale}`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              items: saved.cart,
              // only a coupon the quote accepted is sent
              coupon: q?.coupon?.code ?? "",
              governorate: form.governorate,
              name: form.name,
              phone: form.phone,
              area: form.area,
              address: form.address,
            }),
          });
      const j = await res.json();
      if (!res.ok) {
        const field = j?.error?.field as Field | undefined;
        if (field && FIELDS.includes(field)) {
          setErrors((x) => ({ ...x, [field]: j.error.message }));
          focusField(field);
        }
        setFormError(j?.error?.message ?? t.checkout.unavailable);
        return;
      }
      const order = j.order as { number: string; status?: string; quote: QuoteVM };
      const last: LastOrder = {
        number: order.number,
        status: order.status ?? "received",
        edited: !!edit,
        quote: order.quote,
        details: { phone: form.phone.replace(/\s/g, ""), name: form.name, governorate: form.governorate, area: form.area, address: form.address },
        items: order.quote.lines.map((l) => ({ slug: l.slug, qty: l.quantity })),
      };
      sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(last));
      if (edit) endEdit();
      else clearCart();
      router.push(`/checkout/success?order=${encodeURIComponent(order.number)}${edit ? "&edited=1" : ""}`);
    } catch {
      setFormError(t.checkout.unavailable);
    } finally {
      setPlacing(false);
    }
  };

  const fld = (k: Field, label: string, input: React.ReactNode) => (
    <div className={FIELD}>
      <label htmlFor={`co-${k}`} className={FIELD_LABEL}>{label}</label>
      {input}
      {errors[k] && <p id={`co-${k}-err`} className={FIELD_ERR} role="alert">{errors[k]}</p>}
    </div>
  );
  const common = (k: Field) => ({
    id: `co-${k}`,
    className: fieldInput(!!errors[k]),
    value: form[k],
    "aria-invalid": !!errors[k] || undefined,
    "aria-describedby": errors[k] ? `co-${k}-err` : undefined,
  });

  const couponValue = couponInput ?? saved.coupon;
  const applyCoupon = () => {
    const code = couponValue.trim();
    setCouponHint(code ? null : t.checkout.couponEmpty);
    setCoupon(code);
    setCouponInput(null);
  };

  const okNames = q ? q.lines.filter((l) => l.couponDiscount > 0).map((l) => l.name) : [];
  // a step is ticked once everything in it is filled in (the same checks as on submit)
  const doneYou = !!form.name.trim() && PHONE_RE.test(form.phone.replace(/\s/g, ""));
  const doneAddress = !!form.governorate && !!form.area.trim() && !!form.address.trim();
  const pieces = saved.cart.reduce((n, l) => n + l.qty, 0);

  const step = (n: number, done: boolean, id: string, title: string, body: React.ReactNode) => (
    // the line from this step's number to the next one (::before): accent once the step is done
    <li
      className={`group/step relative ps-15 max-tab-xs:ps-0 before:content-[''] before:absolute before:inset-s-[19px] before:top-16 before:-bottom-[22px] before:w-0.5 before:rounded-[2px] before:transition-[background] before:duration-300 last:before:hidden max-tab-xs:before:hidden motion-reduce:before:[transition:none] ${done ? "before:bg-acc" : "before:bg-line"}`}
    >
      <span
        className={`absolute inset-s-0 top-5 z-1 [display:grid] place-items-center size-10 rounded-[50%] border-2 font-head font-bold text-[16px] leading-none [transition:background_0.2s,border-color_0.2s,color_0.2s] max-tab-xs:inset-s-4 max-tab-xs:top-[18px] max-tab-xs:size-[34px] max-tab-xs:text-[15px] motion-reduce:[transition:none] ${done ? "bg-acc border-acc text-acc-ink" : "bg-card border-line text-mut group-focus-within/step:border-acc group-focus-within/step:text-acc"}`}
        aria-hidden="true"
      >
        {done ? <Icon name="check" className="size-5 max-tab-xs:size-[17px]" /> : n}
      </span>
      <section
        className={`${CARD} bg-card rounded-[22px] pt-5 px-6 pb-2.5 max-tab-xs:pt-[18px] max-tab-xs:px-4 max-tab-xs:pb-1.5 group-focus-within/step:border-[color-mix(in_srgb,var(--acc)_35%,var(--line))]`}
        aria-labelledby={id}
      >
        <h2 id={id} className="flex items-center min-h-10 mb-3.5 text-[20px] max-tab-xs:min-h-[34px] max-tab-xs:ps-[46px] max-tab-xs:text-[18px]">
          {title}
          {done && <span className="absolute w-px h-px overflow-hidden [clip-path:inset(50%)] whitespace-nowrap"> ({t.checkout.stepDone})</span>}
        </h2>
        {body}
      </section>
    </li>
  );

  return (
    <div className="[display:grid] grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] gap-9 [align-items:start] pt-2 pb-16 max-tab-l:grid-cols-[1fr]">
      <div>
        {edit && <div className="mb-4"><EditBanner edit={edit} locked={locked} onCancel={() => router.push("/")} /></div>}
        <ol className="list-none m-0 p-0 [display:grid] gap-[18px]">
          {step(1, doneYou, "co-h-you", t.checkout.you, (
            <>
              <div className={TWO}>
                {fld("name", t.checkout.name, <input {...common("name")} autoComplete="name" readOnly={!!edit} onChange={(e) => set("name", e.target.value)} />)}
                {fld("phone", t.checkout.phone, <input {...common("phone")} inputMode="tel" dir="ltr" placeholder="07XXXXXXXX" autoComplete="tel" readOnly={!!edit} onChange={(e) => set("phone", e.target.value)} />)}
              </div>
              {edit && <p className="note m-0">{t.edit.fixedNote}</p>}
            </>
          ))}
          {step(2, doneAddress, "co-h-address", t.checkout.address, (
            <>
              <div className={TWO}>
                {fld(
                  "governorate",
                  t.checkout.governorate,
                  // the name only (owner's request 2026-12-06): the fee shows in the summary's delivery row once picked
                  <select {...common("governorate")} onChange={(e) => set("governorate", e.target.value)}>
                    <option value="">{t.checkout.chooseGovernorate}</option>
                    {governorates.map((g) => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>,
                )}
                {fld("area", t.checkout.area, <input {...common("area")} placeholder={t.checkout.areaPlaceholder} autoComplete="address-level2" onChange={(e) => set("area", e.target.value)} />)}
              </div>
              {fld("address", t.checkout.street, <textarea {...common("address")} rows={2} placeholder={t.checkout.streetPlaceholder} autoComplete="street-address" onChange={(e) => set("address", e.target.value)} />)}
            </>
          ))}
        </ol>
      </div>

      <aside className="sticky top-[130px] max-tab-l:static" aria-labelledby="co-h-sum">
        {/* dimmed while a new quote loads */}
        <div
          className={`${CARD} rounded-[24px] bg-[linear-gradient(180deg,var(--blush2),var(--card)_160px)] pt-[22px] px-[22px] pb-[18px] max-tab-xs:pt-[18px] max-tab-xs:px-4 max-tab-xs:pb-4 ${loading ? "opacity-60" : ""}`}
          aria-busy={loading}
        >
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 id="co-h-sum" className="m-0 text-[20px]">{t.checkout.summary}</h2>
            <span className="flex-none py-1 px-3 rounded-[999px] border border-line bg-card text-acc text-[13px] font-semibold">{t.checkout.pieces(pieces)}</span>
          </div>
          {!q ? (
            <p className="note">{locked ? t.edit.lockedNote : quoteError && !loading ? quoteError : t.cart.loading}</p>
          ) : (
            <>
              <ul className="[display:grid] gap-3.5 m-0 px-0 pt-0 pb-4 list-none">
                {q.lines.map((l) => (
                  <li key={l.slug} className="[display:grid] grid-cols-[64px_minmax(0,1fr)_auto] gap-3 [align-items:start]">
                    <span className="relative size-16">
                      <span className="block w-full h-full overflow-hidden rounded-[14px] border border-line bg-tile *:block *:w-full *:h-full">
                        <ProductImage image={l.image} bottle={l.bottle} sizes="64px" />
                      </span>
                      <span className="absolute -top-[7px] -inset-e-[7px] min-w-[22px] h-[22px] px-1.5 rounded-[999px] bg-ink text-bg font-body font-bold text-[12px] leading-[22px] text-center" aria-hidden="true">
                        {l.quantity}
                      </span>
                    </span>
                    <div className="flex flex-col gap-[3px] min-w-0 text-[14px]">
                      <b className="line-clamp-2 leading-[1.45]">{l.name}</b>
                      <span className="note">{t.checkout.qty(l.quantity)}</span>
                      {l.couponDiscount > 0 && q.coupon && (
                        <span className={`${CTAG} bg-[color-mix(in_srgb,var(--ok)_14%,transparent)] text-ok`}>
                          {t.checkout.couponTag(percent(q.coupon.percent), "")}<bdi dir="ltr">{q.coupon.code}</bdi>
                        </span>
                      )}
                      {q.coupon && !l.couponEligible && <span className={`${CTAG} bg-blush2 text-mut`}>{t.checkout.excludedTag(percent(l.discountPercent))}</span>}
                    </div>
                    <span className="flex flex-col items-end text-[14.5px] whitespace-nowrap">
                      {l.couponDiscount > 0 ? (
                        <>
                          <s className="text-mut text-[12.5px]">{money(l.lineTotal, locale)}</s>
                          <b className="text-ok">{money(l.lineAfterCoupon, locale)}</b>
                        </>
                      ) : (
                        <b>{money(l.lineTotal, locale)}</b>
                      )}
                    </span>
                  </li>
                ))}
              </ul>

              {edit ? (
                (q.coupon || q.couponError) && <p className={`${NOTE_BOX} bg-blush2`}>{t.edit.couponKept}</p>
              ) : (
                <div className="pt-3.5 pb-1 [border-top:1px_dashed_var(--line)]">
                  <div className="flex items-center gap-2 ps-3 pe-1 border border-line rounded-[14px] bg-card [transition:border-color_0.15s,box-shadow_0.15s] focus-within:border-acc focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--acc)_18%,transparent)] motion-reduce:[transition:none]">
                    <Icon name="tag" className="flex-none size-[18px] text-acc" />
                    <input
                      className="flex-1 min-w-0 min-h-12 [border:0] [background:none] text-[16px] [outline:0] text-inherit"
                      value={couponValue}
                      dir="ltr"
                      placeholder={t.checkout.couponPlaceholder}
                      aria-label={t.checkout.couponLabel}
                      onChange={(e) => setCouponInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), applyCoupon())}
                    />
                    <button type="button" className="btn ghost sm min-h-10" onClick={applyCoupon}>{t.checkout.apply}</button>
                  </div>
                  {saved.coupon && (
                    <button type="button" className="[border:0] [background:none] text-mut text-[13px] underline p-1 mt-1.5 min-h-8" onClick={() => { setCoupon(""); setCouponInput(null); }}>
                      {t.checkout.removeCoupon}
                    </button>
                  )}
                </div>
              )}
              <div aria-live="polite">
                {couponHint && <p className={BAD_T}>{couponHint}</p>}
                {(saved.coupon || edit) && q.couponError && <p className={`${NOTE_BOX} bg-blush2`}><span className="text-warn m-0 text-[13.5px]">{q.couponError}</span></p>}
                {q.coupon && q.discount > 0 && (
                  <p className={`${NOTE_BOX} bg-[color-mix(in_srgb,var(--ok)_12%,transparent)] text-ok flex gap-1.5 items-start`}>
                    <Icon name="check" className="size-4 mt-0.5" />
                    <span>
                      {t.checkout.couponOk.applied} <b dir="ltr">{q.coupon.code}</b> {t.checkout.couponOk.pct(percent(q.coupon.percent))} {t.checkout.couponOk.saved}{" "}
                      <b>{money(q.discount, locale)}</b> {t.checkout.couponOk.on(okNames.join(t.common.sep))}
                    </span>
                  </p>
                )}
                {q.excludedMessage && q.excludedNames.length > 0 && (q.coupon || (!saved.coupon && !edit)) && (
                  <p className={`${NOTE_BOX} bg-blush2`}>{q.coupon ? t.checkout.excludedNote(q.excludedMessage, q.excludedNames.join(t.common.sep)) : q.excludedMessage}</p>
                )}
              </div>

              <div className="[display:grid] gap-2.5 mt-3 pt-3.5 [border-top:1px_dashed_var(--line)]">
                <div className={ROW}><span>{t.checkout.subtotal}</span><span>{money(q.subtotal, locale)}</span></div>
                {q.discount > 0 && q.coupon && (
                  <div className={ROW}><span>{t.checkout.couponDiscount(q.coupon.code)}</span><span className="text-ok">−{money(q.discount, locale)}</span></div>
                )}
                <div className={ROW} data-testid="delivery-row">
                  <span>{t.checkout.deliveryRow(q.governorate)}</span>
                  <span>{q.deliveryFee !== null ? money(q.deliveryFee, locale) : <span className="note">{t.checkout.chooseGovernorate}</span>}</span>
                </div>
                <div className={`${ROW} ${TOTAL} items-baseline mt-0.5 pt-3 border-t border-t-line`} data-testid="total-row">
                  <span>{t.checkout.total}</span>
                  <span className="text-acc font-head text-[24px]">{money(q.total, locale)}</span>
                </div>
                <p className="note m-0">{[priceNote, t.checkout.feeNote].filter(Boolean).join(". ")}</p>
                {formError && <p className={ERRBOX} role="alert">{formError}</p>}
                <button
                  type="button"
                  className="btn w-full min-h-[54px] mt-1 text-[17px] shadow-[0_14px_28px_-16px_color-mix(in_srgb,var(--acc)_75%,transparent)]"
                  disabled={placing || locked}
                  onClick={place}
                >
                  {edit ? (placing ? t.edit.saving : t.edit.save) : placing ? t.checkout.placing : t.checkout.place}
                </button>
              </div>
              <ul className="[display:grid] gap-2 mt-3.5 mb-0 pt-3.5 px-0 border-t border-t-line list-none">
                <li className={ASSURE_LI}><Icon name="truck" className={ASSURE_ICO} />{t.checkout.delivery(q.deliveryTime)}</li>
                <li className={ASSURE_LI}><Icon name="bag" className={ASSURE_ICO} />{t.checkout.cod}</li>
              </ul>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
