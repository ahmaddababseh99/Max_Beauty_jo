"use client";

import Link from "@/components/Link";
import { useState } from "react";
import { ERRBOX, FIELD, FIELD_ERR, FIELD_LABEL, OK_CIRCLE, TWO, fieldInput } from "../checkout/CheckoutView";
import { Icon } from "../Icon";
import { SvgIcon } from "../SvgIcon";
import { useLocale, useT } from "@/components/LocaleProvider";

type Field = "name" | "phone" | "photo";
const PHONE_RE = /^07[789]\d{7}$/;
const CHANNEL_ICON = { whatsapp: "chat", call: "phone" } as const;

/* The form card (the text fields use the checkout's shared field styles). */
const CARD = "border border-line rounded-[24px] bg-card shadow-[0_24px_50px_-36px_rgba(43,20,38,0.45)]";
/** a part of the form (your details · your skin): a line above each part, except right under the title */
const PART = "m-0 pt-4 px-0 pb-1 [border-inline:0] [border-bottom:0] min-w-0";
const PART_LEGEND = "float-start w-full mb-3 p-0 text-acc text-[13.5px] font-bold";
const CHOICE = "mx-0 mb-3.5 p-0 [border:0] min-w-0";
const CHOICE_LEGEND = "mb-2 p-0 text-[14.5px] font-medium";
/* radio cards and chips: the input stays (screen readers, keyboard), visually hidden; the card shows the choice and
   the keyboard focus; on devices that hover, an unchosen one gets a soft accent border */
const RADIO = "absolute opacity-0 w-px h-px pointer-events-none";
const PICKABLE =
  "relative border border-line bg-bg cursor-pointer [transition:border-color_0.15s,background_0.15s,color_0.15s] has-checked:border-acc has-focus-visible:[outline:3px_solid_var(--acc)] has-focus-visible:outline-offset-2 can-hover:not-has-checked:hover:border-[color-mix(in_srgb,var(--acc)_45%,var(--line))] motion-reduce:[transition:none]";
const CHIP_ICO = "flex-none size-[18px] text-acc group-has-checked/chip:text-acc-ink";

/**
 * Consultation request (Strapi "Consultation requests"), with an optional skin photo. Redesign 2026-12-06: grouped
 * in two parts (your details · your skin); the concern as chips with the concern's icon (one choice, "general routine"
 * last), the contact way as two cards, the photo as a drop zone that shows the chosen file's name.
 */
