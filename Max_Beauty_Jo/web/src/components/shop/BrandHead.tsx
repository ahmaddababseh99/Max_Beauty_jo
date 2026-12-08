import Image from "next/image";
import Link from "@/components/Link";
import { sortProducts } from "@/lib/catalog";
import type { BrandVM, CatalogVM, ImageVM } from "@/lib/mappers";
import { emptyFilters, hrefWith, type ShopFilters } from "@/lib/shop-params";
import type { Messages } from "@/messages";
import { Icon } from "../Icon";
import { SvgIcon } from "../SvgIcon";
import { ChipFold } from "./ChipFold";

/** The id of the brand page's results, where a need in the heading takes the customer (ShopView sets it). */
export const BRAND_RESULTS = "brand-results";

/** What the brand heading shows, worked out once on the server (the component never gets the whole catalogue). */
export interface BrandHeadVM {
  name: string;
  logo: ImageVM | null;
  origin: string | null;
  description: string | null;
  /** all the brand's products (not narrowed by the section or the filters) */
  total: number;
  /** what the brand's products treat (skin concerns), or else what they are (product types); null with fewer than 2 */
  needs: {
    kind: "concern" | "type";
    items: { slug: string; name: string; icon: string | null; count: number; share: number; href: string; current: boolean }[];
  } | null;
  /** the brand's sections (its products' categories), most products first; shown with 2 or more */
  sections: { slug: string; name: string; count: number; image: ImageVM | null; href: string; current: boolean }[];
  allHref: string;
  /** the section in the URL when the brand has products in it, else null (= all) */
  current: string | null;
}

const MAX_NEEDS = 6;

/** Counts slugs over products, keeps those in `known` (in its order on a tie), most first. */
function ranked(lists: string[][], known: { slug: string }[]) {
  const count = new Map<string, number>();
  for (const list of lists) for (const slug of new Set(list)) count.set(slug, (count.get(slug) ?? 0) + 1);
  return known
    .map((k, i) => ({ k, i, n: count.get(k.slug) ?? 0 }))
    .filter((x) => x.n > 0)
    .sort((x, y) => y.n - x.n || x.i - y.i);
}

/**
 * The brand's sections, needs and counts. A section is one of the categories its products are filed under (as stored,
 * so mostly sub-categories), named from the category tree (a slug outside the tree, like the internal "outside the
 * menu" category, is never shown), counted over the brand's products, most products first (Strapi order on a tie).
 * Needs: the skin concerns the brand's products are tagged with (2 or more), else their product types (2 or more),
 * most products first, up to 6; each narrows the page to it (only the sort is kept), and the one in the URL leads back
 * to all. Picking a section keeps only the sort.
 */
export function brandHeadData(catalog: CatalogVM, brand: BrandVM, filters: ShopFilters, path: string): BrandHeadVM {
  const mine = sortProducts(catalog.products.filter((p) => p.brandSlug === brand.slug), "popular");
  const tree = catalog.categories.flatMap((c) => [{ slug: c.slug, name: c.name }, ...c.children.map((k) => ({ slug: k.slug, name: k.name }))]);
  const name = new Map(tree.map((c) => [c.slug, c.name]));
  const secs = ranked(mine.map((p) => p.categories), tree);
  const current = filters.cat && secs.some((x) => x.k.slug === filters.cat) ? filters.cat : null;
  const keep = { ...emptyFilters(), sort: filters.sort };
  const allHref = hrefWith(path, keep);

  const concerns = ranked(mine.map((p) => p.concerns), catalog.concerns);
  const types = ranked(mine.map((p) => (p.type ? [p.type] : [])), catalog.productTypes);
  // shown only when it speaks for the brand: 2 or more rows covering at least a quarter of its products (49 products
  // with 4 typed would otherwise read as "a cleanser and a serum")
  const covers = (rows: typeof concerns, of: (p: (typeof mine)[number]) => string[]) => {
    const slugs = new Set(rows.map((x) => x.k.slug));
    return rows.length >= 2 && mine.filter((p) => of(p).some((x) => slugs.has(x))).length * 4 >= mine.length;
  };
  const kind: "concern" | "type" | null = covers(concerns, (p) => p.concerns)
    ? "concern"
    : covers(types, (p) => (p.type ? [p.type] : []))
      ? "type"
      : null;
  const picked = kind === "concern" ? concerns : types;
  const top = picked[0]?.n ?? 1;
  const needs = kind
    ? {
        kind,
        items: picked.slice(0, MAX_NEEDS).map(({ k, n }) => {
          const on = filters[kind].length === 1 && filters[kind][0] === k.slug && !filters.cat;
          return {
            slug: k.slug,
            name: catalog[kind === "concern" ? "concerns" : "productTypes"].find((x) => x.slug === k.slug)!.name,
            icon: kind === "concern" ? catalog.concerns.find((x) => x.slug === k.slug)!.iconSvg || null : null,
            count: n,
            share: Math.round((n / top) * 100),
            href: `${on ? allHref : hrefWith(path, { ...keep, [kind]: [k.slug] })}#${BRAND_RESULTS}`,
            current: on,
          };
        }),
      }
    : null;

  return {
    name: brand.name,
    logo: brand.logo,
    origin: brand.origin,
    description: brand.description,
    total: mine.length,
    needs,
    sections: secs.map(({ k, n }) => ({
      slug: k.slug,
      name: name.get(k.slug)!,
      count: n,
      image: mine.find((p) => p.image && p.categories.includes(k.slug))?.image ?? null,
      href: hrefWith(path, { ...keep, cat: k.slug }),
      current: k.slug === current,
    })),
    allHref,
    current,
  };
}

