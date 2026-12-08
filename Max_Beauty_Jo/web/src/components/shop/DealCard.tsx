"use client";

import Link from "@/components/Link";
import { useLocale, useT } from "@/components/LocaleProvider";
import { money } from "@/lib/format";
import type { ProductCardVM } from "@/lib/mappers";
import { addAndToast, CartStepper, useCartQty, useKeepFocus, WishButton } from "../CardActions";
import { Icon } from "../Icon";
import { ProductImage } from "../ProductImage";

/** A card's data plus its "type · size" line (built on the server, in ShopView). */
export interface DealVM extends ProductCardVM {
  meta: string | null;
}

/**
 * /offers product card (rebuilt 2026-12-08, owner: "a different UI and UX for the cards", no discount figures; the
 * shared ProductCard is unchanged everywhere else). The photo fills the card's top on a warm studio backdrop, with a
 * raspberry bookmark ribbon "عرض" (a word, never a percentage), "آخر القطع" / "نفدت الكمية" at its foot and the heart.
 * Then the brand, the name and type · size. At the foot, one price bar: the offer price (the old price struck under it)
 * joined to the add button, which knows the cart: "أضف" adds one, then it becomes a + qty − control to add more or take
 * some out (owner, 2026-12-08: "make it available to add more"). Small cards (two per row on phones) keep only the
 * bag icon, and put the control under the price. The whole card opens the product (the name's link is
 * stretched over it); the brand, the heart and the button keep their own actions.
 * `explore` (product pages, 2026-12-08, owner: "add a button below the cards: تصفح المنتج"): a full-width "تصفح المنتج"
 * button under the price bar. It is part of the card's link (not a second stop for keyboards); it fills on hover.
 */
