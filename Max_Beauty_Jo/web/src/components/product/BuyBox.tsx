"use client";

import { useEffect, useRef, useState } from "react";
import { money } from "@/lib/format";
import type { BottleVM, ImageVM } from "@/lib/mappers";
import { toggleWish, useSaved } from "@/lib/saved";
import { toast } from "@/lib/toast";
import { addAndToast, CartStepper, useCartQty, useKeepFocus, WishButton } from "../CardActions";
import { Icon } from "../Icon";
import { ProductImage } from "../ProductImage";
import { useLocale, useT } from "@/components/LocaleProvider";

// Stock numbers are never sent to the browser; checkout re-checks the real stock in Strapi.
const MAX = 20;

const qtyBtn = "w-11 h-11 [border:0] [background:none] [display:grid] place-items-center text-inherit cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";

/**
 * Quantity, add to cart and the wishlist heart. On phones and tablets, once this row has scrolled up out of view, a
 * bar floats at the bottom of the screen (redesigned 2026-12-08, owner: "a perfect layout and nice UI + UX", and "make
 * the user able to add more"): the photo, the name and the price beside "أضف للسلة", which adds the quantity picked
 * above; once the product is in the cart it becomes the + qty − control of the cards (CartStepper), showing how many
 * are in the cart, to add more or take some out. While it shows, the page ends above it and toasts rise above it.
 */
