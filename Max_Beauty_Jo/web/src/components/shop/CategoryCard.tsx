"use client";

import Link from "@/components/Link";
import { useLocale, useT } from "@/components/LocaleProvider";
import { money, percent } from "@/lib/format";
import type { ProductCardVM } from "@/lib/mappers";
import { addAndToast, WishButton } from "../CardActions";
import { Icon } from "../Icon";
import { ProductImage } from "../ProductImage";

/** A card's data plus its "type · size" line (built on the server, in ShopView). */
export interface CategoryCardVM extends ProductCardVM {
  meta: string | null;
}

/**
 * Category page product tile (2026-12-07, owner: "the cards are not good"; the shared ProductCard is unchanged on
 * every other page). No box: the photo sits on its own rounded studio tile, with the sale / stock tags, the heart and
 * (priced, in stock) a round quick-add button on it; under it the brand, the name, type · size, then the price (or
 * "السعر قريباً") and the delivery line. The whole tile opens the product (the name's link is stretched over it).
 * Also /shop and search.
 */
export function CategoryCard({ p, deliveryTime, priority }: { p: CategoryCardVM; deliveryTime: string; priority?: boolean }) {
  const t = useT();
  const locale = useLocale();
  const out = p.stock === "out";

  return (
    // No card box: the photo tile carries the shape. The name's link is stretched over the whole tile (its ::after,
    // z-index 1); the brand, heart and quick-add sit above it. Keyboard: the ring goes around the whole tile when the
    // name has focus.
    <article className="group/card relative flex flex-col min-w-0 rounded-[24px] has-[[data-name]:focus-visible]:[outline:3px_solid_var(--acc)] has-[[data-name]:focus-visible]:outline-offset-[6px]">
      {/* the heart (CardActions' WishButton, the button with aria-pressed) at the top inline-end corner: drawn at 40px, a
          48px tap area. Its corner is !important so it beats the heart's own top / end whichever way that is styled. */}
      <div className="relative [&>button]:z-2 [&>button[aria-pressed]]:top-3! [&>button[aria-pressed]]:end-3! [&>button[aria-pressed]]:before:content-[''] [&>button[aria-pressed]]:before:absolute [&>button[aria-pressed]]:before:-inset-1 [&>button[aria-pressed]]:before:rounded-[50%] max-tab-xs:[&>button[aria-pressed]]:top-2! max-tab-xs:[&>button[aria-pressed]]:end-2!">
        {/* photo tile: fixed light colours (the multiply blend needs a light backdrop in dark mode too) */}
        <div
          className={`aspect-square rounded-[22px] overflow-hidden shadow-[inset_0_0_0_1px_rgba(43,20,38,0.05)] [transition:box-shadow_0.3s,transform_0.3s_cubic-bezier(0.2,0.8,0.2,1)] [&>*]:block [&>*]:w-full [&>*]:h-full [&>*]:[transition:transform_0.45s_cubic-bezier(0.2,0.8,0.2,1)] can-hover:group-hover/card:shadow-[inset_0_0_0_1px_rgba(43,20,38,0.05),0_22px_40px_-26px_rgba(43,20,38,0.45)] can-hover:motion-safe:group-hover/card:[transform:translateY(-3px)] can-hover:motion-safe:group-hover/card:[&>*]:[transform:scale(1.05)] max-tab-xs:rounded-[18px] motion-reduce:transition-none motion-reduce:[&>*]:transition-none ${
            p.image ? "isolate bg-[radial-gradient(circle_at_50%_44%,#fff_0%,#fbf6f4_50%,#f1e7e4_100%)] [&>img]:p-[11%] [&>img]:mix-blend-multiply" : "bg-[#f6eeec]"
          } ${out ? "[&>*]:opacity-[0.45] [&>*]:[filter:grayscale(0.6)]" : ""}`}
        >
          {/* the name below is the link's text, so the photo is decorative */}
          <ProductImage
            image={p.image}
            bottle={p.bottle}
            sizes="(max-width: 600px) 50vw, 300px"
            priority={priority}
            alt=""
          />
        </div>
        {(p.discountPercent > 0 || p.stock !== "in") && (
          <div className="absolute top-3 start-3 z-2 flex flex-col items-start gap-[5px] pointer-events-none max-tab-xs:top-[9px] max-tab-xs:start-[9px] max-tab-xs:gap-1">
            {p.discountPercent > 0 && <span className={`${TAG} bg-[#a8174a] text-white`}>{t.card.sale(percent(p.discountPercent))}</span>}
            {p.stock === "low" && <span className={`${TAG} bg-[#fff1dc] text-[#7a3f00]`}>{t.card.lowStock}</span>}
            {out && <span className={`${TAG} bg-[#2b1426] text-white`}>{t.card.outOfStock}</span>}
          </div>
        )}
        <WishButton slug={p.slug} />
        {p.priced && !out && (
          // quick add: a white disc on the photo's bottom inline-end corner (always shown: no hover-only actions)
          <button
            type="button"
            className="absolute bottom-3 end-3 [display:grid] place-items-center size-11 rounded-[50%] [border:0] bg-white text-[#a8174a] shadow-[0_8px_18px_-10px_rgba(43,20,38,0.55)] cursor-pointer [transition:background_0.2s,color_0.2s,transform_0.1s] hover:bg-[#a8174a] hover:text-white active:[transform:scale(0.95)] focus-visible:outline-offset-2 max-tab-xs:bottom-2 max-tab-xs:end-2 motion-reduce:transition-none"
            aria-label={`${t.a11y.addToCart}: ${p.name}`}
            onClick={() => addAndToast(t, p.slug, p.name)}
          >
            <Icon name="plus" className="size-5" />
          </button>
        )}
      </div>

      <div className="flex flex-col gap-1 flex-1 p-[14px_4px_0] max-tab-xs:pt-2.5">
        {p.brand ? (
          p.brandSlug
            ? <Link className={BRAND} href={`/brands/${p.brandSlug}`}><bdi>{p.brand}</bdi></Link>
            : <span className={BRAND}><bdi>{p.brand}</bdi></span>
        ) : (
          // no brand in Strapi: keep its line, so the names in a row still line up
          <span className={BRAND} aria-hidden="true">&nbsp;</span>
        )}
        <Link
          data-name
          className="text-ink text-[15px] font-semibold leading-[1.5] min-h-[3em] no-underline line-clamp-2 transition-[color] duration-200 after:content-[''] after:absolute after:inset-0 after:z-1 after:rounded-[inherit] focus-visible:[outline:none] can-hover:group-hover/card:text-acc max-tab-xs:text-[14px] motion-reduce:transition-none"
          href={`/products/${p.slug}`}
        >
          {p.name}
        </Link>
        {p.meta && <p className="m-0 text-mut text-[13px] leading-[1.5] overflow-hidden text-ellipsis whitespace-nowrap max-tab-xs:text-[12.5px]">{p.meta}</p>}

        <div className="flex flex-col gap-1 mt-auto pt-2">
          {p.priced ? (
            <p className="flex flex-wrap items-baseline gap-[2px_8px] m-0 leading-[1.3]">
              <span className="font-head text-[17px] font-bold text-ink whitespace-nowrap [font-variant-numeric:tabular-nums] max-tab-xs:text-[16px]">{money(p.finalPrice, locale)}</span>
              {p.discountPercent > 0 && <s className="text-mut text-[13px] whitespace-nowrap [font-variant-numeric:tabular-nums]">{money(p.price, locale)}</s>}
            </p>
          ) : (
            <p className="m-0 text-mut text-[14px] font-semibold leading-[1.3] max-tab-xs:text-[13px]">{t.card.noPrice}</p>
          )}
          {out ? (
            <p className={`${LINE} text-warn`}><Icon name="clock" className={LINE_ICO} /><span className={LINE_TEXT}>{t.card.unavailable}</span></p>
          ) : (
            deliveryTime && <p className={`${LINE} text-ok`}><Icon name="truck" className={LINE_ICO} /><span className={LINE_TEXT}>{t.card.delivery(deliveryTime)}</span></p>
          )}
        </div>
      </div>
    </article>
  );
}

const TAG =
  "p-[4px_10px] rounded-[999px] text-[12px] font-bold leading-[1.3] shadow-[0_4px_10px_-6px_rgba(40,10,25,0.4)] max-tab-xs:p-[3px_8px] max-tab-xs:text-[11px]";
const BRAND =
  "relative z-2 self-start max-w-full py-1.5 -my-1.5 overflow-hidden text-ellipsis whitespace-nowrap text-mut text-[11.5px] font-bold tracking-[0.08em] uppercase no-underline hover:text-acc";
const LINE = "flex items-center gap-1.5 min-w-0 m-0 text-[12.5px] font-medium max-tab-xs:text-[11.5px]";
const LINE_ICO = "size-[14px] flex-none";
const LINE_TEXT = "overflow-hidden text-ellipsis whitespace-nowrap";
