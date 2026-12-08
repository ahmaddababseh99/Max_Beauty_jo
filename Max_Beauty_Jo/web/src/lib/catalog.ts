import { round2 } from "./format";
import type { BundleVM, CatalogVM, ProductVM } from "./mappers";
import type { RawHomeSection } from "./strapi-types";
import { emptyFilters, type ShopFilters } from "./shop-params";
import { matchesQuery } from "./text";

// Pure catalogue logic: filtering, sorting, facets, rails, bundle prices. No I/O, fully unit-tested.

export const PAGE_SIZE = 24;

/** A preset that a route applies on top of the URL filters (category page, brand page…). */
export interface ShopPreset {
  category?: string;
  brand?: string;
  concern?: string;
  offers?: boolean;
}

/** A category includes its own products and its children's (CLAUDE.md §8). */
export function categorySlugs(catalog: CatalogVM, slug: string): Set<string> {
  const top = catalog.categories.find((c) => c.slug === slug);
  return new Set([slug, ...(top?.children.map((c) => c.slug) ?? [])]);
}

export function matches(p: ProductVM, f: ShopFilters, catSet: Set<string> | null): boolean {
  if (f.q && !matchesQuery(p.search, f.q)) return false;
  if (f.concern.length && !f.concern.some((c) => p.concerns.includes(c))) return false;
  if (f.skin.length && !(p.allSkin || f.skin.some((s) => p.skinTypes.includes(s)))) return false;
  if (f.type.length && !(p.type && f.type.includes(p.type))) return false;
  if (f.ingredient.length && !f.ingredient.some((i) => p.ingredients.includes(i))) return false;
  if (f.brand.length && !(p.brandSlug && f.brand.includes(p.brandSlug))) return false;
  if (catSet && !p.categories.some((c) => catSet.has(c))) return false;
  if (f.max !== null && (!p.priced || p.finalPrice > f.max)) return false;
  if (f.fragrance_free && !p.fragranceFree) return false;
  if (f.men && !p.forMen) return false;
  if (f.offers && !(p.discountPercent > 0)) return false;
  return true;
}

/** Applies the preset (it always wins over the URL for its own dimension). */
export function withPreset(f: ShopFilters, preset: ShopPreset): ShopFilters {
  return {
    ...f,
    brand: preset.brand ? [preset.brand] : f.brand,
    concern: preset.concern ? [preset.concern] : f.concern,
    offers: preset.offers ? true : f.offers,
  };
}

// most sold first; on equal sales, products with a photo before drawn bottles, then the admin's order
const bySales = (a: ProductVM, b: ProductVM) => b.salesCount - a.salesCount || Number(!!b.image) - Number(!!a.image) || a.order - b.order;

export function sortProducts(list: ProductVM[], sort: ShopFilters["sort"]): ProductVM[] {
  const out = [...list];
  // products without a price go last when sorting by price
  const unpriced = (a: ProductVM, b: ProductVM) => Number(a.priced === false) - Number(b.priced === false);
  if (sort === "price_asc") out.sort((a, b) => unpriced(a, b) || a.finalPrice - b.finalPrice || bySales(a, b));
  else if (sort === "price_desc") out.sort((a, b) => unpriced(a, b) || b.finalPrice - a.finalPrice || bySales(a, b));
  // biggest discount first, then the biggest saving in money
  else if (sort === "discount") out.sort((a, b) => b.discountPercent - a.discountPercent || (b.price - b.finalPrice) - (a.price - a.finalPrice) || bySales(a, b));
  else out.sort(bySales);
  return out;
}

// /offers' default order (owner 2026-12-08: "skin care products on the first page, the main products"): face care leads
const OFFERS_LEAD = new Set(["face-serums", "face-creams", "face-cleansers", "sunscreens", "toners", "eye-care"]);

/**
 * The default order of /offers: core face care (serums, creams, cleansers, sunscreens, toners, eye care) first, then
 * the rest of skin care (lip care, masks, scrubs, after-sun, make-up), then every other category; in each group the
 * products with a photo first. Inside a group the brands take turns in their Strapi order (so the first page shows many
 * brands, and reordering brands in Strapi changes who leads); each brand's own products go most sold first, then in
 * the admin's order. The price and discount sorts don't use it, nor does any other page.
 */
