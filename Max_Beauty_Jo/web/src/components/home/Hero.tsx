import Image from "next/image";
import Link from "@/components/Link";
import { getT } from "@/lib/locale-server";
import type { CatalogVM, HomeSectionVM, ProductVM } from "@/lib/mappers";
import { Icon } from "../Icon";
import { Price } from "../Price";
import { ProductImage } from "../ProductImage";

type HeroVM = Extract<HomeSectionVM, { kind: "hero" }>;

/* Product photos have white backgrounds, so they blend (multiply) into their white cards, each an isolated element with
   a solid background. The cards stay white in dark mode too, so they keep the light-mode text colours (also for <Price>). */
const CARD =
  "[--ink:#1f1a1e] [--mut:#6d6470] [--acc:#a8174a] [--line:#efe3e3] absolute flex flex-col rounded-[26px] bg-white text-(--ink) no-underline isolate shadow-[0_34px_60px_-30px_rgb(30_0_14/0.7)] [transition:translate_0.3s_ease,box-shadow_0.3s_ease] max-ph-l:p-[7px] max-ph-l:rounded-[20px] motion-reduce:[transition:none]";
// a card that is a link (product cards) lifts on hover
const CARD_LINK = "group/card motion-safe:hover:[translate:0_-6px] hover:shadow-[0_44px_70px_-30px_rgb(30_0_14/0.8)]";
// the large card overlaps the side cards by about a tenth of the art, so their products stay in view
const MAIN = "w-[50%] top-[14%] inset-s-[25%] [rotate:-3deg] z-2 max-ph-l:w-[54%] max-ph-l:inset-s-[23%]";
// the photos have wide white margins: a small zoom makes the product itself bigger
const PHOTO =
  "block aspect-[1] rounded-[18px] overflow-hidden bg-white [&_img]:mix-blend-multiply [&_img]:[scale:1.14] [&_img]:[transition:scale_0.4s_ease] motion-safe:group-hover/card:[&_img]:[scale:1.2] motion-reduce:[&_img]:[transition:none] max-ph-l:rounded-[14px]";
const BRAND = "text-[12px] font-bold tracking-[0.06em] uppercase text-acc whitespace-nowrap overflow-hidden text-ellipsis";

/**
 * Homepage hero (home.hero), owner's pick 2026-12-05, idea "حملة": a full-width raspberry campaign band with a big
 * white title, the buttons and trust points, and the hero's products from Strapi on big tilted white cards (each opens
 * its product), with the badge as a round sticker. A hero image set in Strapi takes the large card. The large card is
 * a full product card (photo, brand, name, price or "view product"); the two behind it show the photo and the brand.
 */
