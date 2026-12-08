"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "@/components/Link";
import { useLocale, useT } from "@/components/LocaleProvider";
import { percent } from "@/lib/format";
import type { MenuLink, ProductCardVM } from "@/lib/mappers";
import { AddButton, WishButton } from "../CardActions";
import { Icon } from "../Icon";
import { Price } from "../Price";
import { ProductImage } from "../ProductImage";

// the three badges under a product's name
const BADGE = "text-[12px] font-semibold py-0.5 px-2.5 rounded-[999px]";
// the round arrows on the shelf's ends (hidden at the ends, and on phones / small tablets, which swipe)
const NAV =
  "absolute top-[105px] [translate:0_-50%] z-2 size-12 rounded-[50%] [border:0] bg-white text-[#1f1a1e] shadow-[0_8px_22px_rgba(60,20,30,0.16)] [display:grid] place-items-center cursor-pointer [transition:opacity_0.2s,color_0.2s] hover:not-disabled:text-acc disabled:opacity-0 disabled:pointer-events-none [&[hidden]]:hidden max-tab-m:hidden motion-reduce:[transition:none]";

/**
 * Homepage product rail (home.product-rail), owner's pick 2026-12-05 ("الواجهة"): the products stand on a shelf like
 * a boutique window, with no card boxes, on a warm band. Scrolls with the arrows (hidden at the ends) or by swiping.
 */
export function ProductShelf({ title, subtitle, more, products }: { title: string; subtitle: string | null; more: MenuLink; products: ProductCardVM[] }) {
  const t = useT();
  const rtl = useLocale() === "ar";
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false, fits: false });

  const measure = useCallback(() => {
    const el = list.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const x = Math.abs(el.scrollLeft); // negative in RTL
    setEnds({ start: x <= 6, end: x >= max - 6, fits: max <= 6 });
  }, []);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    el.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, [measure]);

  // d = 1 moves towards the inline end: the negative x direction in Arabic (RTL), the positive one in English
  const go = (d: 1 | -1) => {
    const el = list.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: (rtl ? -d : d) * el.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  if (!products.length) return null;
  return (
    // white band, owner's request 2026-12-05 (stays white in dark mode too, so the photos blend into it)
    <section className="band [--shop-bg:#fff] bg-(color:--shop-bg) text-[#1f1a1e] pt-11 pb-13 max-tab-m:pt-9 max-tab-m:pb-10" aria-labelledby={id}>
      <div className="wrap">
        <div className="flex flex-col items-center text-center mb-6">
          <h2 id={id} className="m-0">{title}</h2>
          {subtitle && <p className="mt-1.5 mx-0 mb-0 text-[#6d6470]">{subtitle}</p>}
          <Link className="more inline-flex items-center gap-1 min-h-11" href={more.href}>
            {more.label}
            <Icon name="chev" className="size-4 [transform:rotate(var(--fwd))]" />
          </Link>
        </div>
        <div className="relative">
          <button type="button" className={`${NAV} -inset-s-5`} aria-label={t.a11y.railPrev} disabled={ends.start} hidden={ends.fits} onClick={() => go(-1)}>
            <Icon name="chev" className="[transform:rotate(calc(-1_*_var(--fwd)))]" />
          </button>
          <ul
            ref={list}
            className="list-none m-0 pt-0 px-1 pb-1.5 [display:grid] grid-flow-col auto-cols-[calc((100%_-_4_*_28px)_/_5)] gap-7 overflow-x-auto overscroll-x-contain snap-x snap-mandatory scroll-px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-lap:auto-cols-[calc((100%_-_3_*_24px)_/_4)] max-lap:gap-6 max-tab-m:auto-cols-[44%] max-tab-m:gap-5"
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
              if (e.key === "ArrowRight") go(rtl ? -1 : 1);
            }}
          >
            {products.map((p) => {
              const href = `/products/${p.slug}`;
              return (
                <li key={p.slug} className="group/item relative snap-start min-w-0 flex flex-col gap-3.5">
                  {/* the photo sits on its own backdrop in the band's colour, so the white of the photo disappears into the
                      band; the shelf: each product's piece (::after) reaches into the gaps, so the pieces join into one ledge */}
                  <Link
                    className={`relative block h-[210px] [&>*]:w-full [&>*]:h-full [&>*]:block [&>*]:object-[center_bottom] [&>*]:pt-0 [&>*]:px-[6%] [&>*]:pb-[13px] [&>*]:[transition:transform_0.35s] motion-safe:group-hover/item:[&>*]:[transform:translateY(-6px)] motion-reduce:[&>*]:[transition:none] after:content-[''] after:absolute after:-inset-x-3.5 after:bottom-0 after:h-3 after:rounded-[2px] after:bg-[linear-gradient(180deg,#fffafb_0%,#eed3dc_100%)] after:shadow-[0_14px_16px_-10px_rgba(110,20,55,0.35)] max-lap:after:-inset-x-3 max-tab-m:h-[170px] max-tab-m:after:-inset-x-2.5 ${p.image ? "bg-(color:--shop-bg) isolate [&>img]:mix-blend-multiply" : ""} ${p.stock === "out" ? "[&>*]:opacity-50" : ""}`}
                    href={href}
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    <ProductImage image={p.image} bottle={p.bottle} sizes="(max-width: 760px) 44vw, 220px" />
                  </Link>
                  <WishButton slug={p.slug} />
                  <div className="flex flex-col items-center gap-1 text-center">
                    {p.brand && <span className="text-[12.5px] text-[#6d6470] [direction:ltr]">{p.brand}</span>}
                    <Link className="font-semibold text-[15px] leading-[1.55] text-[#1f1a1e] no-underline line-clamp-2 hover:text-acc" href={href}>{p.name}</Link>
                    {p.stock !== "out" && p.discountPercent > 0 && <span className={`${BADGE} bg-[#a8174a] text-white`}>{t.card.sale(percent(p.discountPercent))}</span>}
                    {p.stock === "low" && <span className={`${BADGE} bg-[#fff1dc] text-[#8a4b00]`}>{t.card.lowStock}</span>}
                    {p.stock === "out" && <span className={`${BADGE} bg-[#1f1a1e] text-white`}>{t.card.outOfStock}</span>}
                    <div className="flex items-center justify-center gap-2.5 min-h-7">
                      {p.priced ? (
                        <>
                          <Price price={p.price} finalPrice={p.finalPrice} discountPercent={p.discountPercent} />
                          <AddButton slug={p.slug} name={p.name} out={p.stock === "out"} />
                        </>
                      ) : (
                        <span className="text-[#6d6470] font-semibold text-[14px]">{t.card.noPrice}</span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <button type="button" className={`${NAV} -inset-e-5`} aria-label={t.a11y.railNext} disabled={ends.end} hidden={ends.fits} onClick={() => go(1)}>
            <Icon name="chev" className="[transform:rotate(var(--fwd))]" />
          </button>
        </div>
      </div>
    </section>
  );
}