export function offersOrder(catalog: CatalogVM, list: ProductVM[]): ProductVM[] {
  const skin = categorySlugs(catalog, "skin-care");
  const lead = (p: ProductVM) => (p.categories.some((c) => OFFERS_LEAD.has(c)) ? 0 : p.categories.some((c) => skin.has(c)) ? 2 : 4);
  const group = (p: ProductVM) => lead(p) + (p.image ? 0 : 1);
  const brand = (p: ProductVM) => p.brandSlug ?? "";
  const brandRank = new Map(catalog.brands.map((b, i) => [b.slug, i]));
  const rank = (p: ProductVM) => brandRank.get(brand(p)) ?? Number.MAX_SAFE_INTEGER;
  // each product's turn inside its group and brand
  const turn = new Map<ProductVM, number>();
  const taken = new Map<string, number>();
  for (const p of [...list].sort((a, b) => b.salesCount - a.salesCount || a.order - b.order)) {
    const key = `${group(p)}|${brand(p)}`;
    const n = taken.get(key) ?? 0;
    turn.set(p, n);
    taken.set(key, n + 1);
  }
  return [...list].sort((a, b) =>
    group(a) - group(b) || (turn.get(a) ?? 0) - (turn.get(b) ?? 0) || rank(a) - rank(b) || brand(a).localeCompare(brand(b)) || a.order - b.order);
}

/** /offers lists a product only while Strapi's "Show in offers" is on (the default); other pages ignore the switch. */
const offersPageAllows = (p: ProductVM, preset: ShopPreset) => !preset.offers || p.inOffers;

export interface ShopResult {
  total: number;
  page: number;
  pages: number;
  items: ProductVM[];
}

export function runShop(catalog: CatalogVM, filters: ShopFilters, preset: ShopPreset = {}): ShopResult {
  const f = withPreset(filters, preset);
  const catSet = preset.category ? categorySlugs(catalog, preset.category) : null;
  const hits = catalog.products.filter((p) => offersPageAllows(p, preset) && matches(p, f, catSet));
  const all = preset.offers && f.sort === "popular" ? offersOrder(catalog, hits) : sortProducts(hits, f.sort);
  const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const page = Math.min(f.page, pages);
  return { total: all.length, page, pages, items: all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) };
}

/** The products a route shows before any URL filter: only its preset (category, brand, concern, offers). */
export function presetPool(catalog: CatalogVM, preset: ShopPreset = {}): ProductVM[] {
  const catSet = preset.category ? categorySlugs(catalog, preset.category) : null;
  const f = withPreset(emptyFilters(), preset);
  return catalog.products.filter((p) => offersPageAllows(p, preset) && matches(p, f, catSet));
}

/** One department (top-level category) of /categories. */
export interface DepartmentVM {
  slug: string;
  name: string;
  /** its products, its sub-categories' included (the same count as its own page) */
  count: number;
  brands: number;
  /** its sub-categories that have products, in the Strapi order */
  children: { slug: string; name: string; count: number }[];
  /** up to three of its products to picture it */
  photos: ProductVM[];
}

/**
 * /categories (owner 2026-12-08: "display all categories here, make a perfect layout"): every top-level category in the
 * Strapi order, with its counts, its sub-categories that have products and up to `n` photos: one product from each of
 * its biggest sub-categories (so skin care shows a cream, a sunscreen and a cleanser, not three lip balms), each from
 * another brand, with a photo and in stock; featured, then best selling, then the admin's order first.
 */
export function categoryDirectory(catalog: CatalogVM, n = 3): DepartmentVM[] {
  const per = new Map<string, number>();
  for (const p of catalog.products) for (const c of new Set(p.categories)) per.set(c, (per.get(c) ?? 0) + 1);
  const rank = (a: ProductVM, b: ProductVM) => Number(b.featured) - Number(a.featured) || b.salesCount - a.salesCount || a.order - b.order;
  return catalog.categories.map((c) => {
    const pool = presetPool(catalog, { category: c.slug });
    const children = c.children.map((k) => ({ slug: k.slug, name: k.name, count: per.get(k.slug) ?? 0 })).filter((k) => k.count > 0);
    const usable = pool.filter((p) => p.image && p.stock !== "out").sort(rank);
    const photos: ProductVM[] = [];
    const brands = new Set<string>();
    const take = (p: ProductVM) => {
      photos.push(p);
      brands.add(p.brandSlug ?? "");
    };
    for (const k of [...children].sort((a, b) => b.count - a.count)) {
      if (photos.length >= n) break;
      const p = usable.find((x) => x.categories.includes(k.slug) && !photos.includes(x) && !brands.has(x.brandSlug ?? ""));
      if (p) take(p);
    }
    for (const p of usable) {
      if (photos.length >= n) break;
      if (!photos.includes(p)) take(p);
    }
    return { slug: c.slug, name: c.name, count: pool.length, brands: new Set(pool.map((p) => p.brandSlug).filter(Boolean)).size, children, photos };
  });
}

