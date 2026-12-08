"use client";

import Link from "@/components/Link";
import { useLocale, useT } from "@/components/LocaleProvider";
import { money, percent } from "@/lib/format";
import type { BrandCardVM } from "@/lib/mappers";
import { addAndToast, CartStepper, useCartQty, useKeepFocus, WishButton } from "../CardActions";
import { Icon } from "../Icon";
import { ProductImage } from "../ProductImage";

/**
 * Brand page product card (/brands/[slug]; design 1 "هادئ وواضح", picked by the owner 2026-12-08 out of three
 * previews; every other listing keeps its own card). A white card with a thin border:
 * - a large photo on one warm backdrop (the same for every product), the sale / last pieces / sold out tags top start
 *   (the sale tag white with raspberry text), the heart top end;
 * - the name (2 lines), then one plain line: type · size · what it treats (the first concern's short label);
 * - the price (raspberry with the old one struck when on sale, "السعر قريباً" without one);
 * - a wide solid "أضف للسلة" at the foot of every card, the + qty − control once in the cart, "شوف المنتج" without a
 *   price (part of the card's link), disabled "نفدت الكمية" when sold out. The only strong colour is that button.
 * The whole card opens the product (the name's link is stretched over it); the heart and the buttons keep their own
 * actions. On devices that hover, the border warms and the photo comes forward.
 */
