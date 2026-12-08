"use client";

import Link from "@/components/Link";
import { useLocale, useT } from "@/components/LocaleProvider";
import { money } from "@/lib/format";
import type { ProductCardVM } from "@/lib/mappers";
import { addAndToast, CartStepper, useKeepFocus } from "../CardActions";
import { Icon } from "../Icon";
import { ProductImage } from "../ProductImage";

/** A saved product's card data plus its "type · size" line (from /api/products). */
export interface SavedVM extends ProductCardVM {
  meta: string | null;
}

// the list (WishlistView) is the size container "saved": up to 620px the row stacks (photo beside the text, the price
// and the actions in a row under them)
const act = "z-2 inline-flex items-center justify-center gap-2 min-h-[46px] px-[18px] py-0 [border:0] rounded-[999px] text-[14.5px] font-semibold whitespace-nowrap cursor-pointer [transition:filter_0.2s,background_0.2s] hover:[filter:brightness(1.1)] [@container_saved_(max-width:620px)]:min-h-11 [@container_saved_(max-width:620px)]:px-4 [@container_saved_(max-width:620px)]:text-[14px] motion-reduce:[transition:none]";
const actButton = `${act} relative bg-acc text-acc-ink focus-visible:[outline:3px_solid_var(--acc)] focus-visible:outline-offset-3`;
const actIco = "size-[18px] flex-none";
const brandCls = "relative z-2 self-start max-w-full py-1.5 -my-1.5 overflow-hidden text-ellipsis whitespace-nowrap text-[12px] font-bold tracking-[0.07em] uppercase text-acc no-underline hover:underline hover:underline-offset-3";

/**
 * A saved product on /wishlist (2026-12-08, owner: "special cards"): a wide row, not a [display:grid] tile. The photo, then the
 * brand, the name, type · size and a status line (available + delivery time / last pieces / sold out / price soon),
 * then the price (the old one struck under it when on offer; the photo says "عرض", never a percentage) and two clear
 * actions: add to the cart (once it's there, a + qty − control to add more or take some out) and "شيل" (remove, with an
 * undo).
 * Stacks on narrow screens: photo beside the text, price and actions in a row under them. The whole row opens the
 * product (the name's link is stretched over it); the brand and the buttons keep their own actions.
 */