/**
 * Product counts per filter option and per flag, over `pool` (the route's own products, so a baby category doesn't
 * offer skin filters with store-wide numbers). Defaults to the whole catalogue (/shop).
 */
export function facetCounts(catalog: CatalogVM, pool: ProductVM[] = catalog.products) {
  const count = (pred: (p: ProductVM) => boolean) => pool.filter(pred).length;
  return {
    total: pool.length,
    concern: Object.fromEntries(catalog.concerns.map((c) => [c.slug, count((p) => p.concerns.includes(c.slug))])),
    skin: Object.fromEntries(catalog.skinTypes.map((s) => [s.slug, count((p) => p.allSkin || p.skinTypes.includes(s.slug))])),
    type: Object.fromEntries(catalog.productTypes.map((t) => [t.slug, count((p) => p.type === t.slug)])),
    ingredient: Object.fromEntries(catalog.ingredients.map((i) => [i.slug, count((p) => p.ingredients.includes(i.slug))])),
    brand: Object.fromEntries(catalog.brands.map((b) => [b.slug, count((p) => p.brandSlug === b.slug)])),
    flags: {
      fragrance_free: count((p) => p.fragranceFree),
      men: count((p) => p.forMen),
      offers: count((p) => p.discountPercent > 0),
    },
  };
}

/** A filter option is worth offering only when it narrows the list: some, but not all, of the route's products have it. */
export const narrows = (count: number, total: number) => count > 0 && count < total;

/** Upper bound for the price slider: the highest final price, rounded up. */
export const priceCeiling = (products: ProductVM[]) => Math.max(1, Math.ceil(Math.max(0, ...products.filter((p) => p.priced).map((p) => p.finalPrice))));

/** A price slider only helps when at least two different prices are known. */
export const hasPriceRange = (products: ProductVM[]) => new Set(products.filter((p) => p.priced).map((p) => p.finalPrice)).size >= 2;

export interface CategoryNavItem {
  slug: string;
  name: string;
  count: number;
  current: boolean;
  /** the parent itself ("الكل") */
  all: boolean;
}

/**
 * Sub-category links for a category page: on a parent, "all" (current) + its children; on a child, "all" for the
 * parent + the siblings, with the child current. Children with no products are left out (the current one stays).
 * A top-level category without children gets no links.
 */
export function categoryNav(catalog: CatalogVM, slug: string): { parent: { slug: string; name: string } | null; items: CategoryNavItem[] } {
  const top = catalog.categories.find((c) => c.slug === slug || c.children.some((k) => k.slug === slug));
  if (!top || top.children.length === 0) return { parent: null, items: [] };
  const own = (s: string) => catalog.products.filter((p) => p.categories.includes(s)).length;
  const all = categorySlugs(catalog, top.slug);
  const items: CategoryNavItem[] = [
    { slug: top.slug, name: top.name, count: catalog.products.filter((p) => p.categories.some((c) => all.has(c))).length, current: top.slug === slug, all: true },
    ...top.children.map((k) => ({ slug: k.slug, name: k.name, count: own(k.slug), current: k.slug === slug, all: false })),
  ].filter((i) => i.all || i.current || i.count > 0);
  return { parent: top.slug === slug ? null : { slug: top.slug, name: top.name }, items };
}

/** Best sellers of a category (children included) for "more from …", leaving out sold-out ones and `exclude`. */
export function categoryBestSellers(catalog: CatalogVM, slug: string, exclude: Set<string>, n: number): ProductVM[] {
  const set = categorySlugs(catalog, slug);
  return catalog.products
    .filter((p) => !exclude.has(p.slug) && p.stock !== "out" && p.categories.some((c) => set.has(c)))
    .sort(bySales)
    .slice(0, n);
}

type Rail = Extract<RawHomeSection, { __component: "home.product-rail" }>;

/** Where a product rail's "Shop all" goes when the section has no link of its own in Strapi. */
export const railAllHref = (source: Rail["source"]) => (source === "best_sellers" ? "/shop?sort=popular" : source === "on_sale" ? "/offers" : "/shop");

