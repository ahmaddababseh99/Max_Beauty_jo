import Image from "next/image";
import Link from "@/components/Link";
import { brandShowcase, bundlePrice, categorySlugs, railAllHref, railProducts } from "@/lib/catalog";
import { getT } from "@/lib/locale-server";
import type { CatalogVM, HomeSectionVM } from "@/lib/mappers";
import { toCard } from "@/lib/mappers";
import { symbolOf } from "@/lib/ingredient-symbol";
import { BrandShowcase } from "../home/BrandShowcase";
import { BundleCard } from "../home/HomeSections";
import { NewsletterForm } from "../home/NewsletterForm";
import { Icon } from "../Icon";
import { RichText } from "../RichText";
import { SvgIcon } from "../SvgIcon";
import { NhHero } from "./NhHero";
import { ShopTabs, type ShopTab } from "./ShopTabs";
import { Sparkle } from "./Sparkle";

type Of<K extends HomeSectionVM["kind"]> = Extract<HomeSectionVM, { kind: K }>;
const css = (vars: Record<string, string | number>) => vars as React.CSSProperties;

/** Section heading row of the journal and the routines: title + subtitle, the "see all" link at the end. */
const HEAD = "flex [align-items:end] justify-between gap-[12px_20px] flex-wrap mb-6";
const HEAD_H2 = "text-[clamp(24px,2.8vw,34px)]";
const HEAD_P = "m-[6px_0_0] text-mut";

/**
 * The homepage (since 2026-12-06; first previewed at /new-home): the Strapi homepage sections, in the admin's order.
 * Each section has its own idea: hero "هالة" (podium), products as category tabs, concerns as a bento grid, the
 * "why us" points as stops on a line, the homepage brand showcase on a rose panel, articles as a skin journal (cover
 * story + cards + dictionary preview) and a newsletter card. Motion: the hero's entrance on load and scroll-driven reveals; nothing loops. Toned down 2026-12-07
 * (owner: "tone down the AI details"): no scroll progress bar, glowing or turning borders, or decorative sparkles.
 * Everything is static with reduced motion.
 */
export function NewHome({ sections, catalog }: { sections: HomeSectionVM[]; catalog: CatalogVM }) {
  return (
    <div className="relative">
      {sections.map((x, i) => {
        const id = `nh-${i}`;
        switch (x.kind) {
          case "hero": return <NhHero key={i} x={x} catalog={catalog} />;
          case "rail": return <Shop key={i} x={x} catalog={catalog} />;
          case "concerns": return <Concerns key={i} id={id} x={x} catalog={catalog} />;
          case "features": return <WhyPath key={i} id={id} x={x} />;
          case "bundles": return <Bundles key={i} id={id} x={x} catalog={catalog} />;
          case "brands": return <Brands key={i} x={x} catalog={catalog} />;
          case "articles": return <Stories key={i} id={id} x={x} catalog={catalog} />;
          case "newsletter": return <Newsletter key={i} x={x} />;
          case "text":
            return (
              <section key={i} className="band">
                <div className={`wrap prose reveal max-w-[820px]`}>
                  {x.title && <h2 className="mb-3">{x.title}</h2>}
                  <RichText blocks={x.body} />
                </div>
              </section>
            );
        }
      })}
    </div>
  );
}

/** The product rail with a tab per top-level category (same product order as the rail's source). */
async function Shop({ x, catalog }: { x: Of<"rail">; catalog: CatalogVM }) {
  const t = await getT();
  const first = railProducts(catalog, x.source, x.products, x.limit);
  if (!first.length) return null;
  const per = Math.max(first.length, 4);
  const all = railProducts(catalog, x.source === "manual" ? "best_sellers" : x.source, [], catalog.products.length);
  const tabs: ShopTab[] = [{ slug: null, name: t.brands.allTab, products: first.map(toCard) }];
  for (const cat of catalog.categories) {
    const set = categorySlugs(catalog, cat.slug);
    const list = all.filter((p) => p.categories.some((s) => set.has(s))).slice(0, per);
    if (list.length) tabs.push({ slug: cat.slug, name: cat.name, products: list.map(toCard) });
  }
  return (
    <ShopTabs
      title={x.title}
      subtitle={x.subtitle}
      more={x.link ?? { label: t.rail.seeAll, href: railAllHref(x.source), highlight: false }}
      tabs={tabs}
    />
  );
}