export function BrandCard({ p, priority, sizes = "(max-width: 480px) 50vw, 300px" }: { p: BrandCardVM; priority?: boolean; sizes?: string }) {
  const t = useT();
  const locale = useLocale();
  const qty = useCartQty(p.slug);
  const out = p.stock === "out";
  const inCart = qty > 0 && !out;
  const { box, keep } = useKeepFocus<HTMLDivElement>(inCart);
  const sale = p.priced && p.discountPercent > 0;

  // (the card's own small-card padding and radius in the old stylesheet sat in a query on its own container, so they
  // never applied: the card keeps 10px and 22px at every size)
  return (
    <article
      className={`@container/brandcard group/bc relative flex flex-col min-w-0 p-2.5 bg-card border border-line rounded-[22px] [transition:border-color_0.2s,box-shadow_0.3s] can-hover:hover:border-[color-mix(in_srgb,var(--acc)_25%,var(--line))] can-hover:hover:shadow-[0_22px_40px_-30px_rgba(40,10,25,0.5)] has-[[data-card-link]:focus-visible]:[outline:3px_solid_var(--acc)] has-[[data-card-link]:focus-visible]:outline-offset-3`}
    >
      {/* the photo: one warm backdrop for every product. Fixed light colours (the multiply blend needs a light backdrop, in
          dark mode too). The heart on it is white in both modes; drawn at 38px, a 48px tap area */}
      <div
        className={`relative aspect-square overflow-hidden isolate rounded-[16px] [background:radial-gradient(80%_65%_at_50%_38%,#fff_0%,rgba(255,255,255,0)_72%),#f5efed] [&>:first-child]:block [&>:first-child]:w-full [&>:first-child]:h-full [&>:first-child]:[transition:transform_0.5s_cubic-bezier(0.2,0.8,0.2,1)] can-hover:motion-safe:group-hover/bc:[&>:first-child]:[transform:scale(1.04)] [&>button]:top-2.5 [&>button]:end-2.5 [&>button]:z-2 [&>button]:size-[38px] [&>button]:bg-white [&>button]:text-[#1f1a1e] [&>button]:shadow-[0_4px_12px_-6px_rgba(40,10,25,0.4)] [&>button[aria-pressed=true]]:text-[#a8174a] [&>button]:hover:text-[#a8174a] [&>button]:before:content-[''] [&>button]:before:absolute [&>button]:before:-inset-[5px] [&>button]:before:rounded-[50%] [&>button]:focus-visible:[outline:3px_solid_var(--acc)] [&>button]:focus-visible:outline-offset-2 [@container_brandcard_(max-width:219px)]:rounded-[13px] [@container_brandcard_(max-width:219px)]:[&>button]:top-1.5 [@container_brandcard_(max-width:219px)]:[&>button]:end-1.5 [@container_brandcard_(max-width:219px)]:[&>button]:size-9 [@container_brandcard_(max-width:219px)]:[&>button]:before:-inset-1.5 ${
          p.image ? "[&>img]:p-[10%] [&>img]:mix-blend-multiply" : ""
        } ${out ? "[&>:first-child]:opacity-45 [&>:first-child]:[filter:grayscale(0.6)]" : ""}`}
      >
        {/* the name below is the link's text, so the photo is decorative */}
        <ProductImage image={p.image} bottle={p.bottle} sizes={sizes} priority={priority} alt="" />
        {(sale || p.stock !== "in") && (
          <div className="absolute top-2.5 start-2.5 z-1 flex flex-col items-start gap-[5px] pointer-events-none [@container_brandcard_(max-width:219px)]:top-[7px] [@container_brandcard_(max-width:219px)]:start-[7px]">
            {sale && <span className={`${TAG} bg-white text-[#a8174a]`}>{t.card.sale(percent(p.discountPercent))}</span>}
            {p.stock === "low" && <span className={`${TAG} bg-[#fff1dc] text-[#7a3f00]`}>{t.card.lowStock}</span>}
            {out && <span className={`${TAG} bg-[#2b1426] text-white`}>{t.card.outOfStock}</span>}
          </div>
        )}
        <WishButton slug={p.slug} />
      </div>

      <div className="flex flex-col flex-1 min-w-0 pt-3 px-1.5 pb-0.5 [@container_brandcard_(max-width:219px)]:pt-2.5 [@container_brandcard_(max-width:219px)]:px-[3px] [@container_brandcard_(max-width:219px)]:pb-0">
        {/* the link is stretched over the whole card (::after, z-index 1); keyboard focus rings the card instead */}
        <Link
          data-card-link=""
          className="text-ink text-[15px] font-semibold leading-[1.6] min-h-[3.2em] no-underline line-clamp-2 transition-[color] duration-200 after:content-[''] after:absolute after:inset-0 after:z-1 after:rounded-[inherit] focus-visible:[outline:none] can-hover:group-hover/bc:text-acc [@container_brandcard_(max-width:219px)]:text-[13.5px]"
          href={`/products/${p.slug}`}
        >
          {p.name}
        </Link>
        {(p.meta || p.need) && (
          <p className="mt-0.5 mx-0 mb-0 text-mut text-[13px] leading-[1.55] [@container_brandcard_(max-width:219px)]:text-[11.5px]">
            {p.meta}
            {p.meta && p.need && " · "}
            {p.need && (
              <>
                <span className="sr-only">{t.brandPage.treats}: </span>
                {p.need}
              </>
            )}
          </p>
        )}

        {/* price: pushed to the foot, so prices and buttons line up across a row */}
        <p className="flex flex-wrap items-baseline gap-x-2 mt-auto mx-0 mb-2.5 pt-2.5 leading-[1.3] tabular-nums">
          {p.priced ? (
            <>
              <span className={`font-head text-[19px] font-bold whitespace-nowrap [@container_brandcard_(max-width:219px)]:text-[16px] ${sale ? "text-acc" : "text-ink"}`}>{sale && <span className="sr-only">{t.offers.nowPrice}: </span>}{money(p.finalPrice, locale)}</span>
              {sale && <s className="text-mut text-[13px] whitespace-nowrap [@container_brandcard_(max-width:219px)]:text-[11.5px]"><span className="sr-only">{t.offers.wasPrice}: </span>{money(p.price, locale)}</s>}
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-mut text-[14px] font-semibold [@container_brandcard_(max-width:219px)]:text-[12.5px]"><Icon name="clock" className="size-4 flex-none text-acc" />{t.card.noPrice}</span>
          )}
        </p>

        <div ref={box}>
          {!p.priced ? (
            // no price yet: it can't be bought; this is part of the card's link
            <span
              className="flex items-center justify-center gap-1.5 h-[46px] rounded-[14px] border-[1.5px] border-[color-mix(in_srgb,var(--acc)_40%,var(--line))] text-acc text-[14px] font-bold [transition:background_0.2s,color_0.2s,border-color_0.2s] can-hover:group-hover/bc:bg-acc can-hover:group-hover/bc:border-acc can-hover:group-hover/bc:text-acc-ink [@container_brandcard_(max-width:219px)]:h-[42px] [@container_brandcard_(max-width:219px)]:text-[13px] [@container_brandcard_(max-width:219px)]:rounded-[12px]"
              aria-hidden="true"
            >
              {t.brandPage.view}
              <Icon name="chev" className="size-4 [transform:rotate(var(--fwd))]" />
            </span>
          ) : inCart ? (
            // in the cart: + qty − across the card
            <CartStepper className={STEP} slug={p.slug} name={p.name} qty={qty} onEmpty={keep} />
          ) : (
            // wide and solid, the card's only strong colour
            <button
              type="button"
              className="relative z-2 flex items-center justify-center gap-2 w-full h-[46px] py-0 px-3 [border:0] rounded-[14px] bg-acc text-acc-ink text-[14.5px] font-bold cursor-pointer [transition:filter_0.2s,transform_0.15s] hover:[filter:brightness(1.1)] motion-safe:enabled:active:[transform:scale(0.98)] focus-visible:[outline:3px_solid_var(--acc)] focus-visible:outline-offset-3 disabled:bg-tile disabled:text-mut disabled:cursor-not-allowed disabled:[filter:none] disabled:[transform:none] [@container_brandcard_(max-width:219px)]:h-[42px] [@container_brandcard_(max-width:219px)]:text-[13px] [@container_brandcard_(max-width:219px)]:rounded-[12px]"
              disabled={out}
              aria-label={out ? t.card.outOfStock : `${t.a11y.addToCart}: ${p.name}`}
              onClick={() => {
                keep();
                addAndToast(t, p.slug, p.name);
              }}
            >
              <Icon name={out ? "x" : "bag"} className="size-[18px] flex-none" />
              {/* very narrow cards: "أضف" instead of "أضف للسلة" (the button's accessible name stays full) */}
              <span className="[@container_brandcard_(max-width:159px)]:hidden">{out ? t.card.outOfStock : t.product.addToCart}</span>
              <span className="hidden [@container_brandcard_(max-width:159px)]:inline">{out ? t.card.outOfStock : t.brandPage.add}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

// the sale / last pieces / sold out tags on the photo
const TAG =
  "py-[3px] px-2.5 rounded-[999px] text-[12px] font-bold leading-[1.4] shadow-[0_3px_10px_-6px_rgba(40,10,25,0.4)] [@container_brandcard_(max-width:219px)]:py-0.5 [@container_brandcard_(max-width:219px)]:px-2 [@container_brandcard_(max-width:219px)]:text-[11px]";
// CartStepper (+ qty −) across the card
const STEP =
  "relative z-2 flex items-stretch justify-between h-[46px] overflow-hidden rounded-[14px] bg-acc text-acc-ink [&_button]:grid [&_button]:place-items-center [&_button]:w-[50px] [&_button]:[border:0] [&_button]:bg-transparent [&_button]:text-inherit [&_button]:cursor-pointer [&_button]:transition-[background] [&_button]:duration-150 [&_button]:hover:bg-[color-mix(in_srgb,#000_14%,transparent)] [&_button[aria-disabled]]:opacity-45 [&_button[aria-disabled]]:cursor-not-allowed [&_button]:focus-visible:[outline:3px_solid_var(--accInk)] [&_button]:focus-visible:-outline-offset-5 [&_button]:focus-visible:rounded-[12px] [&_.ico]:size-[17px] [&_output]:grid [&_output]:place-items-center [&_output]:flex-1 [&_output]:text-[16px] [&_output]:font-bold [&_output]:tabular-nums [@container_brandcard_(max-width:219px)]:h-[42px] [@container_brandcard_(max-width:219px)]:text-[13px] [@container_brandcard_(max-width:219px)]:rounded-[12px] [@container_brandcard_(max-width:219px)]:[&_button]:w-[42px]";
