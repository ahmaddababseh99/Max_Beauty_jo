import type { Messages } from "@/messages";
import { Icon } from "../Icon";

/**
 * /offers heading (rebuilt 2026-12-08, owner: "rebuild the layout", with no discount figures anywhere on the page; the
 * brand shortcuts were dropped the same day, owner: "I have a filter on the right"). Two cards side by side: a
 * raspberry card with the title and the intro, and a white "قبل ما تطلب" card with three notes: prices already include
 * the discount, Strapi's coupon-exclusion note, and the delivery time + cash on delivery. Stacked under 900px. Nothing
 * moves.
 */
export function OffersHead({ title, intro, hasDeals, note, delivery, t }: {
  title: string;
  intro: string | null;
  hasDeals: boolean;
  note: string | null;
  delivery: string;
  t: Messages;
}) {
  return (
    <header
      className={`[display:grid] gap-4 mt-1 mx-0 mb-7 max-tab:gap-3 max-tab:mb-5 ${
        hasDeals ? "grid-cols-[minmax(0,1.75fr)_minmax(280px,1fr)] max-tab-l:grid-cols-[minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)]"
      }`}
    >
      {/* the raspberry card: title and intro, centred in the card's height (keeps its colours in dark mode) */}
      <div className="relative flex flex-col justify-center gap-2.5 min-w-0 p-[clamp(24px,3.4vw,40px)] rounded-[28px] text-white [background:radial-gradient(110%_90%_at_100%_0%,rgba(255,255,255,0.13),transparent_58%),linear-gradient(150deg,#b81a52_0%,#a8174a_48%,#84113d_100%)] max-tab:p-[22px_18px] max-tab:rounded-[22px]">
        <p className="inline-flex items-center gap-2 m-0 text-[#ffe0ea] text-[14.5px] font-semibold"><Icon name="tag" className="size-[18px]" />{t.offers.eyebrow}</p>
        <h1 className="m-0 text-white text-[clamp(34px,4.4vw,52px)] leading-[1.15]">{title}</h1>
        {intro && <p className="m-0 max-w-[34em] text-[#fbe3ea] text-[16.5px] leading-[1.75] max-tab:text-[15.5px]">{intro}</p>}
      </div>

      {/* the white notes card: what to know before ordering */}
      {hasDeals && (
        <aside className="flex flex-col gap-3 min-w-0 p-[clamp(20px,2.6vw,28px)] rounded-[28px] bg-card border border-line max-tab:p-[18px] max-tab:rounded-[22px]" aria-labelledby="offers-notes">
          <h2 id="offers-notes" className="m-0 text-[18px] max-tab:text-[16.5px]">{t.offers.notesTitle}</h2>
          <ul className="flex flex-col m-0 p-0 list-none">
            <li className={NOTE}><span className={NOTE_ICO}><Icon name="check" className="size-[17px]" /></span>{t.offers.factPrice}</li>
            {note && <li className={NOTE}><span className={NOTE_ICO}><Icon name="tag" className="size-[17px]" /></span>{note}</li>}
            {delivery && <li className={NOTE}><span className={NOTE_ICO}><Icon name="truck" className="size-[17px]" /></span>{t.offers.factDelivery(delivery)}</li>}
          </ul>
        </aside>
      )}
    </header>
  );
}

/** a note: a dashed line between notes, the first one closer to the title, nothing under the last */
const NOTE =
  "flex items-start gap-3 not-first:[border-top:1px_dashed_var(--line)] first:pt-0.5 not-first:pt-[13px] not-last:pb-[13px] text-ink text-[14.5px] leading-[1.65] max-tab:gap-2.5 max-tab:not-first:pt-2.5 max-tab:not-last:pb-2.5 max-tab:text-[13.5px]";
const NOTE_ICO =
  "[display:grid] place-items-center flex-none size-[34px] -mt-[3px] rounded-[50%] bg-[color-mix(in_srgb,var(--acc)_10%,var(--card))] text-acc max-tab:size-[30px] max-tab:-mt-[2px]";
