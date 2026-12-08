import Image from "next/image";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { categoryBestSellers, facetCounts, hasPriceRange, narrows, PAGE_SIZE, presetPool, priceCeiling, runShop, sortProducts, type CategoryNavItem, type ShopPreset } from "@/lib/catalog";
import { loadCatalog } from "@/lib/data";
import { toBrandCard, toCard, toMetaCard, type CatalogVM, type ImageVM } from "@/lib/mappers";
import { FLAG_KEYS, hrefWith, parseFilters, type FlagKey, type ListKey, type SearchParamsRecord, type ShopFilters } from "@/lib/shop-params";
import { byName } from "@/lib/sort";
import { Breadcrumb } from "../Breadcrumb";
import { Icon } from "../Icon";
import { ProductCard } from "../ProductCard";
import { BrandCard } from "./BrandCard";
import { BRAND_RESULTS, BrandHead, type BrandHeadVM } from "./BrandHead";
import { CategoryCard } from "./CategoryCard";
import { CategoryNav } from "./CategoryNav";
import { DealCard } from "./DealCard";
import { FilterPanel, FilterToggle, SortSelect, type FilterGroup } from "./FilterPanel";
import { OffersHead } from "./OffersHead";
import { getLocale, getT } from "@/lib/locale-server";
import type { Messages } from "@/messages";

export interface ShopHeading {
  title: string;
  intro: string | null;
  crumbs: { label: string; href?: string }[];
  /** e.g. the brand logo on /brands/[slug] (decorative: the title says the name) */
  logo?: ImageVM | null;
  /** category pages: the sub-category pills (parent "all" + children / siblings) */
  nav?: { of: string; items: CategoryNavItem[] };
}

export interface ShopResolved {
  /** the route's own path, kept when filters change */
  path: string;
  preset: ShopPreset;
  heading: ShopHeading;
  /** filter groups / flags the route already fixes */
  hide?: ListKey[];
  hideFlags?: FlagKey[];
  /** category pages show "coming soon" when empty, the category band heading and their own product tiles */
  category?: boolean;
  /** /offers only: its own heading (no discount figures), offer cards, the "biggest discount" sort and its own empty state */
  offers?: boolean;
  /** /shop (and search): the category pages' product tiles and numbered ‹ › pages (brand / concern pages keep the shared
   *  card and the old prev / next buttons) */
  tiles?: boolean;
  /** with only a few results: best sellers from this (parent) category under them */
  more?: { slug: string; name: string };
  /** /brands/[slug] only (2026-12-08): the brand heading with its sections, the brand cards, filters counted over the
   *  brand's own products, numbered pages and its own empty state; every other listing is unchanged */
  brand?: BrandHeadVM;
}

export interface ShopViewProps {
  searchParams: Promise<SearchParamsRecord>;
  params?: Promise<{ slug: string }>;
  /** runs inside Suspense with the catalogue, the parsed filters and the route slug; null → 404 */
  resolve: (catalog: CatalogVM, filters: ShopFilters, slug: string | null) => ShopResolved | null;
}

/* the filters beside the results (stacked under 900px); the columns are set where it's used */
const SHOP = "[display:grid] gap-7 [align-items:start] pb-14 max-tab-l:grid-cols-[1fr]";
/* concern pages: the shared .grid with a narrower minimum, so 4 cards fit beside the filter panel on desktop */
const RESULTS =
  "grid-cols-[repeat(auto-fill,minmax(178px,1fr))] gap-3.5 max-tab-l:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] max-ph:grid-cols-[1fr_1fr] max-ph:gap-2.5";
/* category pages, /shop and search (CategoryCard tiles) */
const TILES_GRID =
  "[display:grid] grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[34px_20px] max-tab-xs:grid-cols-[repeat(2,minmax(0,1fr))] max-tab-xs:gap-[26px_12px]";
/* /offers: cards keep their size (a short list doesn't stretch them) */
const OFFERS_GRID =
  "[display:grid] grid-cols-[repeat(auto-fill,minmax(min(100%,236px),1fr))] gap-[18px] max-ph:grid-cols-[repeat(2,minmax(0,1fr))] max-ph:gap-2.5";