/**
 * Products for a homepage rail, by its `source`. Ratings were removed from the store, so `top_rated` shows featured
 * products first. `on_sale` = the best offers (owner 2026-12-08: "fetch the best 8 offers there"): what /offers lists
 * ("Show in offers" on), not sold out, in /offers' own order ("مختاراتنا": face care first, brands taking turns), so the
 * rail and the top of /offers agree.
 */
export function railProducts(catalog: CatalogVM, source: Rail["source"], manual: string[], limit: number): ProductVM[] {
  const n = limit > 0 ? limit : 8;
  const ps = catalog.products;
  switch (source) {
    case "manual": {
      const by = new Map(ps.map((p) => [p.slug, p]));
      return manual.map((s) => by.get(s)).filter((p): p is ProductVM => !!p).slice(0, n);
    }
    case "on_sale":
      return offersOrder(catalog, ps.filter((p) => p.discountPercent > 0 && p.inOffers && p.stock !== "out")).slice(0, n);
    case "new_arrivals":
      return [...ps].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.order - b.order).slice(0, n);
    case "top_rated":
      return [...ps].sort((a, b) => Number(b.featured) - Number(a.featured) || bySales(a, b)).slice(0, n);
    default:
      return [...ps].sort(bySales).slice(0, n);
  }
}

/**
 * Price of a set of products with a coupon applied the way checkout applies it (CLAUDE.md §6):
 * only to products without their own discount, rounded per line. Used for bundles and the quiz routine.
 */
export function couponPrice(items: ProductVM[], couponPercent: number) {
  const total = round2(items.reduce((s, p) => s + p.finalPrice, 0));
  const discount = round2(items.filter((p) => p.discountPercent === 0).reduce((s, p) => s + round2((p.finalPrice * couponPercent) / 100), 0));
  return { total, price: round2(total - discount) };
}

/**
 * Bundle price with the bundle coupon (Store settings → bundle_coupon_code), so the card shows exactly
 * what checkout charges. Products without a price are left out.
 */
export function bundlePrice(bundle: BundleVM, bySlug: Map<string, ProductVM>, couponPercent: number) {
  const items = bundle.products.map((s) => bySlug.get(s)).filter((p): p is ProductVM => !!p && p.priced);
  return { items, ...couponPrice(items, couponPercent) };
}

export const SHOWCASE_MAX = 20;

export interface ShowcaseBrand {
  slug: string;
  name: string;
  logo: CatalogVM["brands"][number]["logo"];
  count: number;
  /** top-level categories this brand has products in */
  cats: string[];
}

/**
 * Homepage brand showcase: the brands picked in Strapi (in that order, up to 20); with none picked, the header-menu
 * brands, else the brands with the most products. Tabs are the top-level categories (tree order) that at least one
 * of these brands has products in; a product in a sub-category counts for its parent.
 */
export function brandShowcase(catalog: CatalogVM, picked: string[], max = SHOWCASE_MAX) {
  const top = new Map<string, string>();
  for (const c of catalog.categories) {
    top.set(c.slug, c.slug);
    for (const k of c.children) top.set(k.slug, c.slug);
  }
  const count = new Map<string, number>();
  const cats = new Map<string, Set<string>>();
  for (const p of catalog.products) {
    if (!p.brandSlug) continue;
    count.set(p.brandSlug, (count.get(p.brandSlug) ?? 0) + 1);
    const set = cats.get(p.brandSlug) ?? new Set<string>();
    for (const c of p.categories) {
      const t = top.get(c);
      if (t) set.add(t);
    }
    cats.set(p.brandSlug, set);
  }
  const bySlug = new Map(catalog.brands.map((b) => [b.slug, b]));
  const chosen = picked.length
    ? picked.map((s) => bySlug.get(s)).filter((b) => !!b)
    : catalog.brands.some((b) => b.inMenu)
      ? catalog.brands.filter((b) => b.inMenu)
      : [...catalog.brands].sort((a, b) => (count.get(b.slug) ?? 0) - (count.get(a.slug) ?? 0));
  const brands: ShowcaseBrand[] = [...new Map(chosen.map((b) => [b.slug, b])).values()].slice(0, max).map((b) => ({
    slug: b.slug,
    name: b.name,
    logo: b.logo,
    count: count.get(b.slug) ?? 0,
    cats: [...(cats.get(b.slug) ?? [])],
  }));
  const used = new Set(brands.flatMap((b) => b.cats));
  const tabs = catalog.categories.filter((c) => used.has(c.slug)).map((c) => ({ slug: c.slug, name: c.name }));
  return { brands, tabs };
}