/* The concern tiles: the first concern spans 2×2, the quiz link is a wide raspberry tile. Hover: the tile lifts, a soft
   glow opens in its corner, the icon tilts and the arrow fills.
   Phones (≤ 560px, 2026-12-08, the page was too long to scroll): compact tiles, the icon beside the name and the count;
   the first concern and the quiz keep the full width and one line of text; no drawn icon behind the first one, no round
   arrows (the whole tile is the link). About half the height it was. The smallest phones (≤ 374px): in the half-width
   tiles the icon sits above the name (beside it, names like "تجاعيد وخطوط دقيقة" broke into three short lines). */
const TILE =
  "group/tile [--ease:cubic-bezier(0.2,0.8,0.2,1)] relative isolate overflow-hidden flex flex-col gap-3 rounded-[24px] border no-underline " +
  "[transition:transform_0.35s_var(--ease),box-shadow_0.35s,border-color_0.35s] " +
  "before:content-[''] before:absolute before:-z-1 before:w-60 before:[aspect-ratio:1] before:rounded-[50%] before:[inset-block-start:-120px] before:[inset-inline-end:-100px] " +
  "before:opacity-0 before:[transform:scale(0.6)] before:[transition:opacity_0.4s,transform_0.6s_var(--ease)] hover:before:opacity-100 hover:before:[transform:scale(1)] " +
  "hover:[transform:translateY(-4px)] hover:border-[color-mix(in_srgb,var(--acc)_30%,var(--line))] " +
  "max-ph-l:[display:grid] max-ph-l:grid-cols-[auto_minmax(0,1fr)] max-ph-l:[grid-template-areas:'ic_txt'_'ic_foot'] max-ph-l:[align-content:center] " +
  "max-ph-l:items-center max-ph-l:gap-[2px_10px] max-ph-l:min-h-[68px] max-ph-l:rounded-[18px] max-ph-l:hover:[transform:none]";
const TILE_CONCERN =
  "text-ink border-[color-mix(in_srgb,var(--acc)_8%,var(--line))] hover:shadow-[0_24px_40px_-26px_rgb(80_10_40/0.4)] " +
  "before:bg-[radial-gradient(circle,color-mix(in_srgb,var(--acc)_20%,transparent),transparent_70%)]";
/** a half-width concern tile, tinted by its place in the grid (every 2nd of 3 on --tile, every 3rd faintly accent) */
const TILE_SMALL =
  `${TILE} ${TILE_CONCERN} p-5 max-ph-l:p-[10px_12px] ` +
  "max-ph-xs:grid-cols-[minmax(0,1fr)] max-ph-xs:[grid-template-areas:'ic'_'txt'_'foot'] max-ph-xs:justify-items-start max-ph-xs:gap-y-1.5 max-ph-xs:p-3";
const TINT_SMALL = ["bg-blush2", "bg-tile", "bg-[color-mix(in_srgb,var(--acc)_6%,var(--card))]"];
/** the large first concern */
const TILE_BIG = `${TILE} ${TILE_CONCERN} p-[clamp(22px,3vw,34px)] bg-[linear-gradient(160deg,var(--blush),var(--blush2))] max-ph-l:p-3.5`;
/** the quiz tile (white text on raspberry; dark text on pink in dark mode) */
const TILE_QUIZ =
  `${TILE} p-5 max-ph-l:p-3.5 text-acc-ink border-transparent ` +
  "bg-[linear-gradient(135deg,var(--acc),color-mix(in_srgb,var(--acc)_74%,light-dark(#2b1426,#ffd3df)))] " +
  "hover:shadow-[0_24px_44px_-24px_color-mix(in_srgb,var(--acc)_80%,transparent)] before:bg-[radial-gradient(circle,rgb(255_255_255/0.28),transparent_70%)]";

const IC =
  "[display:grid] place-items-center flex-none [transition:transform_0.45s_var(--ease)] group-hover/tile:[transform:rotate(-8deg)_scale(1.08)] max-ph-l:[grid-area:ic] " +
  "[&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-width:1.7] [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round]";
const IC_SHADOW = "shadow-[0_8px_16px_-10px_rgb(80_10_40/0.35)] max-ph-l:shadow-none";
const IC_SMALL =
  `${IC} ${IC_SHADOW} size-12.5 rounded-[16px] bg-card text-acc max-ph-l:size-10 max-ph-l:rounded-[13px] max-ph-xs:size-9 max-ph-xs:rounded-[12px] ` +
  "[&_svg]:size-6.5 max-ph-l:[&_svg]:size-[21px] max-ph-xs:[&_svg]:size-[19px]";