export function DealCard({ p, priority, explore, sizes = "(max-width: 480px) 50vw, 320px" }: {
  p: DealVM;
  priority?: boolean;
  explore?: boolean;
  sizes?: string;
}) {
  const t = useT();
  const locale = useLocale();
  const qty = useCartQty(p.slug);
  const out = p.stock === "out";
  const inCart = qty > 0 && !out;
  const { box, keep } = useKeepFocus<HTMLDivElement>(inCart);
  const low = p.stock === "low";

  return (
    <article
      className={`@container/offer group/deal relative flex flex-col overflow-hidden bg-card border border-line rounded-[24px] [transition:border-color_0.2s,box-shadow_0.3s] can-hover:hover:border-[color-mix(in_srgb,var(--acc)_35%,var(--line))] can-hover:hover:shadow-[0_22px_40px_-28px_rgba(40,10,25,0.42)] has-[[data-card-link]:focus-visible]:[outline:3px_solid_var(--acc)] has-[[data-card-link]:focus-visible]:outline-offset-3 [&>button]:top-3 [&>button]:end-3 [&>button]:z-2 [&>button]:before:content-[''] [&>button]:before:absolute [&>button]:before:-inset-1 [&>button]:before:rounded-[50%] [@container_offer_(max-width:239px)]:[&>button]:top-2 [@container_offer_(max-width:239px)]:[&>button]:end-2`}
    >
      {/* photo: fixed light colours (the multiply blend needs a light backdrop in dark mode too); it comes forward on hover
          (not with reduced motion) */}
      <div
        className={`relative aspect-square overflow-hidden [&>:first-child]:block [&>:first-child]:w-full [&>:first-child]:h-full [&>:first-child]:[transition:transform_0.45s_cubic-bezier(0.2,0.8,0.2,1)] can-hover:motion-safe:group-hover/deal:[&>:first-child]:[transform:scale(1.04)] ${
          p.image ? "isolate bg-[radial-gradient(circle_at_50%_44%,#fff_0%,#fdf3f5_50%,#f4e1e6_100%)] [&>img]:p-[11%] [&>img]:mix-blend-multiply" : "bg-tile"
        } ${out ? "[&>:first-child]:opacity-45 [&>:first-child]:[filter:grayscale(0.6)]" : ""}`}
      >
        {/* the name below is the link's text, so the photo is decorative */}
        <ProductImage image={p.image} bottle={p.bottle} sizes={sizes} priority={priority} alt="" />
        {p.discountPercent > 0 && (
          // the bookmark ribbon hanging from the card's top edge: a word, never a percentage
          <span className="absolute top-0 start-4 z-1 flex flex-col items-center gap-[3px] min-w-12 pt-2.5 px-2.5 pb-[17px] bg-[linear-gradient(180deg,#bb1b54,#a8174a)] text-white text-[13px] font-bold leading-[1.2] [clip-path:polygon(0_0,100%_0,100%_100%,50%_calc(100%_-_8px),0_100%)] pointer-events-none [@container_offer_(max-width:239px)]:start-2.5 [@container_offer_(max-width:239px)]:min-w-10 [@container_offer_(max-width:239px)]:pt-2 [@container_offer_(max-width:239px)]:px-2 [@container_offer_(max-width:239px)]:pb-3.5 [@container_offer_(max-width:239px)]:text-[12px]">
            <Icon name="tag" className="size-4 [@container_offer_(max-width:239px)]:size-3.5" />
            {t.offers.ribbon}
          </span>
        )}
        {(low || out) && (
          <span
            className={`absolute bottom-3 start-3 py-1 px-[11px] rounded-[999px] text-[12.5px] font-bold leading-[1.35] shadow-[0_4px_10px_-6px_rgba(40,10,25,0.4)] pointer-events-none [@container_offer_(max-width:239px)]:bottom-2 [@container_offer_(max-width:239px)]:start-2 [@container_offer_(max-width:239px)]:py-[3px] [@container_offer_(max-width:239px)]:px-2 [@container_offer_(max-width:239px)]:text-[11px] ${
              out ? "bg-[#2b1426] text-white" : "bg-[#fff1dc] text-[#7a3f00]"
            }`}
          >
            {out ? t.card.outOfStock : t.card.lowStock}
          </span>
        )}
      </div>

      <div className="flex flex-col flex-1 gap-[5px] min-w-0 pt-3.5 px-4 pb-3 [@container_offer_(max-width:239px)]:gap-[3px] [@container_offer_(max-width:239px)]:pt-2.5 [@container_offer_(max-width:239px)]:px-3 [@container_offer_(max-width:239px)]:pb-2.5 [@container_offer_(min-width:380px)]:pt-[18px] [@container_offer_(min-width:380px)]:px-5 [@container_offer_(min-width:380px)]:pb-3.5">
        {p.brand && (
          p.brandSlug
            ? <Link className={BRAND} href={`/brands/${p.brandSlug}`}><bdi>{p.brand}</bdi></Link>
            : <span className={BRAND}><bdi>{p.brand}</bdi></span>
        )}
        {/* the link is stretched over the whole card (::after); keyboard focus rings the card instead */}
        <Link
          data-card-link=""
          className="text-ink text-[15.5px] font-semibold leading-[1.55] min-h-[3.1em] no-underline line-clamp-2 transition-[color] duration-200 after:content-[''] after:absolute after:inset-0 after:z-1 after:rounded-[inherit] focus-visible:[outline:none] can-hover:group-hover/deal:text-acc [@container_offer_(max-width:239px)]:text-[14px] [@container_offer_(min-width:380px)]:text-[17px]"
          href={`/products/${p.slug}`}
        >
          {p.name}
        </Link>
        {p.meta && <p className="m-0 text-mut text-[13px] leading-[1.5] overflow-hidden text-ellipsis whitespace-nowrap [@container_offer_(max-width:239px)]:text-[12px]">{p.meta}</p>}
      </div>

      {p.priced ? (
        // the price bar: the price on a soft panel, joined to the add button; small cards in the cart put the
        // + qty − control under the price
        <div className={`${BAR} items-stretch ${inCart ? "[@container_offer_(max-width:239px)]:flex-col" : ""}`} ref={box}>
          <p className="flex-1 min-w-0 flex flex-col justify-center gap-px m-0 py-2 px-3.5 leading-[1.2] [@container_offer_(max-width:239px)]:py-1.5 [@container_offer_(max-width:239px)]:px-2.5 [@container_offer_(min-width:380px)]:px-[18px]">
            <span className="font-head text-[19px] font-bold text-acc whitespace-nowrap tabular-nums [@container_offer_(max-width:239px)]:text-[16px] [@container_offer_(min-width:380px)]:text-[23px]"><span className="sr-only">{t.offers.nowPrice}: </span>{money(p.finalPrice, locale)}</span>
            {p.discountPercent > 0 && <s className="text-mut text-[13px] whitespace-nowrap tabular-nums [@container_offer_(max-width:239px)]:text-[12px]"><span className="sr-only">{t.offers.wasPrice}: </span>{money(p.price, locale)}</s>}
          </p>
          {inCart ? (
            // in the cart: + qty − in the button's place, to add more or take some out
            <CartStepper className={STEP} slug={p.slug} name={p.name} qty={qty} onEmpty={keep} />
          ) : (
            <button
              type="button"
              className="relative z-2 flex-none inline-flex items-center justify-center gap-[7px] min-w-[52px] py-0 px-[18px] [border:0] bg-acc text-acc-ink text-[15px] font-semibold whitespace-nowrap cursor-pointer [transition:background_0.2s,filter_0.2s] hover:[filter:brightness(1.1)] active:[filter:brightness(0.95)] focus-visible:[outline:3px_solid_var(--accInk)] focus-visible:-outline-offset-6 disabled:bg-line disabled:text-mut disabled:cursor-not-allowed disabled:[filter:none] [@container_offer_(max-width:239px)]:min-w-12 [@container_offer_(max-width:239px)]:px-3 [@container_offer_(min-width:380px)]:px-[26px] [@container_offer_(min-width:380px)]:text-[16px]"
              disabled={out}
              aria-label={out ? undefined : `${t.a11y.addToCart}: ${p.name}`}
              onClick={() => {
                keep();
                addAndToast(t, p.slug, p.name);
              }}
            >
              <Icon name={out ? "x" : "bag"} className="size-[18px] flex-none" />
              {/* small cards keep only the icon; the words stay for screen readers */}
              <span className="[@container_offer_(max-width:239px)]:absolute [@container_offer_(max-width:239px)]:w-px [@container_offer_(max-width:239px)]:h-px [@container_offer_(max-width:239px)]:overflow-hidden [@container_offer_(max-width:239px)]:[clip-path:inset(50%)] [@container_offer_(max-width:239px)]:whitespace-nowrap">{out ? t.card.outOfStock : t.offers.add}</span>
            </button>
          )}
        </div>
      ) : (
        // no price yet: it can't be bought; this bar is part of the card's link
        <div className={`${BAR} items-center justify-between gap-2 px-3.5 [@container_offer_(max-width:239px)]:px-2.5`}>
          <p className="m-0 text-mut text-[14px] font-semibold [@container_offer_(max-width:239px)]:text-[12.5px]">{t.card.noPrice}</p>
          {!explore && (
            <span className="inline-flex items-center gap-1 text-acc text-[14px] font-semibold whitespace-nowrap [@container_offer_(max-width:239px)]:text-[12.5px]" aria-hidden="true">
              {t.offers.viewProduct}<Icon name="chev" className="size-4 [transform:rotate(var(--fwd))]" />
            </span>
          )}
        </div>
      )}
      {explore && (
        // "تصفح المنتج" under the price bar (product pages): part of the card's link, so it sits under the stretched link
        <span
          className="flex items-center justify-center gap-1.5 min-h-12 -mt-0.5 mx-2.5 mb-3 border-[1.5px] border-acc rounded-[999px] text-acc text-[15px] font-semibold [transition:background_0.2s,color_0.2s] can-hover:group-hover/deal:bg-acc can-hover:group-hover/deal:text-acc-ink [@container_offer_(max-width:239px)]:min-h-11 [@container_offer_(max-width:239px)]:mx-2 [@container_offer_(max-width:239px)]:mb-2.5 [@container_offer_(max-width:239px)]:text-[14px]"
          aria-hidden="true"
        >
          {t.product.explore}
          <Icon name="chev" className="size-4 [transform:rotate(var(--fwd))]" />
        </span>
      )}
      {/* the heart: top inline-end corner of the photo (the article's [&>button]: rules); drawn at 40px, a 48px tap area */}
      <WishButton slug={p.slug} />
    </article>
  );
}

