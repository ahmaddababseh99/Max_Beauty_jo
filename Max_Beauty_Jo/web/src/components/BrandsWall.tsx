"use client";

import Image from "next/image";
import Link from "@/components/Link";
import type { MenuBrand } from "@/lib/mappers";
import { Icon } from "./Icon";
import { useT } from "@/components/LocaleProvider";

const css = (vars: Record<string, string | number>) => vars as React.CSSProperties;

/* Styling (Tailwind utilities). The panel's position and show/hide rules come from SiteHeader (`className`); this file
   only lays out what is inside it. Logos are made for white, so the tiles are white in both colour schemes, and the name
   tag on them keeps fixed colours too. Phones and tablets (≤ 900px, the drawer): logos in three columns, names for
   screen readers only (no hover there). */

/* equal tiles, as many to a row as fit (--cols, from the tray's own width: 10/9/8/7/6, 3 under 520px); a short last row
   sits in the middle. The container queries are written as ranges that don't overlap, because Tailwind orders
   arbitrary variants alphabetically, not as written. The tiles cascade in each time the menu opens (it is display: none
   while closed, so the animation replays), on desktop with motion allowed. */
const LI =
  "[--cols:10] relative flex-[0_0_calc((100cqi_-_(var(--cols)_-_1)_*_10px)_/_var(--cols))] min-w-0 hover:z-2 focus-within:z-2 [@container_(887px_<_width_<=_989px)]:[--cols:9] [@container_(785px_<_width_<=_887px)]:[--cols:8] [@container_(683px_<_width_<=_785px)]:[--cols:7] [@container_(519px_<_width_<=_683px)]:[--cols:6] [@container_(width_<=_519px)]:[--cols:3] max-tab-l:[--cols:3] max-tab-l:basis-[calc((100cqi_-_2_*_8px)_/_3)] tab-l:motion-safe:animate-[brandsWall-tileIn_0.42s_cubic-bezier(0.2,0.8,0.2,1)_calc(var(--i)_*_12ms)_backwards]";

/* lift + name tag: on hover (devices that really hover, so a tap doesn't leave it stuck) and on keyboard focus.
   The extra max-tab-l:can-hover / can-hover:active variants keep the old rule order (a press beats the hover lift;
   on phones keyboard focus doesn't lift) where Tailwind would sort the hover variants last. Radii are
   `not-focus-visible:`: the site's :focus-visible ring (6px corners) used to win over them, and still does. */
const TILE =
  "group/tile relative [display:grid] place-items-center h-[66px] not-focus-visible:rounded-[14px] bg-white [border:1px_solid_rgba(40,10,25,0.08)] [box-shadow:0_1px_2px_rgba(40,10,25,0.05)] no-underline [transition:transform_0.28s_cubic-bezier(0.2,0.8,0.2,1),box-shadow_0.28s,border-color_0.2s] focus-visible:[transform:translateY(-3px)] focus-visible:[border-color:rgba(168,23,74,0.45)] focus-visible:[box-shadow:0_16px_28px_-18px_rgba(168,23,74,0.7)] can-hover:hover:[transform:translateY(-3px)] can-hover:hover:[border-color:rgba(168,23,74,0.45)] can-hover:hover:[box-shadow:0_16px_28px_-18px_rgba(168,23,74,0.7)] active:[transform:translateY(-1px)_scale(0.98)] can-hover:active:[transform:translateY(-1px)_scale(0.98)] [@media(min-width:901px)_and_(max-height:760px)]:h-[60px] max-tab-l:h-[58px] max-tab-l:not-focus-visible:rounded-[12px] max-tab-l:focus-visible:[transform:none] max-tab-l:can-hover:focus-visible:[transform:none]";
const LOGO =
  "w-auto h-auto max-w-[78%] max-h-[58%] object-contain [transition:transform_0.3s_cubic-bezier(0.2,0.8,0.2,1)] group-focus-visible/tile:[transform:translateY(-6px)_scale(0.92)] can-hover:group-hover/tile:[transform:translateY(-6px)_scale(0.92)] max-tab-l:group-focus-visible/tile:[transform:none] max-tab-l:can-hover:group-focus-visible/tile:[transform:none]";
/* the name tag hangs on the tile's bottom edge (centred with a physical left + translate, the same in RTL and LTR;
   in transform, not the translate property); it may be wider than the tile. Phones: screen-reader text only. */