const IC_BIG = `${IC} ${IC_SHADOW} size-16.5 rounded-[20px] bg-card text-acc max-ph-l:size-11.5 max-ph-l:rounded-[15px] [&_svg]:size-8.5 max-ph-l:[&_svg]:size-6`;
const IC_QUIZ =
  `${IC} size-12.5 rounded-[16px] bg-[color-mix(in_srgb,var(--accInk)_16%,transparent)] text-acc-ink shadow-none max-ph-l:size-10 max-ph-l:rounded-[13px] ` +
  "[&_svg]:size-6.5 max-ph-l:[&_svg]:size-[21px]";

const TXT = "[display:grid] gap-1 max-ph-l:[grid-area:txt] max-ph-l:gap-0.5";
const TXT_BIG = "[display:grid] gap-2 mt-1.5 max-ph-l:[grid-area:txt] max-ph-l:m-0 max-ph-l:gap-0.5";
const NAME = "font-head font-semibold text-[18px] leading-[1.45] max-ph-l:leading-[1.4]";
const NAME_SMALL = `${NAME} max-ph-l:text-[14.5px]`;
const NAME_QUIZ = `${NAME} max-ph-l:text-[16.5px]`;
const NAME_BIG = "font-head font-semibold text-[clamp(24px,2.4vw,32px)] leading-[1.3] max-ph-l:text-[16.5px]";
const DESC_SMALL = "text-[14px] leading-[1.7] text-mut line-clamp-2 max-ph-l:hidden";
const DESC_BIG = "text-[16px] leading-[1.7] text-mut line-clamp-4 max-w-[24em] max-ph-l:text-[13px] max-ph-l:leading-[1.6] max-ph-l:line-clamp-1";
const DESC_QUIZ = "text-[14px] leading-[1.7] text-acc-ink opacity-88 line-clamp-2 max-ph-l:text-[13px] max-ph-l:leading-[1.6] max-ph-l:line-clamp-1";
const FOOT = "mt-auto flex items-center justify-between gap-2.5 max-ph-l:[grid-area:foot] max-ph-l:m-0";
const COUNT = "text-[13.5px] font-semibold max-ph-l:text-[12px]";
const ARR =
  "[display:grid] place-items-center size-9.5 flex-none rounded-[50%] border [transition:background_0.3s,color_0.3s,transform_0.3s_var(--ease)] " +
  "[&_.ico]:size-4.5 [&_.ico]:[transform:rotate(var(--fwd))] group-hover/tile:[transform:translateX(calc(var(--x-fwd)_*_3px))] max-ph-l:hidden";
const ARR_CONCERN = `${ARR} border-[color-mix(in_srgb,var(--acc)_32%,transparent)] text-acc group-hover/tile:bg-acc group-hover/tile:text-acc-ink`;
const ARR_QUIZ = `${ARR} border-[color-mix(in_srgb,var(--accInk)_45%,transparent)] text-acc-ink group-hover/tile:bg-acc-ink group-hover/tile:text-acc`;