// the brand's name above the product name (a link to the brand when it has a page); it sits above the card's link
const BRAND =
  "relative z-2 self-start max-w-full py-1.5 -my-1.5 overflow-hidden text-ellipsis whitespace-nowrap text-[12px] font-bold tracking-[0.07em] uppercase text-acc no-underline hover:underline hover:underline-offset-3 [@container_offer_(max-width:239px)]:text-[11px]";
// the price bar at the card's foot (wide cards: taller, small ones: tighter)
const BAR =
  "flex min-h-[58px] mx-2.5 mb-2.5 overflow-hidden rounded-[16px] bg-blush2 border border-[color-mix(in_srgb,var(--acc)_12%,var(--line))] [@container_offer_(max-width:239px)]:min-h-[52px] [@container_offer_(max-width:239px)]:mx-2 [@container_offer_(max-width:239px)]:mb-2 [@container_offer_(max-width:239px)]:rounded-[14px] [@container_offer_(min-width:380px)]:min-h-16 [@container_offer_(min-width:380px)]:mx-3 [@container_offer_(min-width:380px)]:mb-3";
// CartStepper (+ qty −) inside the bar (which clips: focus rings are drawn inside the buttons); small cards in the cart
// put it across the card, wide ones give its buttons more room
const STEP =
  "relative z-2 flex-none flex items-stretch bg-acc text-acc-ink [&_button]:grid [&_button]:place-items-center [&_button]:w-11 [&_button]:[border:0] [&_button]:bg-transparent [&_button]:text-inherit [&_button]:cursor-pointer [&_button]:transition-[background] [&_button]:duration-150 [&_button]:hover:bg-[color-mix(in_srgb,#000_14%,transparent)] [&_button[aria-disabled]]:opacity-45 [&_button[aria-disabled]]:cursor-not-allowed [&_button]:focus-visible:[outline:3px_solid_var(--accInk)] [&_button]:focus-visible:-outline-offset-6 [&_.ico]:size-[18px] [&_output]:grid [&_output]:place-items-center [&_output]:min-w-[30px] [&_output]:text-[17px] [&_output]:font-bold [&_output]:tabular-nums [@container_offer_(max-width:239px)]:justify-between [@container_offer_(max-width:239px)]:min-h-11 [@container_offer_(min-width:380px)]:[&_button]:w-[50px]";