export function ConsultForm({ title, concerns, successTitle, successText }: {
  title: string | null;
  concerns: { name: string; iconSvg: string }[];
  successTitle: string | null;
  successText: string | null;
}) {
  const t = useT();
  const locale = useLocale();
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [photoName, setPhotoName] = useState<string | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const err: Partial<Record<Field, string>> = {};
    if (!String(form.get("name") ?? "").trim()) err.name = t.consult.errors.name;
    if (!PHONE_RE.test(String(form.get("phone") ?? "").replace(/\s/g, ""))) err.phone = t.consult.errors.phone;
    const photo = form.get("photo");
    if (photo instanceof File && photo.size > 5 * 1024 * 1024) err.photo = t.consult.errors.photoSize;
    setErrors(err);
    setFormError(null);
    const first = (["name", "phone", "photo"] as Field[]).find((f) => err[f]);
    if (first) {
      document.getElementById(`k-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      const r = await fetch(`/api/consultation?locale=${locale}`, { method: "POST", body: form });
      const j = await r.json().catch(() => null);
      if (!r.ok) {
        const field = j?.error?.field as Field | undefined;
        if (field) setErrors({ [field]: j.error.message });
        setFormError(j?.error?.message ?? t.checkout.unavailable);
        return;
      }
      setDone(true);
    } catch {
      setFormError(t.checkout.unavailable);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className={`${CARD} px-[clamp(18px,2.4vw,26px)] py-9 text-center`} role="status">
        <div className={OK_CIRCLE}><Icon name="check" className="size-9" /></div>
        {successTitle && <h2>{successTitle}</h2>}
        {successText && <p className="note">{successText}</p>}
        <Link className="btn sm" href="/skin-quiz">{t.consult.quizNow}</Link>
      </div>
    );
  }

  const fieldProps = (k: Field) => ({ id: `k-${k}`, name: k, "aria-invalid": !!errors[k] || undefined, "aria-describedby": errors[k] ? `k-${k}-err` : undefined });
  const errorFor = (k: Field) => errors[k] && <p id={`k-${k}-err`} className={FIELD_ERR} role="alert">{errors[k]}</p>;

  return (
    <form className={`${CARD} p-[clamp(18px,2.4vw,26px)]`} onSubmit={submit} noValidate>
      {title && <h2 className="mb-1.5 text-[22px]">{title}</h2>}

      <fieldset className={`${PART} ${title ? "[border-top:0]" : "[border-top:1px_solid_var(--line)]"}`}>
        <legend className={PART_LEGEND}>{t.consult.you}</legend>
        <div className={`${TWO} clear-both`}>
          <div className={FIELD}>
            <label htmlFor="k-name" className={FIELD_LABEL}>{t.consult.name}</label>
            <input {...fieldProps("name")} className={fieldInput(!!errors.name)} autoComplete="name" required />
            {errorFor("name")}
          </div>
          <div className={FIELD}>
            <label htmlFor="k-phone" className={FIELD_LABEL}>{t.consult.phone}</label>
            <input {...fieldProps("phone")} className={fieldInput(!!errors.phone)} inputMode="tel" dir="ltr" placeholder="07XXXXXXXX" autoComplete="tel" required />
            {errorFor("phone")}
          </div>
        </div>
        <fieldset className={CHOICE}>
          <legend className={CHOICE_LEGEND}>{t.consult.channel}</legend>
          <div className="[display:grid] grid-cols-[1fr_1fr] gap-2.5 max-ph-s:grid-cols-[1fr]">
            {(Object.keys(t.consult.channels) as (keyof typeof t.consult.channels)[]).map((k, i) => (
              <label
                key={k}
                className={`${PICKABLE} flex items-center justify-center gap-2.5 min-h-[52px] rounded-[14px] font-semibold has-checked:bg-blush2 has-checked:text-acc has-checked:shadow-[inset_0_0_0_1px_var(--acc)]`}
              >
                <input type="radio" className={RADIO} name="channel" value={k} defaultChecked={i === 0} />
                <Icon name={CHANNEL_ICON[k]} className="size-5" />
                {t.consult.channels[k]}
              </label>
            ))}
          </div>
        </fieldset>
      </fieldset>

      <fieldset className={`${PART} [border-top:1px_solid_var(--line)]`}>
        <legend className={PART_LEGEND}>{t.consult.skin}</legend>
        <fieldset className={`${CHOICE} clear-both`}>
          <legend className={CHOICE_LEGEND}>{t.consult.concern}</legend>
          <div className="flex flex-wrap gap-2">
            {[...concerns, { name: t.consult.general, iconSvg: "" }].map((x, i) => (
              <label
                key={x.name}
                className={`${PICKABLE} group/chip inline-flex items-center gap-2 min-h-11 px-3.5 rounded-[999px] text-[14.5px] has-checked:bg-acc has-checked:text-acc-ink`}
              >
                <input type="radio" className={RADIO} name="concern" value={x.name} defaultChecked={i === 0} />
                {x.iconSvg ? (
                  <SvgIcon className={`${CHIP_ICO} fill-none stroke-current stroke-[1.6] [stroke-linecap:round] [stroke-linejoin:round]`} markup={x.iconSvg} />
                ) : (
                  <Icon name="spark" className={CHIP_ICO} />
                )}
                {x.name}
              </label>
            ))}
          </div>
        </fieldset>
        <div className={FIELD}>
          <label htmlFor="k-message" className={FIELD_LABEL}>{t.consult.message}</label>
          <textarea id="k-message" className={fieldInput(false)} name="message" rows={3} maxLength={2000} placeholder={t.consult.messagePlaceholder} />
        </div>
        <div className={FIELD}>
          <span className="font-medium text-[14.5px]" id="k-photo-label">{t.consult.photo}</span>
          {/* the photo drop zone: the file input covers it, invisible; solid green once a photo is chosen */}
          <label
            className={`${FIELD_LABEL} relative flex items-center gap-3.5 min-h-[72px] py-3 px-3.5 border-[1.5px] rounded-[16px] bg-blush2 cursor-pointer [transition:border-color_0.15s,background_0.15s] hover:border-acc focus-within:[outline:3px_solid_var(--acc)] focus-within:outline-offset-2 motion-reduce:[transition:none] ${photoName ? "border-solid border-ok" : "border-dashed border-[color-mix(in_srgb,var(--acc)_35%,var(--line))]"}`}
          >
            <input
              {...fieldProps("photo")}
              className={`${fieldInput(!!errors.photo)} absolute inset-0 h-full opacity-0 cursor-pointer`}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-labelledby="k-photo-label"
              onChange={(e) => setPhotoName(e.target.files?.[0]?.name ?? null)}
            />
            <span
              className={`flex-none [display:grid] place-items-center size-11 rounded-[50%] border ${photoName ? "bg-ok border-ok text-white" : "bg-card border-line text-acc"}`}
              aria-hidden="true"
            >
              <Icon name={photoName ? "check" : "plus"} className="size-5" />
            </span>
            <span className="flex flex-col min-w-0">
              <b className="text-[15px]">{photoName ? t.consult.photoChange : t.consult.photoPick}</b>
              <span className="overflow-hidden text-mut text-[13px] text-ellipsis whitespace-nowrap" dir="auto">{photoName ?? t.consult.photoHint}</span>
            </span>
          </label>
          {errorFor("photo")}
        </div>
      </fieldset>

      {formError && <p className={ERRBOX} role="alert">{formError}</p>}
      <button className="btn w-full min-h-[54px] mt-1.5 text-[17px] shadow-[0_14px_28px_-16px_color-mix(in_srgb,var(--acc)_75%,transparent)]" disabled={busy}>{busy ? t.consult.sending : t.consult.submit}</button>
    </form>
  );
}