/** "شو مشكلة بشرتك؟" as a bento grid: the first concern large, the quiz link as a wide raspberry tile. */
async function Concerns({ id, x, catalog }: { id: string; x: Of<"concerns">; catalog: CatalogVM }) {
  const t = await getT();
  const list = x.concerns.length ? x.concerns.map((s) => catalog.concerns.find((k) => k.slug === s)).filter((k) => !!k) : catalog.concerns;
  if (!list.length) return null;
  const counts = new Map<string, number>();
  for (const p of catalog.products) for (const k of p.concerns) counts.set(k, (counts.get(k) ?? 0) + 1);
  return (
    <section className="band" aria-labelledby={id}>
      <div className="wrap">
        <div className="[display:grid] grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-[8px_40px] [align-items:end] mb-6 max-tab-l:grid-cols-[minmax(0,1fr)] max-ph-l:mb-4 reveal">
          <h2 id={id} className="text-[clamp(26px,3.2vw,40px)]">{x.title}</h2>
          {x.subtitle && <p className="m-0 text-mut [justify-self:end] max-w-[30em] max-tab-l:[justify-self:start]">{x.subtitle}</p>}
        </div>
        <ul className="list-none m-0 p-0 [display:grid] grid-cols-[repeat(4,minmax(0,1fr))] auto-rows-[minmax(176px,auto)] grid-flow-dense gap-3.5 max-tab-l:grid-cols-[repeat(2,minmax(0,1fr))] max-tab-l:auto-rows-[minmax(150px,auto)] max-ph-l:gap-2 max-ph-l:auto-rows-auto">
          {list.map((k, i) => {
            const count = counts.get(k.slug) ?? 0;
            const big = i === 0;
            return (
              <li key={k.slug} className={`[display:grid] ${big ? "[grid-column:span_2] [grid-row:span_2] max-tab-l:[grid-row:span_1]" : ""} reveal`} style={css({ "--d": i === 0 ? 0 : (i - 1) % 2 })}>
                <Link className={big ? TILE_BIG : `${TILE_SMALL} ${TINT_SMALL[i % 3]}`} href={`/concerns/${k.slug}`}>
                  {i === 0 && (
                    <SvgIcon
                      className="absolute -z-1 w-[58%] [inset-block-end:-10%] [inset-inline-end:-6%] fill-none stroke-acc [stroke-width:1.1] [stroke-linecap:round] [stroke-linejoin:round] opacity-9 [transform:rotate(-12deg)] [transition:transform_0.9s_var(--ease)] group-hover/tile:[transform:rotate(-3deg)_scale(1.06)] max-ph-l:hidden"
                      markup={k.iconSvg}
                    />
                  )}
                  <span className={big ? IC_BIG : IC_SMALL}><SvgIcon markup={k.iconSvg} /></span>
                  <span className={big ? TXT_BIG : TXT}>
                    <b className={big ? NAME_BIG : NAME_SMALL}>{k.name}</b>
                    {k.description && <span className={big ? DESC_BIG : DESC_SMALL}>{k.description}</span>}
                  </span>
                  <span className={FOOT}>
                    {/* a zero count reads like an empty shelf, so it only shows once the concern has products */}
                    <small className={`${COUNT} text-acc`}>{count > 0 ? t.common.products(count) : t.concernsHome.explore}</small>
                    <span className={ARR_CONCERN} aria-hidden="true"><Icon name="chev" /></span>
                  </span>
                </Link>
              </li>
            );
          })}
          {x.link && (
            <li className="[display:grid] [grid-column:span_2] reveal">
              <Link className={TILE_QUIZ} href={x.link.href}>
                {/* the icon box's svg size wins over the sparkle's own (as it always did) */}
                <span className={IC_QUIZ}><Sparkle className="w-6 h-7" /></span>
                <span className={TXT}>
                  <b className={NAME_QUIZ}>{x.link.label}</b>
                  <span className={DESC_QUIZ}>{t.concernsHome.quizText}</span>
                </span>
                <span className={FOOT}>
                  <small className={`${COUNT} text-acc-ink`}>{t.concernsHome.quizGo}</small>
                  <span className={ARR_QUIZ} aria-hidden="true"><Icon name="chev" /></span>
                </span>
              </Link>
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}

/**
 * "ليش تطلب من …؟" on the plum band: the points as stops on a thin line (toned down 2026-12-07: the line is simply there,
 * without a scroll effect or glow; the icons have no glow; no big sparkle in the corner). The band sets the dark-mode
 * tokens itself (light text, pink accent on plum) in both themes: the global tokens are resolved at :root, so
 * `color-scheme` on a section doesn't switch them. Nothing here is a link: no hover. ≤ 760px: one column, the line runs
 * down beside the icons.
 */
function WhyPath({ id, x }: { id: string; x: Of<"features"> }) {
  if (!x.items.length) return null;
  return (
    <section
      className="band relative isolate overflow-hidden bg-plum [--ink:#f4eef1] [--mut:#cdbfc9] [--acc:#ff7aa2] [--accInk:#2a0f1b] text-ink py-[clamp(48px,6vw,88px)]"
      aria-labelledby={id}
    >
      <div className="wrap">
        <div className="text-center max-w-[640px] m-[0_auto_clamp(36px,5vw,56px)] max-tab-m:text-start max-tab-m:mx-0 reveal">
          <Sparkle className="block w-6.5 m-[0_auto_14px] text-acc max-tab-m:mx-0" />
          <h2 id={id} className="text-[clamp(26px,3.2vw,40px)]">{x.title}</h2>
          {x.subtitle && <p className="m-[10px_0_0] text-mut">{x.subtitle}</p>}
        </div>
        <div className="relative" style={css({ "--n": x.items.length })}>
          <span
            className="absolute top-[37px] h-0.5 rounded-[2px] inset-x-[calc(100%_/_(2_*_var(--n)))] bg-[rgb(255_122_162/0.35)] max-tab-m:inset-s-[37px] max-tab-m:inset-e-auto max-tab-m:top-[38px] max-tab-m:bottom-[38px] max-tab-m:w-0.5 max-tab-m:h-auto"
            aria-hidden="true"
          />
          <ul className="relative list-none m-0 p-0 [display:grid] grid-cols-[repeat(var(--n),minmax(0,1fr))] gap-7 max-tab-m:grid-cols-[minmax(0,1fr)] max-tab-m:gap-6.5">
            {x.items.map((f, i) => (
              // [align-content:start] keeps the titles on one line when one point's text is shorter (2026-12-08)
              <li
                key={i}
                className="[display:grid] justify-items-center [align-content:start] gap-4.5 text-center max-tab-m:grid-cols-[auto_minmax(0,1fr)] max-tab-m:justify-items-start max-tab-m:items-center max-tab-m:text-start"
              >
                <span
                  className="[display:grid] place-items-center size-19 rounded-[50%] bg-plum border border-[rgb(255_122_162/0.45)] text-acc shadow-[0_0_0_10px_var(--plum)] [&_.ico]:size-7.5 [&_.ico]:[stroke-width:1.6] reveal-pop"
                  style={css({ "--d": i })}
                >
                  {f.icon ? <Icon name={f.icon} /> : <Sparkle className="w-5.5" />}
                </span>
                <div className="reveal" style={css({ "--d": i })}>
                  <h3 className="text-[19px] font-semibold">{f.title}</h3>
                  {f.text && <p className="m-[8px_auto_0] max-w-[22em] text-[15px] leading-[1.75] text-mut max-tab-m:mx-0">{f.text}</p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Ready routines (shown only while at least one has priced products, like the homepage). */
async function Bundles({ id, x, catalog }: { id: string; x: Of<"bundles">; catalog: CatalogVM }) {
  const t = await getT();
  const by = new Map(catalog.products.map((p) => [p.slug, p]));
  const percent = catalog.settings.bundleCoupon?.percent ?? 0;
  const list = (x.bundles.length ? x.bundles.map((slug) => catalog.bundles.find((b) => b.slug === slug)).filter((b) => !!b) : catalog.bundles)
    .filter((b) => bundlePrice(b, by, percent).items.length > 0)
    .slice(0, x.limit);
  if (!list.length) return null;
  return (
    <section className="band" aria-labelledby={id}>
      <div className="wrap">
        <div className={`${HEAD} reveal`}>
          <div>
            <h2 id={id} className={HEAD_H2}>{x.title}</h2>
            {x.subtitle && <p className={HEAD_P}>{x.subtitle}</p>}
          </div>
          {x.link && <More href={x.link.href} label={x.link.label} />}
        </div>
        <div className="[display:grid] grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4.5">
          {list.map((b, i) => (
            <div key={b.slug} className="reveal" style={css({ "--d": i })}>
              <BundleCard bundle={b} catalog={catalog} label={t.bundle.add} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The homepage brand showcase (logo wall + category chips, same component), on a light rose panel instead of plum,
 *  since the "why us" band just above is already plum. */
function Brands({ x, catalog }: { x: Of<"brands">; catalog: CatalogVM }) {
  const { brands, tabs } = brandShowcase(catalog, x.brands);
  if (!brands.length) return null;
  return (
    <div className="reveal">
      <BrandShowcase title={x.title} subtitle={x.subtitle} link={x.link} brands={brands} tabs={x.showTabs ? tabs : []} total={catalog.brands.length} tone="rose" flushTop={false} />
    </div>
  );
}

/** One tint per topic (in the order the topics first appear), the same four tints as the /learn page. */
const TINTS = [
  "[--tint:light-dark(#f9e3de,#3a2029)] [--tintInk:light-dark(#8a1440,#ffb3cb)]",
  "[--tint:light-dark(#fbe8d2,#3a2a1a)] [--tintInk:light-dark(#7a4206,#f3c58a)]",
  "[--tint:light-dark(#ebe4f6,#2a2338)] [--tintInk:light-dark(#4f3a86,#c9b8f0)]",
  "[--tint:light-dark(#dff1e8,#1c2e26)] [--tintInk:light-dark(#17603f,#8fd9b6)]",
];
const TAG = "text-(--tintInk) font-bold";
const TIME = "inline-flex items-center gap-1.5 [&_.ico]:size-[15px]";
// the journal's 18px arrows, turned to point forward (on devices that hover they nudge forward on hover)
const ARROW_ICO = "[&_.ico]:size-4.5 [&_.ico]:[transform:rotate(var(--fwd))]";

/**
 * "تعلّم عن بشرتك" as a skin journal (redesign 2026-12-07, owner: "a professional, perfect and amazing section"; it
 * builds on the magazine idea the owner first picked for this section): the first article as a cover story in its
 * topic's tint (topic · reading time, a large title, three lines of excerpt, a "read" button, the article's icon as a
 * large line drawing, or its cover image); beside it the next articles as compact cards, then the section's link (the
 * ingredient dictionary) as a card with the dictionary's first 8 ingredients as element tiles (as on /learn; 4 on phones).
 * The articles are the ones picked in the section, in order (else all), up to limit.
 */
async function Stories({ id, x, catalog }: { id: string; x: Of<"articles">; catalog: CatalogVM }) {
  const t = await getT();
  const list = (x.articles.length ? x.articles.map((s) => catalog.articles.find((a) => a.slug === s)).filter((a) => !!a) : catalog.articles).slice(0, x.limit);
  if (!list.length) return null;
  const topics = [...new Set(list.map((a) => a.tag ?? ""))];
  const tint = (tag: string | null) => TINTS[topics.indexOf(tag ?? "") % TINTS.length];
  const [lead, ...rest] = list;
  const toDictionary = !!x.link && x.link.href.startsWith("/learn") && catalog.ingredients.length > 0;
  const samples = toDictionary ? catalog.ingredients.slice(0, 8) : [];
  return (
    <section className="band" aria-labelledby={id}>
      <div className="wrap">
        <div className={`${HEAD} reveal`}>
          <div>
            <h2 id={id} className={HEAD_H2}>{x.title}</h2>
            {x.subtitle && <p className={HEAD_P}>{x.subtitle}</p>}
          </div>
          <More href="/learn#articles" label={t.newHome.allArticles} />
        </div>
        {/* ≤ 900px: one column (cover story, cards, dictionary); on desktop both columns end together */}
        <div className={`[display:grid] ${rest.length || x.link ? "grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)]"} gap-4.5 items-stretch max-tab-l:grid-cols-[minmax(0,1fr)]`}>
          {/* the cover story */}
          <Link
            className={`group/lead relative isolate overflow-hidden flex flex-col gap-3 min-h-[460px] p-[clamp(24px,3vw,40px)] rounded-[30px] bg-(--tint) text-ink no-underline focus-visible:[outline:3px_solid_var(--acc)] focus-visible:[outline-offset:3px] max-tab-l:min-h-[400px] max-tab-xs:min-h-[360px] max-tab-xs:p-[22px] max-tab-xs:rounded-[24px] ${tint(lead.tag)} reveal`}
            href={`/learn/${lead.slug}`}
          >
            {/* topic · time at the start, the drawing in the far corner (in the flow, so a long title never runs under it) */}
            <span className="flex items-start justify-between gap-4">
              <span className="flex flex-wrap items-center gap-[4px_16px] text-[14px] text-[color-mix(in_srgb,var(--ink)_72%,var(--tint))]">
                {lead.tag && <span className={TAG}>{lead.tag}</span>}
                <span className={TIME}><Icon name="clock" />{t.article.minutes(lead.readMinutes)}</span>
              </span>
              {/* a fine line at any size: the stroke doesn't grow with the drawing */}
              {!lead.cover && (
                <SvgIcon
                  className="flex-none w-[clamp(100px,10vw,150px)] h-auto [aspect-ratio:1] [margin-block-end:12px] fill-none [stroke:var(--tintInk)] [stroke-width:1.8px] [stroke-linecap:round] [stroke-linejoin:round] [transition:transform_0.6s_cubic-bezier(0.2,0.8,0.2,1)] [&_*]:[vector-effect:non-scaling-stroke] can-hover:group-hover/lead:[transform:rotate(-6deg)_scale(1.04)] max-tab-xs:w-22 motion-reduce:transition-none"
                  markup={lead.iconSvg}
                />
              )}
            </span>
            {lead.cover && (
              <span className="block overflow-hidden [margin-block:6px_4px] rounded-[20px] [aspect-ratio:16/9] [&_img]:block [&_img]:w-full [&_img]:h-full [&_img]:object-cover">
                <Image src={lead.cover.url} alt="" width={lead.cover.width} height={lead.cover.height} sizes="(max-width: 900px) 100vw, 600px" />
              </span>
            )}
            <h3 className="m-[auto_0_0] max-w-[15em] text-[clamp(26px,2.7vw,38px)] font-semibold leading-[1.32] max-tab-xs:text-[24px]">{lead.title}</h3>
            {lead.excerpt && (
              <span className="max-w-[32em] text-[color-mix(in_srgb,var(--ink)_80%,var(--tint))] text-[16px] leading-[1.8] line-clamp-3 max-tab-xs:text-[15px]">{lead.excerpt}</span>
            )}
            <span
              className={`self-start inline-flex items-center gap-2.5 min-h-12 mt-2 ps-5.5 pe-4.5 rounded-[999px] bg-(--tintInk) text-(--tint) font-semibold ${ARROW_ICO} [&_.ico]:[transition:translate_0.2s] can-hover:group-hover/lead:[&_.ico]:[translate:calc(4px_*_var(--x-fwd))_0] motion-reduce:[&_.ico]:transition-none`}
            >
              {t.article.read}<Icon name="chev" />
            </span>
          </Link>

          {(rest.length > 0 || x.link) && (
            <div className="flex flex-col gap-3.5 min-w-0">
              {rest.length > 0 && (
                // the next articles
                <ul className="list-none m-0 p-0 [display:grid] gap-3.5">
                  {rest.map((a) => (
                    <li key={a.slug} className="reveal">
                      <Link
                        className={`group/row [display:grid] grid-cols-[76px_minmax(0,1fr)_42px] items-center gap-4 p-3.5 border border-line rounded-[24px] bg-card text-ink no-underline [transition:border-color_0.2s] focus-visible:[outline:3px_solid_var(--acc)] focus-visible:[outline-offset:2px] can-hover:hover:border-[color-mix(in_srgb,var(--acc)_35%,var(--line))] max-tab-xs:grid-cols-[60px_minmax(0,1fr)] max-tab-xs:gap-3.5 max-tab-xs:p-3 max-tab-xs:rounded-[20px] motion-reduce:transition-none ${tint(a.tag)}`}
                        href={`/learn/${a.slug}`}
                      >
                        <span className="[display:grid] place-items-center w-19 [aspect-ratio:1] overflow-hidden rounded-[18px] bg-(--tint) text-(--tintInk) [&_img]:w-full [&_img]:h-full [&_img]:object-cover max-tab-xs:w-15 max-tab-xs:rounded-[16px]">
                          {a.cover ? (
                            <Image src={a.cover.url} alt="" width={a.cover.width} height={a.cover.height} sizes="80px" />
                          ) : (
                            <SvgIcon className="size-8.5 fill-none stroke-current [stroke-width:1.5] [stroke-linecap:round] [stroke-linejoin:round] max-tab-xs:size-7" markup={a.iconSvg} />
                          )}
                        </span>
                        <span className="flex flex-col min-w-0">
                          <span className="flex flex-wrap items-center gap-[2px_12px] text-[13px] text-mut">
                            {a.tag && <span className={TAG}>{a.tag}</span>}
                            <span className={TIME}><Icon name="clock" />{t.article.minutes(a.readMinutes)}</span>
                          </span>
                          <h3 className="m-[4px_0_0] text-[17px] font-semibold leading-[1.5] [transition:color_0.2s] line-clamp-2 can-hover:group-hover/row:text-acc max-tab-xs:text-[16px] motion-reduce:transition-none">{a.title}</h3>
                        </span>
                        <span
                          className={`[display:grid] place-items-center size-10.5 rounded-[50%] border border-line text-acc [transition:background-color_0.2s,color_0.2s,border-color_0.2s] [&_.ico]:size-[17px] [&_.ico]:[transform:rotate(var(--fwd))] can-hover:group-hover/row:bg-acc can-hover:group-hover/row:border-acc can-hover:group-hover/row:text-acc-ink max-tab-xs:hidden motion-reduce:transition-none`}
                          aria-hidden="true"
                        >
                          <Icon name="chev" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {x.link && (
                // the dictionary preview (element tiles, as on /learn; 4 on phones)
                <Link
                  className="group/dict flex-1 flex flex-col gap-4.5 p-4.5 border border-line rounded-[24px] bg-card text-ink no-underline [transition:border-color_0.2s] focus-visible:[outline:3px_solid_var(--acc)] focus-visible:[outline-offset:2px] can-hover:hover:border-[color-mix(in_srgb,var(--acc)_35%,var(--line))] max-tab-xs:p-4 motion-reduce:transition-none reveal"
                  href={x.link.href}
                >
                  <span className="flex items-center gap-3.5">
                    <span className="flex-none [display:grid] place-items-center size-11.5 rounded-[14px] bg-blush text-acc [&_.ico]:size-5.5" aria-hidden="true">
                      <Icon name={toDictionary ? "flask" : "book"} />
                    </span>
                    <span className="flex flex-col flex-1 min-w-0">
                      <b className="text-[16.5px]">{x.link.label}</b>
                      {toDictionary && <small className="text-mut text-[13.5px]">{t.learn.ingredients(catalog.ingredients.length)}</small>}
                    </span>
                    <span
                      className={`inline-grid text-acc [transition:translate_0.2s] ${ARROW_ICO} can-hover:group-hover/dict:[translate:calc(4px_*_var(--x-fwd))_0] motion-reduce:transition-none`}
                      aria-hidden="true"
                    >
                      <Icon name="chev" />
                    </span>
                  </span>
                  {samples.length > 0 && (
                    <span className="[display:grid] grid-cols-[repeat(4,minmax(0,1fr))] gap-2.5 mt-auto max-tab-xs:gap-2" aria-hidden="true">
                      {samples.map((g, k) => (
                        <span
                          key={g.slug}
                          className={`flex flex-col items-start gap-2.5 min-w-0 p-[12px_12px_10px] border border-line rounded-[16px] bg-[linear-gradient(165deg,var(--blush2),var(--card)_80%)] [transition:translate_0.25s_cubic-bezier(0.2,0.8,0.2,1)_calc(var(--k,0)_*_40ms)] can-hover:group-hover/dict:[translate:0_-4px] max-tab-xs:gap-2 max-tab-xs:p-[10px_8px_8px] motion-reduce:transition-none ${k >= 4 ? "max-tab-xs:hidden" : ""}`}
                          style={css({ "--k": k })}
                        >
                          <b className="text-acc font-head font-bold text-[26px] leading-none [direction:ltr] max-tab-xs:text-[21px]">{symbolOf(g)}</b>
                          <span className="max-w-full overflow-hidden text-mut text-[12.5px] text-ellipsis whitespace-nowrap max-tab-xs:text-[12px]">{g.name}</span>
                        </span>
                      ))}
                    </span>
                  )}
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Newsletter({ x }: { x: Of<"newsletter"> }) {
  return (
    <section className="band">
      <div className={`wrap reveal`}>
        {/* newsletter: a plain card with a thin border (toned down 2026-12-07; it had a turning gradient border) */}
        <div className="border border-line rounded-[28px] overflow-hidden [&>div]:rounded-none [&_h2]:text-[clamp(24px,3vw,36px)]">
          <NewsletterForm copy={{ title: x.title, text: x.text, placeholder: x.placeholder, button: x.button, successTitle: x.successTitle, successText: x.successText }} />
        </div>
      </div>
    </section>
  );
}

/** The shared "see all" link: its arrow points forward and dips on hover. */
function More({ href, label }: { href: string; label: string }) {
  return (
    <Link
      className="inline-flex items-center gap-1.5 min-h-11 text-acc font-semibold no-underline whitespace-nowrap [&_.ico]:size-4.5 [&_.ico]:[transform:rotate(var(--fwd))] [&_.ico]:[transition:transform_0.25s] hover:[&_.ico]:[transform:rotate(var(--fwd))_translateY(3px)]"
      href={href}
    >
      {label}
      <span className="inline-grid" aria-hidden="true"><Icon name="chev" /></span>
    </Link>
  );
}