/* brand pages: 3 per row beside the filters on desktop, 4 without them, 2 on phones (wide cards: big photos, names on
   2 lines) */
const BRAND_GRID =
  "[display:grid] grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-[22px_16px] max-ph:grid-cols-[repeat(2,minmax(0,1fr))] max-ph:gap-[14px_10px]";

/** Shop layout (filters + results). URL-dependent, so it renders inside Suspense with a skeleton of the same shape. */
export function ShopView(props: ShopViewProps) {
  return (
    <div className="wrap">
      <Suspense fallback={<ShopSkeleton />}>
        <ShopResults {...props} />
      </Suspense>
    </div>
  );
}

async function ShopResults({ searchParams, params, resolve }: ShopViewProps) {
  const t = await getT();
  const locale = await getLocale();
  const [catalog, sp, pr] = await Promise.all([loadCatalog(locale), searchParams, params]);
  const filters = parseFilters(sp);
  const r = resolve(catalog, filters, pr?.slug ?? null);
  if (!r) notFound();
  const { path, preset, heading, hide = [], hideFlags = [], category, offers, tiles, more, brand } = r;
  const result = runShop(catalog, filters, preset);
  // category pages, /offers and brand pages count their filters over their own products (a baby category has no skin
  // filters, offers only filter offers, a brand only its own); the other listings (shop, concerns) keep counting over
  // the whole catalogue
  const scoped = !!(category || offers || brand);
  const emptyBrand = !!brand && brand.total === 0;
  const pool = scoped ? presetPool(catalog, preset) : catalog.products;
  const counts = facetCounts(catalog, pool);
  const offered = (count: number) => (scoped ? narrows(count, counts.total) : count > 0);

  const groups: FilterGroup[] = (
    [
      ["concern", t.shop.groups.concern, catalog.concerns],
      ["skin", t.shop.groups.skin, catalog.skinTypes],
      ["type", t.shop.groups.type, catalog.productTypes],
      ["ingredient", t.shop.groups.ingredient, catalog.ingredients],
      ["brand", t.shop.groups.brand, [...catalog.brands].sort(byName)],
    ] as const
  )
    .filter(([key]) => !hide.includes(key))
    // options no product has are left out (on a category page also those all its products have: they change
    // nothing), unless already ticked; a group with nothing left isn't shown
    .map(([key, title, list]) => ({
      key,
      title,
      options: list
        .map((x) => ({ value: x.slug, label: x.name, count: counts[key][x.slug] ?? 0 }))
        .filter((o) => offered(o.count) || filters[key].includes(o.value)),
    }))
    .filter((g) => g.options.length > 0);
  const flags = FLAG_KEYS.filter((k) => !hideFlags.includes(k) && (!scoped || narrows(counts.flags[k], counts.total) || filters[k])).map((key) => ({ key, label: t.shop.flags[key] }));
  // price slider: on a category page / offers only with two different known prices there; elsewhere once anything has a price
  const priceMax = scoped
    ? (hasPriceRange(pool) || filters.max !== null ? priceCeiling(pool) : null)
    : (catalog.products.some((p) => p.priced) || filters.max !== null ? priceCeiling(catalog.products) : null);
  // a category page / offers with nothing to filter drops the panel and uses the full width
  const canFilter = !scoped || groups.length > 0 || flags.length > 0 || priceMax !== null;

  // removable chips for the active URL filters (the route's own preset isn't removable)
  const names: Record<ListKey, Map<string, string>> = {
    concern: new Map(catalog.concerns.map((c) => [c.slug, c.name])),
    skin: new Map(catalog.skinTypes.map((x) => [x.slug, t.shop.skinChip(x.name)])),
    type: new Map(catalog.productTypes.map((t) => [t.slug, t.name])),
    ingredient: new Map(catalog.ingredients.map((i) => [i.slug, i.name])),
    brand: new Map(catalog.brands.map((b) => [b.slug, b.name])),
  };
  const base = { ...filters, page: 1 };
  const chips: { label: string; href: string }[] = [];
  for (const key of ["concern", "skin", "type", "ingredient", "brand"] as const) {
    if (hide.includes(key)) continue;
    for (const v of filters[key]) chips.push({ label: names[key].get(v) ?? v, href: hrefWith(path, { ...base, [key]: filters[key].filter((x) => x !== v) }) });
  }
  for (const key of FLAG_KEYS) if (filters[key] && !hideFlags.includes(key)) chips.push({ label: t.shop.flags[key], href: hrefWith(path, { ...base, [key]: false }) });
  if (filters.q) chips.push({ label: t.search.label(filters.q), href: hrefWith(path, { ...base, q: "" }) });
  if (filters.max !== null) chips.push({ label: t.shop.upTo(filters.max), href: hrefWith(path, { ...base, max: null }) });

  const alsoLike = more && result.total < FEW && chips.length === 0
    ? categoryBestSellers(catalog, more.slug, new Set(result.items.map((p) => p.slug)), 10)
    : [];
  // a category page / offers with a single product has nothing to sort
  const sortMenu = (!scoped || result.total > 1) && (
    <SortSelect
      path={path}
      filters={filters}
      sorts={offers ? ["popular", "discount", "price_asc", "price_desc"] : undefined}
      // /offers' default order is face care first (offersOrder), not "most popular"
      labels={offers ? { popular: t.shop.sortPicked } : undefined}
    />
  );

  return (
    <>
      <Breadcrumb items={[...heading.crumbs, { label: heading.title }]} />
      {brand ? (
        <BrandHead data={brand} authenticity={catalog.settings.authenticityTitle} delivery={catalog.settings.deliveryTime} t={t} />
      ) : category ? (
        <CategoryHead {...categoryHeadData(catalog, pool)} title={heading.title} nav={heading.nav} t={t.shop} />
      ) : offers ? (
        <OffersHead
          title={heading.title}
          intro={heading.intro}
          hasDeals={pool.length > 0}
          note={catalog.settings.couponExcludedMessage || null}
          delivery={catalog.settings.deliveryTime}
          t={t}
        />
      ) : (
        <div className="sh">
          <div>
            {heading.logo && <Image className="block max-h-14 w-auto h-auto object-contain mb-2" src={heading.logo.url} alt="" width={heading.logo.width} height={heading.logo.height} sizes="160px" priority />}
            <h1 className="page-title">{heading.title}</h1>
            {heading.intro && <p>{heading.intro}</p>}
          </div>
        </div>
      )}
      {/* nothing on the page to filter by (e.g. a category with one brand): no panel, results use the full width */}
      <div className={`${SHOP} ${canFilter ? "grid-cols-[260px_minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)]"}`}>
        {canFilter && <FilterPanel path={path} filters={filters} groups={groups} flags={flags} priceMax={priceMax} />}
        {/* a brand with no products yet: only its empty state, no "0 منتج" row above it; on brand pages a need in the
            heading scrolls here, clear of the sticky header */}
        <section id={brand ? BRAND_RESULTS : undefined} className={brand ? "scroll-mt-[150px]" : undefined} aria-labelledby={emptyBrand ? "brand-empty" : "results-count"}>
          {!emptyBrand && <div className="flex items-center gap-3 flex-wrap mb-3 max-tab-l:gap-y-2.5">
            <p id="results-count" className="my-0 ms-0 me-auto" aria-live="polite">
              <b>{result.total}</b> {result.total === 1 ? t.shop.countOne : t.shop.count}
            </p>
            {/* filter + sort as a matching pair (side by side, full width on tablets and phones; the sort box gets more room
                than the filter button, its labels are longer; alone, either takes the full row) */}
            {(canFilter || sortMenu) && (
              <div className="flex items-stretch gap-2.5 max-tab-l:flex-[1_0_100%]">
                {canFilter && <FilterToggle count={chips.length} />}
                {sortMenu && (
                  <div className="relative flex items-center max-tab-l:flex-[1_1_0] max-tab-l:min-w-0">
                    <Icon name="sort" className="absolute pointer-events-none start-4 size-[19px] text-acc max-ph:start-3.5" />
                    {sortMenu}
                    <Icon name="chev" className="absolute pointer-events-none end-[15px] size-4 text-mut max-ph:end-[13px]" />
                  </div>
                )}
              </div>
            )}
          </div>}
          {chips.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3.5">
              {chips.map((c, i) => (
                <Link
                  key={i}
                  className="inline-flex items-center gap-1.5 p-[6px_12px] rounded-[999px] bg-blush [border:0] text-[14px] min-h-9 no-underline transition-[background] duration-200 hover:bg-[color-mix(in_srgb,var(--acc)_14%,var(--blush))]"
                  href={c.href}
                  scroll={false}
                  aria-label={t.shop.remove(c.label)}
                >
                  {c.label}
                  <Icon name="x" className="size-[14px]" />
                </Link>
              ))}
            </div>
          )}
          <div className={brand ? BRAND_GRID : offers ? OFFERS_GRID : category || tiles ? TILES_GRID : `product-grid ${RESULTS}`}>
            {result.items.map((p, i) =>
              brand ? (
                <BrandCard key={p.slug} p={toBrandCard(p, catalog)} priority={i < 4} />
              ) : offers ? (
                <DealCard key={p.slug} p={toMetaCard(p, catalog)} priority={i < 4} />
              ) : category || tiles ? (
                <CategoryCard key={p.slug} p={toMetaCard(p, catalog)} deliveryTime={catalog.settings.deliveryTime} priority={i < 4} />
              ) : (
                <ProductCard key={p.slug} p={toCard(p)} deliveryTime={catalog.settings.deliveryTime} priority={i < 4} />
              ),
            )}
            {result.total === 0 &&
              (offers && chips.length === 0 ? (
                <div className="empty col-span-full">
                  <h2>{t.offers.emptyTitle}</h2>
                  <p className="note">{t.offers.emptyText}</p>
                  <Link className="btn sm" href="/shop">{t.offers.emptyShop}</Link>
                </div>
              ) : brand && emptyBrand ? (
                <div className="empty col-span-full">
                  <h2 id="brand-empty">{t.brandPage.emptyTitle(brand.name)}</h2>
                  <p className="note">{t.brandPage.emptyText}</p>
                  <Link className="btn sm" href="/brands">{t.brands.allBrands}</Link>
                </div>
              ) : category && chips.length === 0 ? (
                <div className="empty col-span-full">
                  <h2>{t.shop.categoryEmptyTitle}</h2>
                  <p className="note">{t.shop.categoryEmptyText}</p>
                  <Link className="btn sm" href="/shop">{t.shop.shopAll}</Link>
                </div>
              ) : (
                <div className="empty col-span-full">
                  <h2>{t.shop.emptyTitle}</h2>
                  <p className="note">{t.shop.emptyText}</p>
                  <div className="cta justify-center">
                    <Link className="btn sm" href={path} scroll={false}>{t.shop.emptyClear}</Link>
                    <Link className="btn ghost sm" href="/consultation">{t.shop.emptyConsult}</Link>
                  </div>
                </div>
              ))}
          </div>
          {/* numbered ‹ › pages: category, shop / search, brand pages and /offers (owner 2026-12-08: "in offers page add
              pagination arrows at the bottom"); concern pages keep the old previous / next buttons */}
          {result.pages > 1 && (category || tiles || brand || offers) ? (
            <NumberedPager path={path} filters={filters} page={result.page} pages={result.pages} total={result.total} t={t} />
          ) : result.pages > 1 && (
            <nav className="flex justify-center items-center gap-3 mt-6 flex-wrap" aria-label={t.a11y.pagination}>
              {result.page > 1 && <Link className="btn ghost sm" href={hrefWith(path, { ...filters, page: result.page - 1 })}>{t.shop.prev}</Link>}
              <span className="note">{t.shop.pageOf(result.page, result.pages)}</span>
              {result.page < result.pages && <Link className="btn ghost sm" href={hrefWith(path, { ...filters, page: result.page + 1 })}>{t.shop.next}</Link>}
            </nav>
          )}
        </section>
      </div>
      {alsoLike.length > 0 && more && (
        // "more from <parent>" under a short list
        <section className="[border-top:1px_solid_var(--line)] p-[32px_0_56px] max-tab:pt-6" aria-labelledby="more-from">
          <div className="sh">
            <div>
              <h2 id="more-from" className="m-0">{t.shop.moreFrom(more.name)}</h2>
              <p>{t.shop.moreFromNote}</p>
            </div>
            <Link className="more" href={`/categories/${more.slug}`}>{t.shop.moreFromAll(more.name)}</Link>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4 max-ph:grid-cols-[1fr_1fr] max-ph:gap-2.5">
            {alsoLike.map((p) => (
              <ProductCard key={p.slug} p={toCard(p)} deliveryTime={catalog.settings.deliveryTime} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

/** 1 … 4 5 6 … 10: the first, the last, the current page and its neighbours (all of them up to 7 pages). */
function pageList(page: number, pages: number): (number | "gap")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const keep = new Set([1, pages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((n) => keep.add(n));
  if (page >= pages - 2) [pages - 1, pages - 2, pages - 3].forEach((n) => keep.add(n));
  const list = [...keep].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return list.flatMap((n, i) => (i > 0 && n - list[i - 1] > 1 ? ["gap" as const, n] : [n]));
}

/**
 * Category pages: "عرض 25–48 من 218 منتج", then ‹ 1 … 4 5 6 … 10 › (round arrows; the current page filled). On phones
 * the numbers give way to "صفحة 5 من 10" between the arrows. At the first / last page its arrow is shown faded.
 */
function NumberedPager({ path, filters, page, pages, total, t }: { path: string; filters: ShopFilters; page: number; pages: number; total: number; t: Messages }) {
  const href = (n: number) => hrefWith(path, { ...filters, page: n });
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);
  return (
    <nav className="flex flex-col items-center gap-3 mt-10" aria-label={t.a11y.pagination}>
      <p className="m-0 text-mut text-[14px]">{t.shop.showing(from, to, total)}</p>
      {/* phones: the numbers and gaps give way to the "page 3 of 10" item; the arrows stay */}
      <ul className="flex items-center gap-1.5 m-0 p-0 list-none">
        <li>
          {page > 1 ? (
            <Link className={`${PAGE_ARROW} ${PAGE_ARROW_LINK}`} href={href(page - 1)} rel="prev" aria-label={t.shop.prev}><Icon name="chev" className={ARROW_BACK} /></Link>
          ) : (
            <span className={`${PAGE_ARROW} opacity-[0.38]`} aria-hidden="true"><Icon name="chev" className={ARROW_BACK} /></span>
          )}
        </li>
        {pageList(page, pages).map((n, i) =>
          n === "gap" ? (
            <li key={`gap${i}`} className="min-w-6 text-mut text-center max-tab-xs:hidden" aria-hidden="true">…</li>
          ) : (
            <li key={n} className="max-tab-xs:hidden">
              <Link
                className={`${PAGE} min-w-11 h-11 ${n === page ? "bg-acc text-acc-ink" : "text-ink hover:bg-blush2 hover:text-acc"}`}
                href={href(n)}
                aria-label={t.shop.pageN(n)}
                aria-current={n === page ? "page" : undefined}
              >
                {n}
              </Link>
            </li>
          ),
        )}
        <li className="hidden p-[0_10px] text-[15px] font-semibold whitespace-nowrap max-tab-xs:block" aria-hidden="true">{t.shop.pageOf(page, pages)}</li>
        <li>
          {page < pages ? (
            <Link className={`${PAGE_ARROW} ${PAGE_ARROW_LINK}`} href={href(page + 1)} rel="next" aria-label={t.shop.next}><Icon name="chev" className={ARROW_FWD} /></Link>
          ) : (
            <span className={`${PAGE_ARROW} opacity-[0.38]`} aria-hidden="true"><Icon name="chev" className={ARROW_FWD} /></span>
          )}
        </li>
      </ul>
    </nav>
  );
}

/* numbered pages: round page numbers (the current one filled) between round ‹ › arrows (faded at either end) */
const PAGE =
  "[display:grid] place-items-center p-[0_6px] rounded-[999px] text-[15px] font-semibold no-underline [font-variant-numeric:tabular-nums] [transition:background_0.2s,border-color_0.2s,color_0.2s] motion-reduce:transition-none";
const PAGE_ARROW = `${PAGE} min-w-11 w-12 h-12 border border-line bg-card text-ink`;
const PAGE_ARROW_LINK = "can-hover:hover:bg-acc can-hover:hover:border-acc can-hover:hover:text-acc-ink";
/* the chevron pointing back / forward in the reading direction */
const ARROW_BACK = "size-5 [transform:rotate(calc(var(--fwd)_*_-1))]";
const ARROW_FWD = "size-5 [transform:rotate(var(--fwd))]";

/** Few results and no filters of the customer's own: best sellers from the parent category fill the page. */
const FEW = 8;

/**
 * Category heading band: the title, a one-line summary (products · brands), three best-selling product photos as a
 * small decorative cluster (wide screens), and the sub-category pills.
 */
/** The category band's numbers and photos, worked out here so the band gets only these (not the whole catalogue: in
 *  development React keeps every server component's props for its debug tools, and a 4,000-product catalogue as a
 *  prop made each category page hold on to ~10 MB, slowing the dev server down over time). */
function categoryHeadData(catalog: CatalogVM, pool: CatalogVM["products"]) {
  const brandNames = new Map(catalog.brands.map((b) => [b.slug, b.name]));
  const brands = [...new Set(pool.map((p) => p.brandSlug).filter((b): b is string => !!b))].map((b) => brandNames.get(b) ?? b);
  const pics = sortProducts(pool.filter((p) => p.image && p.stock !== "out"), "popular")
    .slice(0, 3)
    .map((p) => ({ slug: p.slug, image: p.image! }));
  return { count: pool.length, brands, pics };
}

function CategoryHead({ count, brands, pics, title, nav, t }: {
  count: number;
  brands: string[];
  pics: { slug: string; image: ImageVM }[];
  title: string;
  nav?: ShopHeading["nav"];
  t: Messages["shop"];
}) {
  return (
    <header
      className={`relative isolate overflow-hidden [display:grid] items-center gap-[20px_32px] m-[4px_0_28px] p-[30px_34px_26px] rounded-[28px] bg-blush2 border border-line before:content-[''] before:absolute before:-z-1 before:[inset-block:-45%] before:end-[-8%] before:w-[52%] before:bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--acc)_13%,transparent),transparent)] max-tab:gap-3.5 max-tab:p-[20px_18px_16px] max-tab:rounded-[22px] max-tab:mb-5 max-tab:before:w-[90%] max-tab:before:[inset-block:-60%_40%] ${
        pics.length ? "grid-cols-[minmax(0,1fr)_auto] max-tab:grid-cols-[minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)]"
      }`}
    >
      <div>
        <h1 className="page-title m-0">{title}</h1>
        {count > 0 && <p className="m-[6px_0_0] text-mut text-[15.5px]">{t.catSummary(count, brands)}</p>}
      </div>
      {pics.length > 0 && (
        <div className="flex items-center pe-1 max-tab:hidden" aria-hidden="true">
          {pics.map((p, i) => (
            <span
              key={p.slug}
              className="[--s:calc(124px_-_var(--i)_*_18px)] relative z-[calc(3_-_var(--i))] flex-none [display:grid] place-items-center size-(--s) rounded-[50%] overflow-hidden bg-white border-4 border-blush2 shadow-[0_12px_26px_-16px_rgba(43,20,38,0.5)] not-first:-ms-6"
              style={{ "--i": i } as React.CSSProperties}
            >
              <Image className="w-[76%] h-[76%] object-contain mix-blend-multiply" src={p.image.url} alt="" width={p.image.width} height={p.image.height} sizes="120px" priority={i === 0} />
            </span>
          ))}
        </div>
      )}
      {nav && nav.items.length > 1 && <CategoryNav label={t.subNav(nav.of)} items={nav.items} allLabel={t.allPill} />}
    </header>
  );
}

function ShopSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="bg-tile rounded-[18px] h-5 w-40 m-[18px_0_12px]" />
      <div className={SK_TITLE} />
      <div className={`${SHOP} grid-cols-[260px_minmax(0,1fr)]`}>
        <div />
        <div className={`product-grid ${RESULTS}`}>
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="bg-tile rounded-[18px] aspect-[3/4.4]" />)}
        </div>
      </div>
    </div>
  );
}

/* loading skeleton */
const SK_TITLE = "bg-tile rounded-[18px] h-11 w-[min(360px,70%)] m-[18px_0_12px]";
