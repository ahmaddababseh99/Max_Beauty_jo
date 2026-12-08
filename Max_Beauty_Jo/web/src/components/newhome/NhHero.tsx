import Image from "next/image";
import Link from "@/components/Link";
import { getT } from "@/lib/locale-server";
import type { CatalogVM, HomeSectionVM, ProductVM } from "@/lib/mappers";
import { Icon } from "../Icon";
import { Price } from "../Price";
import { ProductImage } from "../ProductImage";

type HeroVM = Extract<HomeSectionVM, { kind: "hero" }>;
const css = (vars: Record<string, string | number>) => vars as React.CSSProperties;

// Entrance animations run once on load (none with reduced motion, globals.css); every animated element is visible in
// its base style, so with animations off the hero is simply shown. Toned down 2026-12-07: a still background, the badge
// as plain text, the trust points as a plain row, products resting on the podium.

// the product card and pebbles keep their light colours in dark mode (white photo backgrounds), so they set the light
// tokens themselves (the global tokens are resolved at :root; `color-scheme` here wouldn't switch them)
const LIGHT = "[--card:#fff] [--ink:#1f1a1e] [--mut:#6d6470] [--line:#efe3e3] [--acc:#a8174a] [--accInk:#fff] [--ok:#17724e] text-ink";
// the podium's card (the first product, or the hero image); a hover lifts it a little
const CARD =
  `${LIGHT} relative z-2 w-[60%] flex flex-col bg-card no-underline rounded-[28px] ` +
  "shadow-[0_34px_60px_-26px_rgb(80_10_40/0.4),0_0_0_1px_var(--line)] [transition:scale_0.35s_var(--ease),box-shadow_0.35s] " +
  "hover:[scale:1.025] hover:shadow-[0_40px_70px_-26px_rgb(80_10_40/0.48),0_0_0_1px_var(--line)] " +
  "max-ph-l:w-[62%] max-ph-l:p-2.5 max-ph-l:rounded-[22px]";
// in a ≤ 560px row each button takes the full width
const BTN_PHONE = "max-ph-l:flex-[1_1_100%]";

/**
 * Homepage hero, idea "هالة": a calm light blush stage. The badge as a plain line of text, the title rising in word by
 * word (its last words in the accent colour), then the subtitle, buttons and the trust points as a plain row. Beside
 * it, the hero's products from Strapi on a round podium: the first as a full card in the middle, the next two as round
 * "pebbles" on the ring. A hero image set in Strapi takes the card's place. Toned down 2026-12-07 (owner: "tone down
 * the AI details"): no moving glow, drawn underline, twinkling sparkles, floating products, turning ring or pills.
 */
