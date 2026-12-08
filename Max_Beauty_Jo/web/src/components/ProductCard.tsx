"use client";

import Link from "@/components/Link";
import { percent } from "@/lib/format";
import type { ProductCardVM } from "@/lib/mappers";
import { AddButton, WishButton } from "./CardActions";
import { Icon } from "./Icon";
import { Price } from "./Price";
import { ProductImage } from "./ProductImage";
import { useT } from "@/components/LocaleProvider";

/**
 * Product card (redesign 2026-12-06): the photo in a soft "studio" frame with the discount / stock tags and the
 * wishlist heart on it; then the brand, the name (two lines), the delivery line, and a footer with the price and the
 * add button, or "السعر قريباً" and an arrow when Strapi has no price yet. The whole card opens the product (the name's
 * link is stretched over it); the brand, heart and add button sit above that link and keep their own actions.
 * `row`: on phones the photo sits beside the text (used where a few cards are stacked, like the quiz's picks).
 */
export function ProductCard({ p, deliveryTime, priority, row }: { p: ProductCardVM; deliveryTime: string; priority?: boolean; row?: boolean }) {
  const t = useT();
  const href = `/products/${p.slug}`;
  const out = p.stock === "out";
  // the tags on the photo (discount, last pieces, sold out); smaller on phones, smaller still on row cards
  const tg = `py-1 px-2.5 rounded-[999px] text-[12px] font-bold leading-[1.3] shadow-[0_4px_10px_-6px_rgba(40,10,25,0.4)] ${
    row ? "max-ph-l:py-0.5 max-ph-l:px-[7px] max-ph-l:text-[10.5px]" : "max-ph:py-[3px] max-ph:px-2 max-ph:text-[11px]"
  }`;
  return (
    <article
      className={`group/pc relative flex flex-col bg-card border border-line rounded-[20px] [transition:transform_0.3s_cubic-bezier(0.2,0.8,0.2,1),box-shadow_0.3s,border-color_0.2s] can-hover:hover:[transform:translateY(-4px)] can-hover:hover:border-[color-mix(in_srgb,var(--acc)_30%,var(--line))] can-hover:hover:shadow-[0_22px_40px_-24px_rgba(40,10,25,0.35)] has-[[data-card-link]:focus-visible]:[outline:3px_solid_var(--acc)] has-[[data-card-link]:focus-visible]:outline-offset-3 [&>button]:top-4 [&>button]:end-4 [&>button]:z-2 [&>button]:before:content-[''] [&>button]:before:absolute [&>button]:before:-inset-1 [&>button]:before:rounded-[50%] ${
        row
          ? "max-ph-l:flex-row max-ph-l:items-start max-ph-l:[&>button]:top-20 max-ph-l:[&>button]:end-auto max-ph-l:[&>button]:start-20 max-ph-l:[&>button]:size-[34px] max-ph-l:[&>button]:before:-inset-[5px]"
          : "max-ph:[&>button]:top-3 max-ph:[&>button]:end-3"
      }`}
    >
      {/* photo: a framed square; real photos (mostly shot on white) blend onto a fixed light "studio" backdrop, with the same
          inset for every photo so a row looks even (fixed colours: the multiply blend needs a light backdrop in dark mode too) */}
      <div
        className={`relative mt-2 mx-2 aspect-square overflow-hidden rounded-[15px] max-ph:rounded-[13px] [&>*]:block [&>*]:w-full [&>*]:h-full [&>*]:[transition:transform_0.45s_cubic-bezier(0.2,0.8,0.2,1)] can-hover:group-hover/pc:[&>*]:[transform:scale(1.05)] ${
          p.image ? "isolate bg-[radial-gradient(circle_at_50%_42%,#fff_0%,#fbf6f4_48%,#f1e7e4_100%)] [&>img]:p-[10%] [&>img]:mix-blend-multiply" : "bg-tile"
        } ${out ? "[&>*]:opacity-45 [&>*]:[filter:grayscale(0.6)]" : ""} ${
          row ? "max-ph-l:flex-none max-ph-l:w-[108px] max-ph-l:my-2 max-ph-l:ms-2 max-ph-l:me-0" : "max-ph:mt-1.5 max-ph:mx-1.5"
        }`}
      >
        {/* the name below is the link's text, so the photo is decorative */}
        <ProductImage image={p.image} bottle={p.bottle} sizes="(max-width: 480px) 50vw, (max-width: 900px) 33vw, 260px" priority={priority} alt="" />
      </div>
      {/* the heart sits at the photo's inline end (placed by the article's [&>button]: rules), drawn at 40px with a 48px tap
          area; on row cards it moves to the photo's bottom corner, so a long name never runs under it */}
      <WishButton slug={p.slug} />
      {(p.discountPercent > 0 || p.stock !== "in") && (
        <div className={`absolute top-4 start-4 z-2 flex flex-col items-start gap-[5px] pointer-events-none ${row ? "max-ph-l:top-[13px] max-ph-l:start-[13px]" : "max-ph:top-3 max-ph:start-3"}`}>
          {p.discountPercent > 0 && <span className={`${tg} bg-[#a8174a] text-white`}>{t.card.sale(percent(p.discountPercent))}</span>}
          {p.stock === "low" && <span className={`${tg} bg-[#fff1dc] text-[#7a3f00]`}>{t.card.lowStock}</span>}
          {out && <span className={`${tg} bg-[#2b1426] text-white`}>{t.card.outOfStock}</span>}
        </div>
      )}

      <div className={`flex flex-col flex-1 gap-1.5 pt-3 px-3.5 pb-3.5 max-ph:gap-1 ${row ? "max-ph-l:self-stretch max-ph-l:py-2.5 max-ph-l:px-3" : "max-ph:p-2.5"}`}>
        {p.brand && (
          p.brandSlug ? <Link className={BRAND} href={`/brands/${p.brandSlug}`}><bdi>{p.brand}</bdi></Link> : <span className={BRAND}><bdi>{p.brand}</bdi></span>
        )}
        {/* the link is stretched over the whole card (::after); keyboard focus rings the card instead */}
        <Link
          data-card-link=""
          className={`text-ink text-[15px] font-semibold leading-[1.55] min-h-[3.1em] no-underline line-clamp-2 transition-[color] duration-200 after:content-[''] after:absolute after:inset-0 after:z-1 after:rounded-[inherit] focus-visible:[outline:none] can-hover:group-hover/pc:text-acc ${
            row ? "max-ph-l:min-h-0 max-ph-l:text-[14px]" : "max-ph:text-[14px]"
          }`}
          href={href}
        >
          {p.name}
        </Link>
        {out ? (
          <p className={`${STK} text-warn ${row ? "max-ph-l:hidden" : ""}`}><Icon name="clock" className="size-[15px] flex-none" /><span className="overflow-hidden text-ellipsis whitespace-nowrap">{t.card.unavailable}</span></p>
        ) : (
          deliveryTime && <p className={`${STK} text-ok ${row ? "max-ph-l:hidden" : ""}`} title={t.card.delivery(deliveryTime)}><Icon name="truck" className="size-[15px] flex-none" /><span className="overflow-hidden text-ellipsis whitespace-nowrap">{t.card.delivery(deliveryTime)}</span></p>
        )}
        {/* footer: price + add, or "price coming soon" + arrow. The price before the discount goes under the price, so it
            never runs into the add button (on phones Price itself does that) */}
        <div
          className={`flex items-center justify-between gap-2 min-h-11 mt-auto pt-2.5 [border-top:1px_dashed_var(--line)] [&>button]:relative [&>button]:z-2 [&_s]:block [&_s]:text-[12.5px] [&_s]:leading-[1.2] ph:[&_s]:mt-0.5 ph:[&_s]:ms-0 ${
            row ? "max-ph-l:pt-2 max-ph-l:min-h-10" : ""
          }`}
        >
          {p.priced ? (
            <>
              <Price price={p.price} finalPrice={p.finalPrice} discountPercent={p.discountPercent} />
              <AddButton slug={p.slug} name={p.name} out={out} />
            </>
          ) : (
            // no price yet: it can't be bought, so no add button; the arrow is part of the card's link
            <>
              <span className="inline-flex items-center min-h-[30px] px-3 rounded-[999px] bg-blush2 text-mut text-[13px] font-semibold whitespace-nowrap max-ph:px-2.5 max-ph:text-[12px]">{t.card.noPrice}</span>
              <span
                className="[display:grid] place-items-center flex-none size-[38px] rounded-[50%] border border-line text-acc [transition:background_0.2s,border-color_0.2s,color_0.2s] max-ph:size-[34px] can-hover:group-hover/pc:bg-acc can-hover:group-hover/pc:border-acc can-hover:group-hover/pc:text-acc-ink"
                aria-hidden="true"
              >
                <Icon name="chev" className="size-4 [transform:rotate(var(--fwd))] transition-[transform] duration-250 can-hover:group-hover/pc:[transform:translateX(calc(2px_*_var(--x-fwd)))_rotate(var(--fwd))]" />
              </span>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

// the brand's name above the product name (a link to the brand when it has a page); it sits above the card's link
const BRAND =
  "relative z-2 self-start max-w-full py-1.5 -my-1.5 overflow-hidden text-ellipsis whitespace-nowrap text-[12px] font-bold tracking-[0.07em] uppercase text-acc no-underline hover:underline hover:underline-offset-3";
// the delivery / unavailable line
const STK = "flex items-center gap-1.5 min-w-0 m-0 text-[12.5px] font-medium max-ph:text-[11.5px]";