const TAG =
  "absolute left-[50%] bottom-0 max-w-[180px] py-[3px] px-2.5 rounded-[999px] bg-[#a8174a] text-white text-[12px] font-semibold leading-[1.3] whitespace-nowrap [box-shadow:0_6px_14px_-6px_rgba(168,23,74,0.6)] opacity-0 [transform:translate(-50%,calc(50%_+_4px))_scale(0.9)] pointer-events-none [transition:opacity_0.18s,transform_0.25s_cubic-bezier(0.2,0.8,0.2,1)] group-focus-visible/tile:opacity-100 group-focus-visible/tile:[transform:translate(-50%,50%)] can-hover:group-hover/tile:opacity-100 can-hover:group-hover/tile:[transform:translate(-50%,50%)] max-tab-l:left-auto max-tab-l:bottom-auto max-tab-l:w-px max-tab-l:h-px max-tab-l:p-0 max-tab-l:overflow-hidden max-tab-l:[clip-path:inset(50%)] max-tab-l:opacity-100 max-tab-l:[transform:none] max-tab-l:[box-shadow:none] max-tab-l:group-focus-visible/tile:[transform:translate(-50%,50%)]";
const WORD =
  "px-2 text-center font-head font-bold text-[13px] leading-[1.25] text-[#2b1426] [overflow-wrap:anywhere] group-focus-visible/tile:text-[#a8174a] can-hover:group-hover/tile:text-[#a8174a]";

/**
 * "الماركات" menu, idea "جدار الشعارات" (2026-12-06): the brands picked in Strapi ("show in menu"), in their Strapi
 * order, as white logo tiles on a soft tray. They cascade in when the menu opens; the tile under the pointer or keyboard
 * focus lifts and hangs its name under the logo as a small tag. A brand without a logo shows its name in the tile. The
 * header row links to every brand. `className` brings the header's show/hide and position rules for the menu panel.
 */
export function BrandsWall({ id, className, brands, allHref, total }: { id: string; className: string; brands: MenuBrand[]; allHref: string; total: number }) {
  const t = useT();
  return (
    // a short window scrolls the panel itself
    <div id={id} className={`${className} max-h-[calc(100vh_-_180px)] overflow-y-auto overscroll-contain max-tab-l:max-h-none max-tab-l:overflow-visible`}>
      {/* header row: title · link to every brand */}
      <div className="flex items-center justify-between gap-4 mb-3 max-tab-l:justify-start max-tab-l:mb-2">
        <p className="flex items-center gap-2.5 m-0 font-head font-semibold text-[17px] leading-[1.4] text-ink max-tab-l:hidden">
          <svg className="w-[15px] h-[18px] text-acc flex-none" viewBox="329.98 83.93 83.97 102.4" aria-hidden="true" focusable="false">
            <path fill="currentColor" d="M371.97 83.93Q380.36 124.89 413.95 135.13Q380.36 145.37 371.97 186.33Q363.57 145.37 329.98 135.13Q363.57 124.89 371.97 83.93Z" />
          </svg>
          {t.brands.featured}
        </p>
        <Link
          href={allHref}
          className="group/all inline-flex items-center gap-2 min-h-11 ps-3.5 pe-2.5 not-focus-visible:rounded-[999px] text-acc font-semibold text-[14.5px] no-underline [transition:background_0.15s] hover:bg-blush2 max-tab-l:ps-3 max-tab-l:pe-2"
        >
          {t.brands.allBrands}
          <span className="py-0.5 px-[9px] rounded-[999px] bg-blush2 text-mut text-[12.5px] font-medium group-hover/all:bg-card">{t.brands.total(total)}</span>
          <Icon
            name="chev"
            className="size-4 [transform:rotate(var(--fwd))] [transition:transform_0.2s] group-hover/all:[transform:translateX(calc(3px_*_var(--x-fwd)))_rotate(var(--fwd))]"
          />
        </Link>
      </div>

      {/* the tray of logo tiles */}
      <ul className="@container list-none mt-0 mx-0 mb-5 p-3.5 flex flex-wrap justify-center gap-2.5 [border:1px_solid_var(--line)] rounded-[22px] bg-[linear-gradient(180deg,var(--blush2),color-mix(in_srgb,var(--blush)_60%,var(--blush2)))] max-tab-l:gap-2 max-tab-l:p-2.5 max-tab-l:mb-3 max-tab-l:rounded-[18px]">
        {brands.map((b, i) => (
          <li key={b.href} className={LI} style={css({ "--i": Math.min(i, 30) })}>
            <Link href={b.href} className={TILE}>
              {b.logo ? (
                <>
                  {/* the tag below carries the name, so the logo itself is decorative */}
                  <Image className={LOGO} src={b.logo.url} alt="" width={b.logo.width} height={b.logo.height} sizes="(max-width: 900px) 30vw, 128px" />
                  <span className={TAG}><bdi>{b.label}</bdi></span>
                </>
              ) : (
                <span className={WORD}><bdi>{b.label}</bdi></span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