/**
 * /brands/[slug] heading (redesign 2026-12-08, owner: "a perfect layout and design for the brand page"). A white card:
 * on one side the brand's logo on a plaque as the page title (its name as the image's text; the name in large type
 * when there is no logo), "ماركة من <origin>", the brand's description (or a line about it) and the facts once (product
 * count, authenticity from Store settings, delivery time, cash on delivery). On the other (owner 2026-12-08: replace the
 * best sellers with "a perfect and amazing idea"): "شو بتعالج <brand>؟", the skin concerns the brand treats, each with
 * a slim bar as long as its share of the products (the most-treated full) and the count, each narrowing the page to it,
 * then a line to the skin quiz; for a brand without concerns, its product types. Without either, the text takes the
 * whole card. Under it, the brand's sections as chips with a small product photo and their count ("الكل" first).
 */
export function BrandHead({ data, authenticity, delivery, t }: {
  data: BrandHeadVM;
  authenticity: string | null;
  delivery: string;
  t: Messages;
}) {
  const { name, logo, origin, description, total, needs, sections } = data;
  return (
    <>
      <header
        className={`[display:grid] gap-7 items-stretch m-[6px_0_22px] p-6 rounded-[30px] bg-card border border-line max-tab-l:gap-5 max-ph-l:p-4 max-ph-l:rounded-[24px] max-ph-l:gap-4 ${
          needs ? "grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] max-tab-l:grid-cols-[minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)]"
        }`}
      >
        <div className="flex flex-col justify-center gap-3.5 min-w-0 p-[6px_6px_6px_0] max-ph-l:gap-3 max-ph-l:p-0">
          <p className="flex items-center gap-2 m-0 text-acc text-[14px] font-semibold">
            <Icon name={origin ? "globe" : "shield"} className="size-[17px] flex-none" />
            {origin ? t.brandPage.from(origin) : t.brandPage.authentic}
          </p>
          <h1 className="m-0 leading-[1]">
            {logo ? (
              // logos are drawn for a white ground: the plaque stays white in dark mode too
              <span className="inline-flex items-center justify-center min-w-[220px] max-w-full min-h-[104px] p-[18px_30px] rounded-[22px] bg-white border border-line shadow-[0_16px_32px_-26px_rgba(40,10,25,0.5)] max-ph-l:min-w-0 max-ph-l:min-h-[84px] max-ph-l:p-[14px_22px] max-ph-l:rounded-[18px]">
                <Image
                  className="block w-auto h-auto max-w-[min(260px,100%)] max-h-[68px] object-contain max-ph-l:max-w-[min(220px,100%)] max-ph-l:max-h-[54px]"
                  src={logo.url} alt={name} width={logo.width} height={logo.height} sizes="280px" priority
                />
              </span>
            ) : (
              <span className="block text-[clamp(30px,4vw,46px)] font-bold text-ink leading-[1.25] [overflow-wrap:anywhere]"><bdi>{name}</bdi></span>
            )}
          </h1>
          <p className="m-0 max-w-[54ch] text-mut text-[15.5px] leading-[1.8] max-ph-l:text-[14.5px] max-ph-l:leading-[1.75]">{description ?? t.brandPage.intro(name)}</p>
          <ul
            className="list-none flex flex-wrap gap-[10px_22px] m-[2px_0_0] p-[14px_0_0] [border-top:1px_solid_var(--line)] text-ink text-[14px] font-semibold max-ph-l:gap-[8px_16px] max-ph-l:text-[13.5px]"
            aria-label={t.brandPage.facts}
          >
            {total > 0 && <li className={FACT}><Icon name="bag" className={FACT_ICO} />{t.brandPage.products(total)}</li>}
            {authenticity && <li className={FACT}><Icon name="shield" className={FACT_ICO} />{authenticity}</li>}
            <li className={FACT}><Icon name="truck" className={FACT_ICO} />{t.card.delivery(delivery)}</li>
            <li className={FACT}><Icon name="check" className={FACT_ICO} />{t.product.payOnDelivery}</li>
          </ul>
        </div>
        {needs && (
          // "what the brand treats": the concerns as tiles, each with a slim bar as long as its share of the products
          // (--share, the most-treated full) and the count
          <section className="flex flex-col min-w-0 p-5 rounded-[24px] bg-blush2 max-ph-l:p-4 max-ph-l:rounded-[20px]" aria-labelledby="brand-needs">
            <h2 id="brand-needs" className="m-0 text-[19px] leading-[1.4] max-ph-l:text-[17.5px]">
              {needs.kind === "concern" ? t.brandPage.needsTitle(name) : t.brandPage.typesTitle(name)}
            </h2>
            <p className="m-[2px_0_14px] text-mut text-[13.5px] leading-[1.6]">{needs.kind === "concern" ? t.brandPage.needsHint : t.brandPage.typesHint}</p>
            <ul className="list-none [display:grid] grid-cols-[repeat(2,minmax(0,1fr))] gap-2 m-0 p-0 max-ph-l:gap-1.5">
              {needs.items.map((x) => (
                <li key={x.slug}>
                  <Link
                    className={`group/need flex items-center gap-[11px] h-full min-h-[62px] py-[9px] ps-[9px] pe-[13px] rounded-[16px] border bg-card text-ink no-underline [transition:border-color_0.2s,box-shadow_0.2s] hover:shadow-[0_10px_22px_-16px_rgba(40,10,25,0.45)] focus-visible:outline-offset-2 max-ph-l:gap-2 max-ph-l:min-h-[58px] max-ph-l:ps-[7px] max-ph-l:pe-2.5 motion-reduce:transition-none ${
                      x.current ? "border-acc" : "border-line hover:border-[color-mix(in_srgb,var(--acc)_45%,transparent)]"
                    }`}
                    href={x.href}
                    aria-current={x.current ? "true" : undefined}
                    style={{ "--share": `${x.share}%` } as React.CSSProperties}
                  >
                    <span
                      className={`flex-none [display:grid] place-items-center size-[38px] rounded-[12px] border shadow-[0_4px_10px_-6px_rgba(40,10,25,0.35)] [transition:background_0.2s,color_0.2s,border-color_0.2s] max-ph-l:size-[34px] max-ph-l:rounded-[11px] motion-reduce:transition-none ${
                        x.current ? "border-acc bg-acc text-acc-ink" : "border-line bg-card text-acc group-hover/need:border-acc group-hover/need:bg-acc group-hover/need:text-acc-ink"
                      }`}
                      aria-hidden="true"
                    >
                      {x.icon ? <SvgIcon markup={x.icon} className={NEED_SVG} /> : <Icon name="drop" className={NEED_SVG} />}
                    </span>
                    <span className="flex-1 min-w-0 flex flex-col gap-1.5">
                      <span className="text-[14px] font-semibold leading-[1.35] max-ph-l:text-[13px]">{x.name}</span>
                      <span className="flex items-center gap-2 max-ph-l:gap-1.5">
                        <span
                          className="relative flex-1 h-[5px] overflow-hidden rounded-[999px] bg-[color-mix(in_srgb,var(--acc)_12%,var(--line))] after:content-[''] after:absolute after:[inset-block:0] after:start-0 after:w-[var(--share,0%)] after:rounded-[inherit] after:bg-acc"
                          aria-hidden="true"
                        />
                        <span className="flex-none text-mut text-[12px] font-semibold [font-variant-numeric:tabular-nums] whitespace-nowrap max-ph-l:text-[11px]">{t.brandPage.products(x.count)}</span>
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="m-[auto_0_0] pt-3.5 text-mut text-[13.5px] leading-[1.6]">
              {t.brandPage.quizAsk}{" "}
              <Link
                className="inline-flex items-center gap-1 min-h-8 text-acc font-bold no-underline hover:underline hover:underline-offset-[3px] focus-visible:outline-offset-2 focus-visible:rounded-[6px]"
                href="/skin-quiz"
              >
                {t.brandPage.quizGo}<Icon name="chev" className="size-[15px] [transform:rotate(var(--fwd))]" />
              </Link>
            </p>
          </section>
        )}
      </header>

      {sections.length > 1 && (
        <nav className="m-[0_0_24px]" aria-labelledby="brand-sections">
          <h2 id="brand-sections" className="m-[0_0_12px] text-[18px] max-ph-l:text-[17px]">{t.brandPage.sections(name)}</h2>
          {/* phones (≤ 700px, owner 2026-12-08): two rows of compact chips (no photo, name and number) and a "+N أقسام"
              chip that opens the rest (ChipFold); the sideways row hid most sections */}
          <ChipFold id="brand-section-list" current={data.current ? sections.findIndex((x) => x.current) + 1 : 0} className="list-none flex flex-wrap gap-2.5 m-0 p-0 max-tab:gap-2">
            <li className={SEC_LI}>
              <Link className={`${SEC} ${data.current ? SEC_OFF : SEC_ON}`} href={data.allHref} scroll={false} aria-current={data.current ? undefined : "page"}>
                <span className={`${SEC_PIC} bg-acc text-acc-ink`} aria-hidden="true"><Icon name="spark" className="size-5" /></span>
                <span className={SEC_TEXT}><b className={`${SEC_NAME} ${data.current ? "" : "text-acc"}`}>{t.brandPage.all}</b><small className={SEC_COUNT}>{t.brandPage.products(total)}</small><span className={SEC_NUM} aria-hidden="true">{total}</span></span>
              </Link>
            </li>
            {sections.map((x) => (
              <li key={x.slug} className={SEC_LI}>
                <Link className={`${SEC} ${x.current ? SEC_ON : SEC_OFF}`} href={x.href} scroll={false} aria-current={x.current ? "page" : undefined}>
                  <span className={`${SEC_PIC} bg-[radial-gradient(circle_at_50%_42%,#fff_0%,#fcf1f3_60%,#f1dfe5_100%)] text-[#a8174a]`} aria-hidden="true">
                    {x.image ? (
                      <Image className="w-full h-full object-contain p-[5px] mix-blend-multiply" src={x.image.url} alt="" width={x.image.width} height={x.image.height} sizes="48px" />
                    ) : (
                      <Icon name="spark" className="size-5" />
                    )}
                  </span>
                  <span className={SEC_TEXT}><b className={`${SEC_NAME} ${x.current ? "text-acc" : ""}`}>{x.name}</b><small className={SEC_COUNT}>{t.brandPage.products(x.count)}</small><span className={SEC_NUM} aria-hidden="true">{x.count}</span></span>
                </Link>
              </li>
            ))}
          </ChipFold>
        </nav>
      )}
    </>
  );
}

const FACT = "inline-flex items-center gap-[7px]";
const FACT_ICO = "size-[17px] flex-none text-acc";
const NEED_SVG = "size-5 fill-none stroke-current stroke-[1.6] [stroke-linecap:round] [stroke-linejoin:round]";

/* the brand's sections as chips: photo, name and count; the one in the address outlined. Phones: compact, without the
   photo, the name and the number on one line (the full "16 منتج" stays for screen readers) */
const SEC_LI = "max-tab:flex-none";
const SEC =
  "flex items-center gap-2.5 min-h-14 py-[5px] ps-[5px] pe-[18px] rounded-[999px] border text-ink no-underline [transition:border-color_0.2s,background_0.2s] focus-visible:outline-offset-2 motion-reduce:transition-none max-tab:min-h-11 max-tab:py-0 max-tab:ps-3.5 max-tab:pe-3.5";
const SEC_OFF = "border-line bg-card hover:border-[color-mix(in_srgb,var(--acc)_45%,var(--line))]";
const SEC_ON = "border-acc bg-blush2 shadow-[inset_0_0_0_1px_var(--acc)]";
const SEC_PIC = "flex-none [display:grid] place-items-center size-11 overflow-hidden isolate rounded-[50%] max-tab:hidden";
const SEC_TEXT = "flex flex-col gap-px leading-[1.3] whitespace-nowrap max-tab:flex-row max-tab:items-baseline max-tab:gap-1.5";
const SEC_NAME = "text-[14px] font-semibold max-tab:text-[13.5px]";
const SEC_COUNT = "text-mut text-[12px] max-tab:sr-only";
const SEC_NUM = "hidden max-tab:inline text-mut text-[12.5px] font-medium [font-variant-numeric:tabular-nums]";