export function BuyBox({ slug, name, out, price, image, bottle }: {
  slug: string;
  name: string;
  out: boolean;
  price: { price: number; finalPrice: number; discountPercent: number };
  image: ImageVM | null;
  bottle: BottleVM;
}) {
  const t = useT();
  const locale = useLocale();
  const [qty, setQty] = useState(1);
  const row = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState(false);
  const inCart = useCartQty(slug);
  const { box, keep } = useKeepFocus<HTMLDivElement>(inCart > 0);

  useEffect(() => {
    const el = row.current;
    if (!el || out) return;
    // shown only after the row has gone up past the top (not before the customer reached it)
    const io = new IntersectionObserver(([e]) => setBar(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [out]);

  const add = () => addAndToast(t, slug, name, qty);
  return (
    <>
      <div className="flex gap-2.5 items-center" ref={row}>
        <div className="flex items-center border border-line rounded-[999px] h-[52px] flex-none bg-card" role="group" aria-label={t.a11y.quantity}>
          <button type="button" className={qtyBtn} aria-label={t.a11y.increase} disabled={out || qty >= MAX} onClick={() => setQty((q) => Math.min(MAX, q + 1))}>
            <Icon name="plus" className="size-[18px]" />
          </button>
          <output className="min-w-[26px] text-center font-semibold" aria-live="polite">{qty}</output>
          <button type="button" className={qtyBtn} aria-label={t.a11y.decrease} disabled={out || qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))}>
            <Icon name="minus" className="size-[18px]" />
          </button>
        </div>
        <button type="button" className="btn flex-1 min-h-[52px] text-[16.5px]" disabled={out} onClick={add}>
          <Icon name="bag" />
          {out ? t.product.outOfStock : t.product.addToCart}
        </button>
        <WishButton slug={slug} inline />
      </div>
      {/* phones and tablets (the bar is hidden above 900px): at most 640px wide, centred, above the home indicator. While
          it shows, the page ends above it and toasts rise above it (Toast reads --toast-lift from <body>). Narrow bars
          (container "buybar" up to 380px): a smaller photo and the short word "أضف" / "Add" on the button (its
          accessible name stays "أضف للسلة: …"), so the name and both prices keep their room. */}
      {!out && (
        <div
          className="@container/buybar fixed z-40 inset-x-[10px] bottom-[calc(10px_+_env(safe-area-inset-bottom))] max-w-[640px] mx-auto flex items-center gap-3 p-2 rounded-[24px] bg-card border border-[color-mix(in_srgb,var(--acc)_16%,var(--line))] shadow-[0_20px_40px_-18px_rgba(40,10,25,0.5),0_2px_8px_rgba(40,10,25,0.06)] [&[hidden]]:hidden tab-l:hidden motion-safe:[&:not([hidden])]:animate-[product-barIn_0.28s_cubic-bezier(0.2,0.8,0.2,1)] max-tab-l:[body:has(&:not([hidden]))]:pb-[calc(84px_+_env(safe-area-inset-bottom))] max-tab-l:[body:has(&:not([hidden]))]:[--toast-lift:calc(70px_+_env(safe-area-inset-bottom))]"
          hidden={!bar}
        >
          {/* the photo on the studio backdrop of the cards (fixed light colours: the multiply blend needs them) */}
          <span className="flex-none w-[52px] h-[52px] rounded-[16px] overflow-hidden isolate bg-[radial-gradient(circle_at_50%_44%,#fff_0%,#fdf3f5_55%,#f4e1e6_100%)] [&>img]:p-1.5 [&>img]:mix-blend-multiply [&>svg]:w-full [&>svg]:h-full [&>svg]:block [@container_buybar_(max-width:380px)]:w-[46px] [@container_buybar_(max-width:380px)]:h-[46px] [@container_buybar_(max-width:380px)]:rounded-[14px]" aria-hidden="true">
            <ProductImage image={image} bottle={bottle} sizes="56px" alt="" />
          </span>
          <p className="flex-1 min-w-0 m-0 flex flex-col gap-0.5 leading-[1.3] [@container_buybar_(max-width:380px)]:gap-px">
            <span className="overflow-hidden text-ellipsis whitespace-nowrap text-[13.5px] font-semibold text-ink">{name}</span>
            <span className="flex items-baseline gap-2 whitespace-nowrap tabular-nums [@container_buybar_(max-width:380px)]:gap-1.5">
              <b className="font-head text-[17px] font-bold text-acc [@container_buybar_(max-width:380px)]:text-[16px]">{price.discountPercent > 0 && <span className="sr-only">{t.offers.nowPrice}: </span>}{money(price.finalPrice, locale)}</b>
              {price.discountPercent > 0 && <s className="text-[12.5px] text-mut"><span className="sr-only">{t.offers.wasPrice}: </span>{money(price.price, locale)}</s>}
            </span>
          </p>
          <div className="flex-none flex" ref={box}>
            {inCart > 0 ? (
              // in the cart: + qty − (CartStepper), the same raspberry pill; hover shades only where there is a mouse
              // (on phones a tapped button would keep the shade)
              <CartStepper
                className="flex items-stretch h-[52px] rounded-[16px] overflow-hidden bg-acc text-acc-ink [&_button]:grid [&_button]:place-items-center [&_button]:w-[46px] [&_button]:[border:0] [&_button]:bg-transparent [&_button]:text-inherit [&_button]:cursor-pointer [&_button]:touch-manipulation [&_button]:[transition:background_0.15s] [&_button:active]:bg-[color-mix(in_srgb,#000_14%,transparent)] can-hover:[&_button:hover]:bg-[color-mix(in_srgb,#000_14%,transparent)] [&_button[aria-disabled]]:opacity-45 [&_button[aria-disabled]]:cursor-not-allowed [&_button:focus-visible]:[outline:3px_solid_var(--accInk)] [&_button:focus-visible]:-outline-offset-5 [&_.ico]:size-[18px] [&_output]:grid [&_output]:place-items-center [&_output]:min-w-[30px] [&_output]:text-[17px] [&_output]:font-bold [&_output]:tabular-nums [@container_buybar_(max-width:380px)]:[&_button]:w-[42px] motion-reduce:[&_button]:[transition:none]"
                slug={slug}
                name={name}
                qty={inCart}
                onEmpty={keep}
              />
            ) : (
              <button
                type="button"
                className="inline-flex items-center gap-2 min-h-[52px] px-5 py-0 [border:0] rounded-[16px] bg-acc text-acc-ink text-[15.5px] font-semibold whitespace-nowrap cursor-pointer touch-manipulation [transition:filter_0.2s,transform_0.15s] active:[transform:scale(0.97)] focus-visible:[outline:3px_solid_var(--acc)] focus-visible:outline-offset-2 can-hover:hover:[filter:brightness(1.08)] [@container_buybar_(max-width:380px)]:px-4 motion-reduce:[transition:none] motion-reduce:active:[transform:none]"
                aria-label={`${t.a11y.addToCart}: ${name}`}
                onClick={() => {
                  keep();
                  add();
                }}
              >
                <Icon name="bag" className="size-[19px] flex-none" />
                <span className="[@container_buybar_(max-width:380px)]:hidden">{t.product.addToCart}</span>
                <span className="hidden [@container_buybar_(max-width:380px)]:inline">{t.offers.add}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/** No price yet: it can't be bought, so the action is keeping it in the wishlist. */
export function SaveForLater({ slug }: { slug: string }) {
  const t = useT();
  const on = useSaved().wish.includes(slug);
  return (
    <button
      type="button"
      className={`btn ${on ? "ghost" : ""} min-h-[52px] text-[16.5px]`}
      aria-pressed={on}
      onClick={() => {
        const now = toggleWish(slug);
        toast(now ? { text: t.toast.saved, icon: "heart", action: { label: t.toast.view, href: "/wishlist" } } : { text: t.toast.unsaved });
      }}
    >
      <Icon name={on ? "check" : "heart"} className="size-[19px]" />
      {on ? t.product.savedLater : t.product.saveLater}
    </button>
  );
}