export async function NhHero({ x, catalog }: { x: HeroVM; catalog: CatalogVM }) {
  const t = await getT();
  const by = new Map(catalog.products.map((p) => [p.slug, p]));
  const products = x.products.map((slug) => by.get(slug)).filter((p): p is ProductVM => !!p);
  const main = x.image ? null : products[0] ?? null;
  const pebbles = products.slice(x.image ? 0 : 1, x.image ? 2 : 3);
  const art = !!(x.image || main);

  // the last words are in the accent colour (two when the title is long enough)
  const words = x.title.split(/\s+/).filter(Boolean);
  const cut = words.length >= 4 ? words.length - 2 : words.length > 1 ? words.length - 1 : words.length;
  const lead = words.slice(0, cut);
  const tail = words.slice(cut);
  const word = "inline-block animate-[nhHero-word_0.6s_var(--ease)_both] [animation-delay:calc(90ms_+_var(--w)_*_60ms)]";

  return (
    <section
      className={
        "[--ease:cubic-bezier(0.2,0.8,0.2,1)] relative isolate overflow-hidden [padding-block:clamp(36px,6vw,80px)_clamp(40px,5vw,72px)] " +
        "[background:radial-gradient(90%_70%_at_50%_0%,color-mix(in_srgb,var(--blush)_70%,transparent),transparent_70%),linear-gradient(180deg,var(--blush2),var(--bg)_92%)]"
      }
      aria-labelledby="nh-hero"
    >
      {/* text only (no image, no products): one centred column */}
      <div
        className={`wrap [display:grid] gap-[clamp(28px,4vw,60px)] items-center ${
          art ? "grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] max-tab-l:grid-cols-[minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)] text-center"
        }`}
      >
        <div className={art ? "max-tab-l:text-center" : "max-w-[780px] mx-auto max-tab-l:text-center"}>
          {x.badgeTitle && (
            <p className="m-[0_0_14px] text-[15px] font-semibold leading-[1.6] text-acc animate-[nhHero-fadeUp_0.5s_var(--ease)_both] max-ph-l:text-[13px]">
              {x.badgeTitle}
              {x.badgeText && <span className="text-mut font-medium"> · {x.badgeText}</span>}
            </p>
          )}

          {/* Latin words are wider: a smaller size keeps the English title to about three lines */}
          <h1
            id="nh-hero"
            className="text-[clamp(34px,5vw,62px)] leading-[1.3] text-ink max-ph-l:text-[clamp(30px,8.6vw,40px)] [&:lang(en)]:text-[clamp(32px,4.1vw,52px)] [&:lang(en)]:leading-[1.2]"
          >
            <span className="absolute w-px h-px overflow-hidden [clip-path:inset(50%)] whitespace-nowrap">{x.title}</span>
            <span aria-hidden="true">
              {lead.map((w, i) => (
                <span key={i}>
                  <span className={word} style={css({ "--w": i })}>{w}</span>{" "}
                </span>
              ))}
              {tail.length > 0 && (
                <span className="inline-block text-acc">
                  {tail.map((w, i) => (
                    <span key={i}>
                      <span className={word} style={css({ "--w": cut + i })}>{w}</span>
                      {i < tail.length - 1 ? " " : ""}
                    </span>
                  ))}
                </span>
              )}
            </span>
          </h1>

          {x.subtitle && (
            <p
              className={`text-[clamp(16.5px,1.35vw,19px)] leading-[1.85] text-mut max-w-[34em] ${art ? "m-[20px_0_30px]" : "m-[20px_auto_30px]"} animate-[nhHero-fadeUp_0.6s_var(--ease)_0.45s_both] max-tab-l:mx-auto max-ph-l:text-[16.5px] max-ph-l:[margin-block:16px_24px]`}
            >
              {x.subtitle}
            </p>
          )}

          {(x.primary || x.secondary) && (
            <div className={`flex flex-wrap gap-3 ${art ? "" : "justify-center"} animate-[nhHero-fadeUp_0.6s_var(--ease)_0.55s_both] max-tab-l:justify-center`}>
              {x.primary && (
                <Link
                  className={
                    "btn relative overflow-hidden min-h-[54px] px-6.5 shadow-[0_14px_30px_-12px_color-mix(in_srgb,var(--acc)_70%,transparent)] " +
                    "after:content-[''] after:absolute after:inset-0 after:pointer-events-none " +
                    "after:bg-[linear-gradient(110deg,transparent_30%,rgb(255_255_255/0.38)_50%,transparent_70%)] " +
                    `after:[transform:translateX(-120%)] after:[transition:transform_0.7s_ease] hover:after:[transform:translateX(120%)] ${BTN_PHONE}`
                  }
                  href={x.primary.href}
                >
                  <Icon name="spark" />
                  {x.primary.label}
                </Link>
              )}
              {x.secondary && (
                // its resting background and border are .btn.ghost's (they always won over this button's own)
                <Link
                  className={`btn ghost group/sec min-h-[54px] px-5.5 [backdrop-filter:blur(6px)] [transition:border-color_0.2s,background_0.2s] hover:border-ink hover:bg-card ${BTN_PHONE}`}
                  href={x.secondary.href}
                >
                  {x.secondary.label}
                  <span
                    className="inline-grid [&_.ico]:size-4.5 [&_.ico]:[transform:rotate(var(--fwd))] [&_.ico]:[transition:transform_0.25s_var(--ease)] group-hover/sec:[&_.ico]:[transform:rotate(var(--fwd))_translateY(3px)]"
                    aria-hidden="true"
                  >
                    <Icon name="chev" />
                  </span>
                </Link>
              )}
            </div>
          )}

          {x.trust.length > 0 && (
            // > 560px: two even columns, so four points read as 2 × 2 instead of a row of 3 and a lone 4th (2026-12-08)
            <ul
              className={`list-none m-[32px_0_0] p-[22px_0_0] border-t border-t-line flex flex-wrap gap-[12px_28px] ${art ? "" : "justify-center"} ph-l:[display:grid] ph-l:grid-cols-[repeat(2,minmax(0,max-content))] ph-l:gap-[14px_40px] max-tab-l:justify-center max-ph-l:gap-[10px_20px] max-ph-l:mt-6 max-ph-l:pt-4.5`}
            >
              {x.trust.map((p, i) => (
                <li
                  key={i}
                  className="inline-flex items-center gap-2 text-[14.5px] font-medium leading-[1.5] animate-[nhHero-fadeUp_0.5s_var(--ease)_both] [animation-delay:calc(0.68s_+_var(--i)_*_60ms)] max-ph-l:text-[13.5px]"
                  style={css({ "--i": i })}
                >
                  <span className="inline-grid flex-none text-acc [&_.ico]:size-4.5"><Icon name={p.icon ?? "check"} /></span>
                  {p.title}
                </li>
              ))}
            </ul>
          )}
        </div>

        {art && (
          // the podium
          <div className="relative w-[min(100%,520px)] [aspect-ratio:1] mx-auto [display:grid] place-items-center animate-[nhHero-stageIn_0.9s_var(--ease)_0.15s_both] max-tab-l:w-[min(86%,440px)] max-tab-l:mt-2 max-ph-l:w-[92%]">
            <span
              className={
                // owner 2026-12-08: "make the circle move", then "make an animation for the circle": it breathes (rises
                // and grows, then settles, every 5 s) once the podium has come in; with the rings below, the only looping
                // motion on the page; none with reduced motion
                "absolute inset-[9%] rounded-[50%] [will-change:transform] motion-safe:animate-[nhHero-podium_5s_ease-in-out_1.1s_infinite] " +
                "bg-[radial-gradient(circle_at_50%_32%,var(--card)_0%,color-mix(in_srgb,var(--acc)_9%,var(--card))_55%,color-mix(in_srgb,var(--acc)_20%,var(--blush))_100%)] " +
                "shadow-[inset_0_-24px_60px_color-mix(in_srgb,var(--acc)_12%,transparent),0_50px_90px_-40px_color-mix(in_srgb,var(--acc)_55%,transparent)]"
              }
              aria-hidden="true"
            />
            {/* two rings ripple out from the circle's edge to the dashed ring and fade, one every 2 s (hidden while
                waiting to start, and with reduced motion) */}
            {[0, 1].map((k) => (
              <span
                key={k}
                className="absolute inset-[9%] rounded-[50%] border-2 border-[color-mix(in_srgb,var(--acc)_55%,transparent)] opacity-0 pointer-events-none motion-safe:animate-[nhHero-ripple_4s_cubic-bezier(0.25,0.6,0.35,1)_infinite]"
                style={{ animationDelay: `${1.1 + k * 2}s` }}
                aria-hidden="true"
              />
            ))}
            <svg
              className="absolute inset-0 w-full h-full overflow-visible fill-none [stroke:color-mix(in_srgb,var(--acc)_38%,transparent)] [stroke-width:0.35] [stroke-dasharray:1.2_2.4]"
              viewBox="0 0 100 100"
              aria-hidden="true"
              focusable="false"
            >
              <circle cx="50" cy="50" r="48" />
            </svg>

            {x.image ? (
              <span className={`${CARD} p-0 overflow-hidden [&_img]:block [&_img]:w-full [&_img]:h-auto`}>
                <Image src={x.image.url} alt={x.image.alt} width={x.image.width} height={x.image.height} priority sizes="(max-width: 900px) 62vw, 330px" />
              </span>
            ) : (
              main && <MainCard p={main} view={t.hero.viewProduct} />
            )}

            {pebbles.map((p, i) => (
              <Link
                key={p.slug}
                className={
                  `${LIGHT} absolute z-3 w-[30%] [aspect-ratio:1] rounded-[50%] [display:grid] place-items-center bg-card no-underline ` +
                  "shadow-[0_22px_40px_-18px_rgb(80_10_40/0.45),0_0_0_6px_color-mix(in_srgb,#fff_55%,transparent)] [transition:scale_0.35s_var(--ease)] hover:[scale:1.07] " +
                  (i === 0 ? "[inset-block-start:3%] [inset-inline-end:-1%]" : "[inset-block-start:27%] [inset-inline-start:-5%]")
                }
                href={`/products/${p.slug}`}
                aria-label={p.brand ? `${p.brand}: ${p.name}` : p.name}
              >
                <span className="block w-[72%] [aspect-ratio:1] rounded-[50%] overflow-hidden bg-white">
                  <ProductImage image={p.image} bottle={p.bottle} sizes="(max-width: 560px) 34vw, 180px" alt="" />
                </span>
                {p.brand && (
                  <span
                    className="absolute [inset-block-end:-8px] left-[50%] [translate:-50%_0] p-[3px_12px] rounded-[999px] bg-plum text-white whitespace-nowrap font-head font-semibold text-[11px] leading-[1.5] tracking-[0.06em] uppercase shadow-[0_8px_16px_-8px_rgb(43_20_38/0.6)] max-ph-l:text-[10px] max-ph-l:p-[2px_9px]"
                    aria-hidden="true"
                  >
                    <bdi>{p.brand}</bdi>
                  </span>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** The card in the middle of the podium: photo, brand, name, then the price or "view product". */
function MainCard({ p, view }: { p: ProductVM; view: string }) {
  return (
    <Link className={`${CARD} group/card p-3.5`} href={`/products/${p.slug}`}>
      <span className="block [aspect-ratio:1] rounded-[20px] overflow-hidden bg-white max-ph-l:rounded-[16px] [&_img]:[transition:scale_0.5s_var(--ease)] [&_svg]:[transition:scale_0.5s_var(--ease)] group-hover/card:[&_img]:[scale:1.05] group-hover/card:[&_svg]:[scale:1.05]">
        <ProductImage image={p.image} bottle={p.bottle} sizes="(max-width: 560px) 56vw, (max-width: 900px) 260px, 300px" priority alt="" />
      </span>
      <span className="[display:grid] gap-[3px] p-[12px_6px_2px] max-ph-l:p-[8px_4px_0]">
        {p.brand && (
          <span className="font-head font-semibold text-[12px] leading-[1.4] uppercase tracking-[0.08em] text-acc [direction:ltr] [text-align:var(--start)]">
            <bdi>{p.brand}</bdi>
          </span>
        )}
        <span className="text-[15px] leading-[1.55] font-medium line-clamp-2 max-ph-l:text-[13.5px]">{p.name}</span>
        <span className="flex items-center justify-between gap-2.5 mt-2">
          {p.priced ? <Price price={p.price} finalPrice={p.finalPrice} discountPercent={p.discountPercent} /> : <span className="text-[14px] font-semibold text-acc">{view}</span>}
          <span
            className="[display:grid] place-items-center size-9.5 rounded-[50%] flex-none bg-acc text-acc-ink [transition:transform_0.3s_var(--ease)] [&_.ico]:size-4.5 [&_.ico]:[transform:rotate(var(--fwd))] group-hover/card:[transform:translateX(calc(var(--x-fwd)_*_4px))] max-ph-l:size-8"
            aria-hidden="true"
          >
            <Icon name="chev" />
          </span>
        </span>
      </span>
    </Link>
  );
}