export function SavedCard({ p, deliveryTime, qty, onRemove }: {
  p: SavedVM;
  deliveryTime: string;
  /** how many are in the cart (0 when none) */
  qty: number;
  onRemove: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const out = p.stock === "out";
  const inCart = qty > 0 && p.priced && !out;
  const { box, keep } = useKeepFocus<HTMLDivElement>(inCart);
  const status = !p.priced
    ? { cls: "text-mut", text: t.card.noPrice }
    : out
      ? { cls: "text-mut", text: t.card.outOfStock }
      : p.stock === "low"
        ? { cls: "text-warn", text: t.card.lowStock }
        : { cls: "text-ok", text: t.wishlist.available1 };

  return (
    // keyboard: the ring goes around the whole row when its name link (data-name) has focus
    <li className="group/item relative [display:grid] grid-cols-[136px_minmax(0,1fr)_auto] [grid-template-areas:'thumb_body_side'] items-center gap-5 py-3 ps-3 pe-5 bg-card border border-line rounded-[22px] [transition:border-color_0.2s,box-shadow_0.3s] can-hover:hover:border-[color-mix(in_srgb,var(--acc)_30%,var(--line))] can-hover:hover:shadow-[0_18px_36px_-28px_rgba(40,10,25,0.42)] has-[[data-name]:focus-visible]:[outline:3px_solid_var(--acc)] has-[[data-name]:focus-visible]:outline-offset-3 [@container_saved_(max-width:620px)]:grid-cols-[104px_minmax(0,1fr)] [@container_saved_(max-width:620px)]:[grid-template-areas:'thumb_body'_'side_side'] [@container_saved_(max-width:620px)]:[align-items:start] [@container_saved_(max-width:620px)]:gap-y-3 [@container_saved_(max-width:620px)]:gap-x-3.5 [@container_saved_(max-width:620px)]:p-2.5 motion-reduce:[transition:none] motion-reduce:animate-none">
      {/* photo: fixed light colours (the multiply blend needs a light backdrop in dark mode too); sold out: faded */}
      <div className={`[grid-area:thumb] relative aspect-square overflow-hidden rounded-[16px] [&>:first-child]:block [&>:first-child]:w-full [&>:first-child]:h-full [@container_saved_(max-width:620px)]:rounded-[14px] ${p.image ? "isolate bg-[radial-gradient(circle_at_50%_44%,#fff_0%,#fbf6f4_50%,#f1e7e4_100%)] [&>img]:p-[10%] [&>img]:mix-blend-multiply" : "bg-tile"} ${out ? "[&>:first-child]:opacity-45 [&>:first-child]:[filter:grayscale(0.6)]" : ""}`}>
        {/* the name is the link's text, so the photo is decorative */}
        <ProductImage image={p.image} bottle={p.bottle} sizes="(max-width: 600px) 104px, 150px" alt="" />
        {/* on offer: a small bookmark ribbon with the word, never a percentage */}
        {p.priced && p.discountPercent > 0 && <span className="absolute top-0 inset-s-2.5 pt-1.5 px-2 pb-3 bg-[linear-gradient(180deg,#bb1b54,#a8174a)] text-white text-[11.5px] font-bold leading-[1.2] [clip-path:polygon(0_0,100%_0,100%_100%,50%_calc(100%_-_6px),0_100%)]">{t.offers.ribbon}</span>}
      </div>

      <div className="[grid-area:body] flex flex-col gap-1 min-w-0">
        {p.brand && (
          p.brandSlug
            ? <Link className={brandCls} href={`/brands/${p.brandSlug}`}><bdi>{p.brand}</bdi></Link>
            : <span className={brandCls}><bdi>{p.brand}</bdi></span>
        )}
        <Link
          data-name
          className="text-ink text-[16px] font-semibold leading-[1.55] no-underline line-clamp-2 [transition:color_0.2s] after:content-[''] after:absolute after:inset-0 after:z-1 after:rounded-[inherit] focus-visible:[outline:none] can-hover:group-hover/item:text-acc [@container_saved_(max-width:620px)]:text-[15px] motion-reduce:[transition:none] motion-reduce:animate-none"
          href={`/products/${p.slug}`}
        >
          {p.name}
        </Link>
        {p.meta && <p className="m-0 text-mut text-[13.5px] leading-[1.5] overflow-hidden text-ellipsis whitespace-nowrap [@container_saved_(max-width:620px)]:text-[12.5px]">{p.meta}</p>}
        <p className={`flex flex-wrap items-center gap-y-0.5 gap-x-2 mt-1 mb-0 text-[13.5px] font-semibold leading-[1.5] [@container_saved_(max-width:620px)]:text-[12.5px] ${status.cls}`}>
          <span className="flex-none size-2 rounded-[50%] bg-current" aria-hidden="true" />
          {status.text}
          {p.priced && !out && deliveryTime && <span className="text-mut font-medium before:content-['·'] before:me-2 [@container_saved_(max-width:620px)]:basis-full [@container_saved_(max-width:620px)]:before:hidden">{t.card.delivery(deliveryTime)}</span>}
        </p>
      </div>

      <div className="[grid-area:side] flex flex-col items-end gap-3 [@container_saved_(max-width:620px)]:flex-row [@container_saved_(max-width:620px)]:flex-wrap [@container_saved_(max-width:620px)]:items-center [@container_saved_(max-width:620px)]:justify-between [@container_saved_(max-width:620px)]:gap-2.5 [@container_saved_(max-width:620px)]:pt-2.5 [@container_saved_(max-width:620px)]:[border-top:1px_dashed_var(--line)]">
        {/* no price yet: the status line says so */}
        {p.priced && (
          <p className="flex flex-col items-end gap-0.5 m-0 leading-[1.2] [@container_saved_(max-width:620px)]:items-start">
            <span className={`font-head text-[22px] font-bold whitespace-nowrap tabular-nums [@container_saved_(max-width:620px)]:text-[19px] ${p.discountPercent > 0 ? "text-acc" : "text-ink"}`}>{p.discountPercent > 0 && <span className="sr-only">{t.offers.nowPrice}: </span>}{money(p.finalPrice, locale)}</span>
            {p.discountPercent > 0 && <s className="text-mut text-[13.5px] whitespace-nowrap tabular-nums [@container_saved_(max-width:620px)]:text-[12.5px]"><span className="sr-only">{t.offers.wasPrice}: </span>{money(p.price, locale)}</s>}
          </p>
        )}
        <div className="flex flex-col items-stretch gap-1.5 min-w-[176px] [@container_saved_(max-width:620px)]:flex-row [@container_saved_(max-width:620px)]:items-center [@container_saved_(max-width:620px)]:min-w-0 [@container_saved_(max-width:620px)]:ms-auto" ref={box}>
          {p.priced && !out ? (
            inCart ? (
              // in the cart: + qty − in the button's place, to add more or take some out
              <CartStepper
                className="relative z-2 flex items-center justify-between min-h-[46px] rounded-[999px] bg-acc text-acc-ink [&_button]:grid [&_button]:place-items-center [&_button]:w-[46px] [&_button]:h-[46px] [&_button]:[border:0] [&_button]:rounded-[50%] [&_button]:bg-transparent [&_button]:text-inherit [&_button]:cursor-pointer [&_button]:[transition:background_0.15s] [&_button:hover]:bg-[color-mix(in_srgb,#000_14%,transparent)] [&_button[aria-disabled]]:opacity-45 [&_button[aria-disabled]]:cursor-not-allowed [&_button:focus-visible]:[outline:3px_solid_var(--accInk)] [&_button:focus-visible]:-outline-offset-5 [&_.ico]:size-[18px] [&_output]:min-w-[32px] [&_output]:text-center [&_output]:text-[17px] [&_output]:font-bold [&_output]:tabular-nums [@container_saved_(max-width:620px)]:min-w-[132px] [@container_saved_(max-width:620px)]:min-h-11 [@container_saved_(max-width:620px)]:[&_button]:w-11 [@container_saved_(max-width:620px)]:[&_button]:h-11 motion-reduce:[&_button]:[transition:none] motion-reduce:[&_button]:animate-none"
                slug={p.slug}
                name={p.name}
                qty={qty}
                onEmpty={keep}
              />
            ) : (
              <button
                type="button"
                className={actButton}
                aria-label={`${t.a11y.addToCart}: ${p.name}`}
                onClick={() => {
                  keep();
                  addAndToast(t, p.slug, p.name);
                }}
              >
                <Icon name="bag" className={actIco} />
                {t.product.addToCart}
              </button>
            )
          ) : out ? (
            <button type="button" className={`${actButton} disabled:bg-line disabled:text-mut disabled:cursor-not-allowed disabled:[filter:none]`} disabled>
              <Icon name="x" className={actIco} />
              {t.card.outOfStock}
            </button>
          ) : (
            // no price yet: it can't be bought; this is part of the row's link
            <span className={`${act} static bg-transparent text-acc shadow-[inset_0_0_0_1px_var(--line)]`} aria-hidden="true">{t.offers.viewProduct}<Icon name="chev" className="size-4 flex-none [transform:rotate(var(--fwd))]" /></span>
          )}
          <button
            type="button"
            className="relative z-2 inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-0 [border:0] rounded-[999px] bg-transparent text-mut text-[14px] font-semibold cursor-pointer [transition:color_0.15s,background_0.15s] hover:text-acc hover:bg-blush2 focus-visible:[outline:3px_solid_var(--acc)] focus-visible:outline-offset-2 [@container_saved_(max-width:620px)]:w-11 [@container_saved_(max-width:620px)]:p-0 motion-reduce:[transition:none] motion-reduce:animate-none"
            aria-label={t.wishlist.removeLabel(p.name)}
            onClick={onRemove}
          >
            <Icon name="x" className="size-4 flex-none" />
            <span className="[@container_saved_(max-width:620px)]:absolute [@container_saved_(max-width:620px)]:w-px [@container_saved_(max-width:620px)]:h-px [@container_saved_(max-width:620px)]:overflow-hidden [@container_saved_(max-width:620px)]:[clip-path:inset(50%)] [@container_saved_(max-width:620px)]:whitespace-nowrap">{t.wishlist.remove}</span>
          </button>
        </div>
      </div>
    </li>
  );
}