export async function Hero({ x, catalog }: { x: HeroVM; catalog: CatalogVM }) {
  const t = await getT();
  const by = new Map(catalog.products.map((p) => [p.slug, p]));
  const products = x.products.map((slug) => by.get(slug)).filter((p): p is ProductVM => !!p);
  const main = x.image ? null : products[0] ?? null;
  const [side1, side2] = products.slice(x.image ? 0 : 1);
  const art = !!(x.image || main);

  return (
    // a raspberry campaign band that keeps its colours in dark mode too
    <section className="bg-[linear-gradient(135deg,#8f1240_0%,#a8174a_50%,#b4214f_100%)] text-white overflow-hidden [&_:focus-visible]:outline-white" aria-labelledby="home-hero">
      {/* phones and tablets: one column; the products come right after the buttons, the trust points after them */}
      <div className={`wrap [display:grid] gap-10 items-center py-[clamp(36px,5.5vw,80px)] max-tab-l:grid-cols-[1fr] max-tab-l:gap-y-0 ${art ? "grid-cols-[1fr_1.05fr]" : "grid-cols-[minmax(0,46rem)]"}`}>
        <div className="max-tab-l:contents">
          <h1 id="home-hero" className="text-white text-[length:clamp(34px,4.8vw,60px)] leading-[1.22]">{x.title}</h1>
          {x.subtitle && <p className="max-w-[32em] mt-[18px] mx-0 mb-[30px] text-[rgb(255_255_255/0.9)] text-[18px] leading-[1.85] max-ph-l:text-[17px] max-ph-l:mb-6">{x.subtitle}</p>}
          {(x.primary || x.secondary) && (
            <div className="cta">
              {x.primary && (
                <Link className="btn bg-white border-white text-[#8f1240] hover:bg-[#fdf0f3] hover:[filter:none]" href={x.primary.href}>
                  <Icon name="spark" />
                  {x.primary.label}
                </Link>
              )}
              {x.secondary && (
                <Link className="btn ghost text-white border-[rgb(255_255_255/0.85)] hover:bg-[rgb(255_255_255/0.12)]" href={x.secondary.href}>
                  {x.secondary.label}
                </Link>
              )}
            </div>
          )}
          {x.trust.length > 0 && (
            <ul className="list-none flex flex-wrap gap-y-2.5 gap-x-[26px] mt-[34px] mx-0 mb-0 pt-5 px-0 pb-0 [border-top:1px_solid_rgb(255_255_255/0.25)] text-[14.5px] font-medium max-tab-l:order-1 max-ph-l:gap-x-5">
              {x.trust.map((t, i) => (
                <li key={i} className="flex items-center gap-2">
                  {t.icon && <Icon name={t.icon} className="size-5" />}
                  {t.title}
                </li>
              ))}
            </ul>
          )}
        </div>
        {art && (
          // the art: a soft halo, three big tilted white cards and the round badge sticker
          <div className="relative w-full max-w-[600px] aspect-[1] justify-self-center before:content-[''] before:absolute before:inset-[6%] before:rounded-[50%] before:bg-[rgb(255_255_255/0.1)] before:shadow-[0_0_0_30px_rgb(255_255_255/0.05)] max-tab-l:max-w-[460px] max-tab-l:mt-[30px] max-ph-l:max-w-[380px]">
            {x.image ? (
              <span className={`${CARD} ${MAIN} p-[3%] aspect-[0.82]`}>
                <Image className="mix-blend-normal w-full h-full object-cover rounded-[20px]" src={x.image.url} alt={x.image.alt} width={x.image.width} height={x.image.height} priority sizes="(max-width: 900px) 60vw, 320px" />
              </span>
            ) : (
              main && <MainCard p={main} view={t.hero.viewProduct} />
            )}
            {side1 && <SideCard p={side1} cls="w-[37%] top-[1%] inset-s-[-1%] [rotate:-7deg] max-ph-l:w-[36%]" />}
            {/* side2's brand (its second span) sits at its outer edge (the large card covers its inner edge) */}
            {side2 && <SideCard p={side2} cls="w-[37%] bottom-[1%] inset-e-[-1%] [rotate:7deg] z-1 max-ph-l:w-[36%] [&>span+span]:items-end" />}
            {x.badgeTitle && (
              <span className="absolute top-[1%] inset-e-[3%] z-3 w-[clamp(112px,11vw,140px)] aspect-[1] [display:grid] place-content-center gap-0.5 p-3.5 rounded-[50%] text-center bg-[#fbe9c8] text-[#5a1230] [rotate:12deg] shadow-[0_16px_30px_-14px_rgb(30_0_14/0.6)] [outline:2px_dashed_rgb(90_18_48/0.35)] -outline-offset-8 max-ph-l:w-24 max-ph-l:p-2.5">
                <b className="font-head text-[15px] font-semibold leading-[1.3] max-ph-l:text-[14px]">{x.badgeTitle}</b>
                {x.badgeText && <small className="text-[12px] leading-[1.35] max-ph-l:hidden">{x.badgeText}</small>}
              </span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/** The large card: a full product card. The photo is decorative here (alt=""): the name is right under it, in the
 *  same link. */
function MainCard({ p, view }: { p: ProductVM; view: string }) {
  return (
    <Link className={`${CARD} ${CARD_LINK} ${MAIN} p-2.5`} href={`/products/${p.slug}`}>
      <span className={PHOTO}>
        <ProductImage image={p.image} bottle={p.bottle} sizes="(max-width: 560px) 58vw, (max-width: 900px) 240px, 300px" priority alt="" />
      </span>
      <span className="flex flex-col gap-[3px] pt-2.5 px-2 pb-1.5 min-w-0 max-ph-l:pt-[7px] max-ph-l:px-[5px] max-ph-l:pb-[3px] max-ph-l:gap-0.5">
        {p.brand && <span className={BRAND}><bdi>{p.brand}</bdi></span>}
        <span className="text-[15.5px] font-semibold leading-[1.5] text-ink line-clamp-2 max-ph-l:text-[13.5px]">{p.name}</span>
        <span className="flex items-center justify-between gap-2.5 mt-2 max-ph-l:mt-[5px]">
          {p.priced ? <Price price={p.price} finalPrice={p.finalPrice} discountPercent={p.discountPercent} /> : <span className="text-[14px] font-semibold text-[#8f1240] max-ph-l:text-[12.5px]">{view}</span>}
          <span className="[display:grid] place-items-center flex-none size-[38px] rounded-[50%] bg-[#fbe9ef] text-[#8f1240] [transition:background_0.2s,color_0.2s] group-hover/card:bg-[#8f1240] group-hover/card:text-white max-ph-l:size-8 motion-reduce:[transition:none]" aria-hidden="true">
            <Icon name="chev" className="size-[18px] [rotate:var(--fwd)]" />
          </span>
        </span>
      </span>
    </Link>
  );
}

/** A card behind the large one: the photo and the brand (its name is the link's accessible name). */
function SideCard({ p, cls }: { p: ProductVM; cls: string }) {
  return (
    <Link className={`${CARD} ${CARD_LINK} p-[9px] ${cls}`} href={`/products/${p.slug}`} aria-label={p.brand ? `${p.brand}: ${p.name}` : p.name}>
      <span className={PHOTO}>
        <ProductImage image={p.image} bottle={p.bottle} sizes="(max-width: 560px) 40vw, 240px" alt="" />
      </span>
      {p.brand && (
        <span className="flex flex-col gap-[3px] pt-2 px-1.5 pb-0.5 min-w-0 max-ph-l:gap-0.5" aria-hidden="true">
          <span className={BRAND}><bdi>{p.brand}</bdi></span>
        </span>
      )}
    </Link>
  );
}
