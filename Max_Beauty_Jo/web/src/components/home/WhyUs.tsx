import type { IconItemVM } from "@/lib/mappers";
import { Icon } from "../Icon";

/** The four-point sparkle from the MaxBeautyjo logo (brand/maxbeautyjo/mark.svg). Decoration only. */
function Sparkle({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="329.98 83.93 83.97 102.4" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M371.97 83.93Q380.36 124.89 413.95 135.13Q380.36 145.37 371.97 186.33Q363.57 145.37 329.98 135.13Q363.57 124.89 371.97 83.93Z" />
    </svg>
  );
}

/**
 * "ليش تطلب منّا؟" (Strapi: home.features). The plum band stays; the heading sits on one side and the points
 * (icon, title, text, as many as the owner adds) are rows in a soft panel on the other, so any count fills the space.
 * On tablets and phones the heading comes first.
 */
export function WhyUs({ title, subtitle, items }: { title: string; subtitle: string | null; items: IconItemVM[] }) {
  return (
    // the plum band (the same colour in both schemes)
    <section className="band relative overflow-hidden isolate bg-plum text-[#f7ecf1]">
      {/* the logo's sparkle, very faint, peeking from the band's corner on the heading's side (clear of the text) */}
      <Sparkle className="absolute -z-1 pointer-events-none inset-be-[-150px] -inset-s-9 w-[clamp(170px,17vw,240px)] h-auto text-[rgb(255_157_187/0.07)] max-tab-l:[inset-block:-120px_auto] max-tab-l:[inset-inline:auto_-50px] max-tab-l:w-[170px]" />
      <div className="wrap [display:grid] grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-[clamp(28px,5vw,76px)] items-center max-tab-l:grid-cols-[minmax(0,1fr)] max-tab-l:gap-6">
        <div>
          <Sparkle className="block w-[22px] h-[27px] mb-3.5 text-[#ff9dbb] max-ph-l:w-[18px] max-ph-l:h-[22px] max-ph-l:mb-2.5" />
          <h2 className="m-0 text-white text-[length:clamp(28px,3.2vw,42px)] leading-[1.3] text-balance">{title}</h2>
          {subtitle && <p className="mt-3 mx-0 mb-0 max-w-[36ch] text-[#d4bccb] text-[17px] leading-[1.75] max-tab-l:max-w-[52ch] max-ph-l:text-[16px]">{subtitle}</p>}
        </div>
        {/* the points in a soft panel */}
        <ul className="list-none m-0 py-1 px-[clamp(18px,2.4vw,30px)] bg-[rgb(255_255_255/0.05)] border border-[rgb(255_255_255/0.1)] rounded-[24px] max-ph-l:py-0.5 max-ph-l:px-4 max-ph-l:rounded-[20px]">
          {items.map((f, i) => (
            <li key={i} className="[display:grid] grid-cols-[auto_minmax(0,1fr)] gap-[18px] [align-items:start] py-[22px] [li+&]:[border-top:1px_solid_rgb(255_255_255/0.1)] max-ph-l:gap-3.5 max-ph-l:py-4">
              {/* raspberry tile with a white icon (the store's accent, kept in dark mode like the band) */}
              <span className="[display:grid] place-items-center size-[54px] rounded-[16px] text-white bg-[linear-gradient(150deg,#c2255e,#8f1240)] shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_10px_20px_-12px_rgb(0_0_0/0.7)] [&_.ico]:size-[26px] max-ph-l:size-11 max-ph-l:rounded-[13px] max-ph-l:[&_.ico]:size-[22px]">
                {f.icon ? <Icon name={f.icon} /> : <Sparkle className="w-5 h-6" />}
              </span>
              <div>
                <h3 className="mt-[3px] mx-0 mb-1 text-white text-[19px] leading-[1.4] max-ph-l:mt-px max-ph-l:text-[17px]">{f.title}</h3>
                {f.text && <p className="m-0 text-[#d8c2cf] text-[15.5px] leading-[1.7] max-ph-l:text-[15px]">{f.text}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
