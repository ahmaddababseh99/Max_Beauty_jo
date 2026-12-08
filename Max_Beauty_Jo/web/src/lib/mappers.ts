import { finalPrice, monthYear } from "./format";
import { sanitizeSvgFragment } from "./svg";
import {
  ICON_NAMES,
  type RawBlocks,
  type RawCatalog,
  type RawIconItem,
  type RawHomeSection,
  type RawIconName,
  type RawLink,
  type RawListProduct,
  type RawMedia,
  type RawProduct,
  type RawQuote,
  type RawSeo,
  type RawSeoSettings,
  type RawTrackedOrder,
  type RawSite,
  type RawStockStatus,
} from "./strapi-types";
import { normalize } from "./text";

// The only place that reads raw Strapi shapes. Components receive these view models.

export type IconName = RawIconName;

export interface Announcement {
  text: string;
  icon: IconName | null;
}

export interface MenuLink {
  label: string;
  href: string;
  highlight: boolean;
  /** categories menu: the sub-category's product count */
  count?: number;
}

/** A brand in the "الماركات" menu: its link and its logo. */
export interface MenuBrand extends MenuLink {
  logo: ImageVM | null;
}

export interface MenuColumn {
  title: string | null;
  href?: string;
  links: MenuLink[];
  /** categories menu: the category's product count (its own products and its children's, each once) */
  count?: number;
}

export type NavItem =
  | { kind: "link"; label: string; href: string; highlight: boolean }
  | { kind: "skin_mega"; label: string; columns: MenuColumn[]; promo: MegaPromo | null }
  | { kind: "categories_mega"; label: string; columns: MenuColumn[] }
  | { kind: "brands_mega"; label: string; brands: MenuBrand[]; allHref: string; total: number };

export interface MegaPromo {
  title: string;
  text: string | null;
  cta: MenuLink | null;
}

export interface Logo {
  url: string;
  alt: string;
  width: number;
  height: number;
}

export interface SiteChrome {
  siteName: string;
  siteNameEn: string | null;
  /** logo for light backgrounds (the header) */
  logo: Logo | null;
  /** logo for dark backgrounds (dark mode, the plum footer) */
  logoDark: Logo | null;
  /** browser tab icon and phone home-screen icon */
  favicon: Logo | null;
  appIcon: Logo | null;
  searchPlaceholder: string | null;
  announcements: Announcement[];
  nav: NavItem[];
  footer: { text: string | null; columns: MenuColumn[]; copyright: string | null };
  seo: SeoVM;
}

const isIcon = (v: unknown): v is IconName => typeof v === "string" && (ICON_NAMES as readonly string[]).includes(v);
const text = (v: string | null | undefined) => (v ?? "").trim();
const orNull = (v: string | null | undefined) => text(v) || null;
/** a number above 0, else the fallback */
const positive = (v: number | string | null | undefined, fallback: number) => (Number(v) > 0 ? Number(v) : fallback);

/** Only site-relative paths, http(s), mailto: and tel: links are allowed; anything else (javascript:, data:…) is dropped. */
export function safeHref(raw: string | null | undefined): string | null {
  const v = text(raw);
  if (!v) return null;
  if (v.startsWith("/") && !v.startsWith("//")) return v;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(v)) return v;
  return null;
}

/** Strapi's local upload provider returns "/uploads/…": make it absolute. Cloud providers already return full URLs. */
export function mediaUrl(url: string, base: string): string {
  return /^https?:\/\//i.test(url) ? url : new URL(url, base).toString();
}

const link = (l: RawLink | null | undefined): MenuLink | null => {
  const href = safeHref(l?.url);
  const label = text(l?.label);
  return href && label ? { label, href, highlight: !!l?.highlight } : null;
};
const links = (arr: (RawLink | null | undefined)[] | null | undefined) =>
  (arr ?? []).map(link).filter((x): x is MenuLink => x !== null);

const logo = (m: RawMedia | null | undefined, alt: string, base: string): Logo | null =>
  m?.url ? { url: mediaUrl(m.url, base), alt: text(alt) || text(m.alt), width: m.width ?? 120, height: m.height ?? 40 } : null;

/**
 * Header, both mega menus and footer, in the order and with the visibility set in Strapi.
 * "تسوّق لبشرتك" (skin_mega): concerns, product types and menu ingredients come from those collections
 * (headings from Global), followed by Global.mega_menu extra columns and the quiz promo.
 * "تسوّق" (categories_mega): one column per top-level category, its children as links.
 * "الماركات" (brands_mega): the brands marked "show in menu", in their sort order, with their logos; the item's url is
 * "see all", and `total` counts every brand.
 */
export function mapSiteChrome(site: RawSite, catalog: RawCatalog, mediaBase: string): SiteChrome {
  const g = site.global;
  const siteName = text(g?.site_name);

  const skinColumns: MenuColumn[] = [
    { title: orNull(g?.mega_concerns_title), links: catalog.concerns.map((c) => ({ label: c.name, href: `/concerns/${c.slug}`, highlight: false })) },
    { title: orNull(g?.mega_types_title), links: catalog.product_types.map((t) => ({ label: t.name, href: `/shop?type=${t.slug}`, highlight: false })) },
    {
      title: orNull(g?.mega_ingredients_title),
      links: catalog.ingredients.filter((i) => i.show_in_menu).map((i) => ({ label: i.name, href: `/shop?ingredient=${i.slug}`, highlight: false })),
    },
    ...(g?.mega_menu ?? []).map((c) => ({ title: orNull(c.title), links: links(c.links) })),
  ].filter((c) => c.links.length > 0);

  const promoTitle = text(g?.mega_promo_title);
  const promo: MegaPromo | null = promoTitle ? { title: promoTitle, text: orNull(g?.mega_promo_text), cta: link(g?.mega_promo_cta) } : null;

  // "تسوّق الآن": the categories tree in Strapi's order, with product counts
  const own = new Map<string, number>();
  for (const p of catalog.products) for (const c of new Set(p.categories)) own.set(c, (own.get(c) ?? 0) + 1);
  const categoryColumns: MenuColumn[] = catalog.categories.map((c) => {
    const slugs = new Set([c.slug, ...c.children.map((k) => k.slug)]);
    return {
      title: c.name,
      href: `/categories/${c.slug}`,
      count: catalog.products.filter((p) => p.categories.some((x) => slugs.has(x))).length,
      links: c.children.map((k) => ({ label: k.name, href: `/categories/${k.slug}`, highlight: false, count: own.get(k.slug) ?? 0 })),
    };
  });

  const menuBrands: MenuBrand[] = catalog.brands
    .filter((b) => b.show_in_menu)
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    .map((b) => ({ label: text(b.name), href: `/brands/${b.slug}`, highlight: false, logo: image(b.logo, b.name, mediaBase) }));

  const nav: NavItem[] = [];
  for (const n of g?.navigation ?? []) {
    if (n.visible === false) continue;
    const label = text(n.label);
    if (!label) continue;
    if (n.kind === "skin_mega") {
      if (skinColumns.length || promo) nav.push({ kind: "skin_mega", label, columns: skinColumns, promo });
    } else if (n.kind === "categories_mega") {
      if (categoryColumns.length) nav.push({ kind: "categories_mega", label, columns: categoryColumns });
    } else if (n.kind === "brands_mega") {
      const allHref = safeHref(n.url) ?? "/brands";
      // no brand picked for the menu yet: a plain link to the brands page
      nav.push(menuBrands.length ? { kind: "brands_mega", label, brands: menuBrands, allHref, total: catalog.brands.length } : { kind: "link", label, href: allHref, highlight: !!n.highlight });
    } else {
      const href = safeHref(n.url);
      if (href) nav.push({ kind: "link", label, href, highlight: !!n.highlight });
    }
  }

  const policies = catalog.pages.filter((p) => p.show_in_footer !== false).map((p) => ({ label: p.title, href: `/pages/${p.slug}`, highlight: false }));
  const footerColumns: MenuColumn[] = [
    ...(g?.footer_columns ?? []).map((c) => ({ title: orNull(c.title), links: links(c.links) })),
    { title: orNull(g?.footer_policies_title), links: policies },
  ].filter((c) => c.links.length > 0);

  return {
    siteName,
    siteNameEn: orNull(g?.site_name_en),
    logo: logo(g?.logo, siteName, mediaBase),
    logoDark: logo(g?.logo_dark, siteName, mediaBase),
    favicon: logo(g?.favicon, siteName, mediaBase),
    appIcon: logo(g?.app_icon, siteName, mediaBase),
    searchPlaceholder: orNull(g?.search_placeholder),
    // empty announcements are skipped, like the demo
    announcements: (g?.announcements ?? [])
      .filter((a) => text(a.text))
      .map((a) => ({ text: text(a.text), icon: isIcon(a.icon) ? a.icon : null })),
    nav,
    footer: { text: orNull(g?.footer_text), columns: footerColumns, copyright: orNull(g?.copyright) },
    seo: mapSeo(g?.seo, mediaBase),
  };
}

// ───────────────────────────── catalogue ─────────────────────────────

export type StockState = "in" | "low" | "out";
export type BottleShape = "pump" | "tube" | "dropper" | "jar" | "spray" | "bottle";

export interface ImageVM {
  url: string;
  alt: string;
  width: number;
  height: number;
}

/** A page's SEO fields from Strapi (the "SEO" component): each one null when the editor left it empty. */
export interface SeoVM {
  title: string | null;
  description: string | null;
  /** the picture shown when the page is shared (Open Graph / X card) */
  image: ImageVM | null;
  /** the canonical link from Strapi (filled in automatically): a path or a full address; null = this page's own */
  canonical: string | null;
}

/** Strapi "SEO settings": the store pages' SEO, the patterns of the automatic titles / descriptions, social profiles. */
export interface SeoSettingsVM {
  pages: { shop: SeoVM; offers: SeoVM; brands: SeoVM; categories: SeoVM; routines: SeoVM };
  /** "{name}[ من {brand}]"-style patterns (lib/seo.ts fillTemplate); null = the built-in wording */
  patterns: {
    productTitle: string | null;
    productDescription: string | null;
    categoryTitle: string | null;
    categoryDescription: string | null;
    brandTitle: string | null;
    brandDescription: string | null;
    shipping: string | null;
  };
  /** the store's social profiles (absolute http(s) addresses), for the structured data's sameAs */
  socialLinks: string[];
}

/** What the drawn bottle needs when a product has no photo (port of the demo's pinner()). */
export interface BottleVM {
  shape: BottleShape;
  body: string;
  label: string;
  brand: string;
  nameEn: string;
}

/** Everything a product card shows. */
export interface ProductCardVM {
  slug: string;
  name: string;
  brand: string | null;
  brandSlug: string | null;
  /** false when Strapi has no price yet: shown as "السعر قريباً" and can't be added to the cart */
  priced: boolean;
  /** 0 when not priced */
  price: number;
  finalPrice: number;
  discountPercent: number;
  stock: StockState;
  image: ImageVM | null;
  bottle: BottleVM;
}

/** A listed product: card data plus what filters, sorting, search, rails and the quiz use. */
export interface ProductVM extends ProductCardVM {
  nameEn: string | null;
  type: string | null;
  concerns: string[];
  skinTypes: string[];
  allSkin: boolean;
  ingredients: string[];
  categories: string[];
  related: string[];
  fragranceFree: boolean;
  forMen: boolean;
  pregnancySafe: boolean;
  usageTime: "am" | "pm" | "both";
  salesCount: number;
  featured: boolean;
  createdAt: string;
  /** last change in Strapi (the sitemap's lastmod), null when unknown */
  updatedAt: string | null;
  /** SEO → canonical link (the listing's copy, for the sitemap) */
  canonical: string | null;
  size: string | null;
  expiry: string | null;
  /** position in the admin's sort order */
  order: number;
  /** normalised text used by search */
  search: string;
  /** Strapi's "Show in offers" switch (on unless turned off): /offers lists the product only while it is on */
  inOffers: boolean;
}

export interface Taxon {
  slug: string;
  name: string;
}
export interface ConcernVM extends Taxon {
  shortLabel: string;
  iconSvg: string;
  description: string | null;
  seo: SeoVM;
}
export interface ProductTypeVM extends Taxon {
  texture: string | null;
  howToUse: string | null;
}
export interface IngredientVM extends Taxon {
  nameEn: string | null;
  whatItDoes: string | null;
  goodFor: string | null;
  avoidWith: string | null;
  pregnancyNote: string | null;
  inMenu: boolean;
}
export interface BrandVM extends Taxon {
  origin: string | null;
  description: string | null;
  logo: ImageVM | null;
  /** shown in the header "الماركات" menu */
  inMenu: boolean;
  /** usual price level of the brand (Strapi Brands → price_tier), used by the quiz's budget while a product has no price */
  priceTier: "eco" | "mid" | "prem" | null;
  seo: SeoVM;
}
/** A category and its Strapi SEO fields (Categories → SEO), used by its page's title, description and share card. */
export interface CategoryChildVM extends Taxon {
  seo: SeoVM;
}
export interface CategoryVM extends CategoryChildVM {
  children: CategoryChildVM[];
}
export interface BundleVM {
  slug: string;
  title: string;
  description: string | null;
  products: string[];
  discountPercent: number;
  image: ImageVM | null;
}
export interface ArticleVM {
  slug: string;
  title: string;
  tag: string | null;
  readMinutes: number;
  excerpt: string | null;
  iconSvg: string;
  cover: ImageVM | null;
  body: RichText;
  related: string[];
  seo: SeoVM;
  publishedAt: string | null;
  updatedAt: string | null;
}
export interface PageVM {
  slug: string;
  title: string;
  body: RichText;
  /** dynamic-zone blocks shown after the body, in order */
  sections: HomeSectionVM[];
  seo: SeoVM;
  updatedAt: string | null;
}
export interface StoreSettingsVM {
  deliveryTime: string;
  couponExcludedMessage: string;
  maxSamples: number;
  authenticityTitle: string | null;
  authenticityText: string | null;
  priceNote: string | null;
  brandsSubtitle: string | null;
  /** the skin quiz's budget answers (Store settings, JD per product): اقتصادي up to ecoMax, متوسط up to midMax, فاخر above */
  budget: { ecoMax: number; midMax: number };
  /** coupon applied by "أضف الباقة"; its percent is what bundle cards show */
  bundleCoupon: { code: string; percent: number } | null;
  /** coupon applied by the skin quiz's "أضف الروتين للسلة" */
  routineCoupon: { code: string; percent: number } | null;
}

export interface CatalogVM {
  products: ProductVM[];
  categories: CategoryVM[];
  brands: BrandVM[];
  concerns: ConcernVM[];
  skinTypes: Taxon[];
  productTypes: ProductTypeVM[];
  ingredients: IngredientVM[];
  conflicts: [string, string][];
  bundles: BundleVM[];
  articles: ArticleVM[];
  samples: string[];
  pages: PageVM[];
  governorates: GovernorateVM[];
  settings: StoreSettingsVM;
}

export interface GovernorateVM {
  id: string;
  name: string;
  fee: number;
}

/** Strapi blocks rich text, rendered by components/RichText. */
export type RichText = RawBlocks;

export interface ProductDetailVM extends ProductVM {
  images: ImageVM[];
  textureImage: ImageVM | null;
  shortDescription: string | null;
  description: RichText;
  howToUse: string | null;
  typeName: string | null;
  texture: string | null;
  skinLabels: string[];
  ingredientInfo: { slug: string; name: string; whatItDoes: string | null }[];
  /** conflict warnings for this product: it contains `mine`, which shouldn't be layered with `other` */
  conflicts: { mine: string; other: string; advice: string | null }[];
  seo: SeoVM;
}

const STOCK: Record<RawStockStatus, StockState> = { in_stock: "in", low_stock: "low", out_of_stock: "out" };
const SHAPES: BottleShape[] = ["pump", "tube", "dropper", "jar", "spray", "bottle"];
const HEX = /^#[0-9a-f]{3,8}$/i;

// Media is shared by both languages, so its own alt text is in one language only (Arabic, from the import).
// The alt is the item's name in the page's language; the media's alt only fills in when there is no name.
function image(m: RawMedia | null | undefined, alt: string, base: string): ImageVM | null {
  if (!m?.url) return null;
  return { url: mediaUrl(m.url, base), alt: text(alt) || text(m.alt), width: m.width ?? 800, height: m.height ?? 800 };
}

/** Strapi's SEO component → SeoVM. `description` fills in when the editor left the meta description empty. */
export function mapSeo(raw: RawSeo | null | undefined, base: string, description?: string | null): SeoVM {
  const pic = raw?.share_image;
  return {
    title: orNull(raw?.meta_title),
    description: orNull(raw?.meta_description) ?? orNull(description),
    image: pic?.url ? image({ url: pic.url, alt: pic.alternativeText ?? "", width: pic.width ?? null, height: pic.height ?? null }, "", base) : null,
    canonical: orNull(raw?.canonical_url),
  };
}

export function mapSeoSettings(site: RawSite, base: string): SeoSettingsVM {
  const r: RawSeoSettings = site.seo_settings ?? {};
  return {
    pages: { shop: mapSeo(r.shop, base), offers: mapSeo(r.offers, base), brands: mapSeo(r.brands_page, base), categories: mapSeo(r.categories_page, base), routines: mapSeo(r.routines, base) },
    patterns: {
      productTitle: orNull(r.product_title),
      productDescription: orNull(r.product_description),
      categoryTitle: orNull(r.category_title),
      categoryDescription: orNull(r.category_description),
      brandTitle: orNull(r.brand_title),
      brandDescription: orNull(r.brand_description),
      shipping: orNull(r.shipping_sentence),
    },
    socialLinks: (r.social_links ?? []).map((l) => text(l?.url)).filter((u) => /^https?:\/\/[^\s]+$/i.test(u)),
  };
}

function mapListProduct(p: RawListProduct, order: number, base: string, names: (p: RawListProduct) => string): ProductVM {
  const priced = p.price !== null && Number(p.price) > 0;
  const price = priced ? Number(p.price) : 0;
  const discount = priced ? Math.min(100, Math.max(0, Number(p.discount_percent) || 0)) : 0;
  const name = text(p.name);
  return {
    slug: p.slug,
    name,
    nameEn: orNull(p.name_en),
    brand: orNull(p.brand),
    brandSlug: orNull(p.brand_slug),
    priced,
    price,
    // Strapi already computes final_price with the same formula; fall back to it locally
    finalPrice: !priced ? 0 : typeof p.final_price === "number" && Number.isFinite(p.final_price) ? p.final_price : finalPrice(price, discount),
    discountPercent: discount,
    inOffers: p.show_in_offers !== false,
    stock: STOCK[p.stock_status] ?? "out",
    image: image((p.images ?? []).find(Boolean), name, base),
    bottle: {
      shape: SHAPES.includes(p.bottle_shape as BottleShape) ? (p.bottle_shape as BottleShape) : "bottle",
      body: HEX.test(p.body_color ?? "") ? p.body_color! : "#ffffff",
      label: HEX.test(p.label_color ?? "") ? p.label_color! : "#a8174a",
      brand: text(p.brand),
      nameEn: text(p.name_en) || name,
    },
    type: orNull(p.type),
    concerns: p.concerns ?? [],
    skinTypes: p.skin_types ?? [],
    allSkin: !!p.all_skin_types,
    ingredients: p.ingredients ?? [],
    categories: p.categories ?? [],
    related: p.related ?? [],
    fragranceFree: !!p.fragrance_free,
    forMen: !!p.for_men,
    pregnancySafe: !!p.pregnancy_safe,
    usageTime: p.usage_time === "am" || p.usage_time === "pm" ? p.usage_time : "both",
    salesCount: Number(p.sales_count) || 0,
    featured: !!p.featured,
    createdAt: p.created_at ?? "",
    updatedAt: orNull(p.updated_at),
    canonical: orNull(p.canonical),
    size: orNull(p.size),
    expiry: monthYear(p.expiry_date),
    order,
    search: normalize(names(p)),
  };
}

export function mapCatalog(raw: RawCatalog, base: string): CatalogVM {
  const concerns: ConcernVM[] = raw.concerns.map((c) => ({
    slug: c.slug, name: text(c.name), shortLabel: text(c.short_label) || text(c.name), iconSvg: sanitizeSvgFragment(c.icon_svg), description: orNull(c.description),
    seo: mapSeo(c.seo, base),
  }));
  const productTypes: ProductTypeVM[] = raw.product_types.map((t) => ({ slug: t.slug, name: text(t.name), texture: orNull(t.texture), howToUse: orNull(t.how_to_use) }));
  const ingredients: IngredientVM[] = raw.ingredients.map((i) => ({
    slug: i.slug, name: text(i.name), nameEn: orNull(i.name_en), whatItDoes: orNull(i.what_it_does), goodFor: orNull(i.good_for),
    avoidWith: orNull(i.avoid_with), pregnancyNote: orNull(i.pregnancy_note), inMenu: !!i.show_in_menu,
  }));
  const typeName = new Map(productTypes.map((t) => [t.slug, t.name]));
  const concernName = new Map(concerns.map((c) => [c.slug, c.name]));
  const ingName = new Map(ingredients.map((i) => [i.slug, `${i.name} ${i.nameEn ?? ""}`]));
  const names = (p: RawListProduct) => [
    p.name, p.name_en, p.brand, typeName.get(p.type ?? ""),
    ...(p.ingredients ?? []).map((s) => ingName.get(s)), ...(p.concerns ?? []).map((s) => concernName.get(s)),
  ].filter(Boolean).join(" ");

  const s = raw.settings;
  return {
    products: raw.products.map((p, i) => mapListProduct(p, i, base, names)),
    categories: raw.categories.map((c) => ({
      slug: c.slug, name: text(c.name), seo: mapSeo(c.seo, base),
      children: c.children.map((k) => ({ slug: k.slug, name: text(k.name), seo: mapSeo(k.seo, base) })),
    })),
    brands: raw.brands.map((b) => ({ slug: b.slug, name: text(b.name), origin: orNull(b.origin_country), description: orNull(b.description), logo: image(b.logo, b.name, base), inMenu: !!b.show_in_menu, priceTier: b.price_tier ?? null, seo: mapSeo(b.seo, base) })),
    concerns,
    skinTypes: raw.skin_types.map((x) => ({ slug: x.slug, name: text(x.name) })),
    productTypes,
    ingredients,
    conflicts: raw.ingredient_conflicts,
    bundles: raw.bundles.map((b) => ({
      slug: b.slug, title: text(b.title), description: orNull(b.description), products: b.products,
      discountPercent: Math.max(0, Number(b.discount_percent) || 0), image: image(b.image, b.title, base),
    })),
    articles: raw.articles.map((a) => ({
      slug: a.slug, title: text(a.title), tag: orNull(a.tag), readMinutes: Number(a.read_minutes) || 0, excerpt: orNull(a.excerpt),
      iconSvg: sanitizeSvgFragment(a.icon_svg), cover: image(a.cover, a.title, base),
      body: a.body ?? [], related: a.related_products ?? [],
      seo: mapSeo(a.seo, base, a.excerpt),
      publishedAt: orNull(a.published_at),
      updatedAt: orNull(a.updated_at),
    })),
    samples: raw.samples,
    pages: raw.pages.map((pg) => ({
      slug: pg.slug, title: text(pg.title), body: pg.body ?? [], sections: mapSections(pg.sections, base),
      seo: mapSeo(pg.seo, base),
      updatedAt: orNull(pg.updated_at),
    })),
    governorates: raw.governorates.map((g) => ({ id: g.id, name: text(g.name), fee: Number(g.delivery_fee) || 0 })),
    settings: {
      deliveryTime: text(s?.delivery_time_text),
      couponExcludedMessage: text(s?.coupon_excluded_message),
      maxSamples: Number(s?.max_samples ?? 2),
      authenticityTitle: orNull(s?.authenticity_title),
      authenticityText: orNull(s?.authenticity_text),
      priceNote: orNull(s?.price_note),
      brandsSubtitle: orNull(s?.brands_subtitle),
      budget: { ecoMax: positive(s?.budget_eco_max, 12), midMax: positive(s?.budget_mid_max, 25) },
      bundleCoupon: s?.bundle_coupon?.code ? { code: s.bundle_coupon.code, percent: Number(s.bundle_coupon.percent) || 0 } : null,
      routineCoupon: s?.routine_coupon?.code ? { code: s.routine_coupon.code, percent: Number(s.routine_coupon.percent) || 0 } : null,
    },
  };
}

export function toCard(p: ProductVM): ProductCardVM {
  const { slug, name, brand, brandSlug, priced, price, finalPrice, discountPercent, stock, image, bottle } = p;
  return { slug, name, brand, brandSlug, priced, price, finalPrice, discountPercent, stock, image, bottle };
}

/** A card plus its "type · size" line: the tiles (category pages, /shop, the product page carousels) and the offer cards. */
export function toMetaCard(p: ProductVM, catalog: CatalogVM): ProductCardVM & { meta: string | null } {
  const type = p.type ? catalog.productTypes.find((x) => x.slug === p.type)?.name : null;
  return { ...toCard(p), meta: [type, p.size].filter(Boolean).join(" · ") || null };
}

/** The brand page card (BrandCard): type · size and the first skin concern it treats, in the product's own order (the
 *  concern's short label). */
export interface BrandCardVM extends ProductCardVM {
  meta: string | null;
  need: string | null;
}
export function toBrandCard(p: ProductVM, catalog: CatalogVM): BrandCardVM {
  const c = p.concerns.map((slug) => catalog.concerns.find((x) => x.slug === slug)).find(Boolean);
  return { ...toMetaCard(p, catalog), need: c?.shortLabel ?? null };
}

export function mapProductDetail(raw: RawProduct, catalog: CatalogVM, base: string): ProductDetailVM {
  const listed = catalog.products.find((p) => p.slug === raw.slug);
  const p = listed ?? mapListProduct(raw, 0, base, () => raw.name);
  const type = catalog.productTypes.find((t) => t.slug === p.type);
  const skinName = new Map(catalog.skinTypes.map((x) => [x.slug, x.name]));
  const ing = new Map(catalog.ingredients.map((i) => [i.slug, i]));
  const name = p.name;

  const conflicts: ProductDetailVM["conflicts"] = [];
  for (const [a, b] of catalog.conflicts) {
    for (const [mine, other] of [[a, b], [b, a]] as const) {
      if (p.ingredients.includes(mine) && ing.get(mine) && ing.get(other)) {
        conflicts.push({ mine: ing.get(mine)!.name, other: ing.get(other)!.name, advice: ing.get(mine)!.avoidWith });
        break;
      }
    }
  }

  return {
    ...p,
    images: (raw.images ?? []).map((m) => image(m, name, base)).filter((x): x is ImageVM => x !== null),
    textureImage: image(raw.texture_image, name, base),
    shortDescription: orNull(raw.short_description),
    description: raw.description ?? [],
    howToUse: orNull(raw.how_to_use) ?? type?.howToUse ?? null,
    typeName: type?.name ?? null,
    texture: type?.texture ?? null,
    skinLabels: p.allSkin ? [] : p.skinTypes.map((s) => skinName.get(s)).filter((x): x is string => !!x),
    ingredientInfo: p.ingredients.map((s) => ing.get(s)).filter((x): x is IngredientVM => !!x).map((i) => ({ slug: i.slug, name: i.name, whatItDoes: i.whatItDoes })),
    conflicts,
    // only Strapi's own SEO text: the product page falls back to the short description itself (and adds the delivery line)
    seo: mapSeo(raw.seo, base),
  };
}

// ───────────────────────────── homepage (dynamic zone) ─────────────────────────────

export interface IconItemVM {
  icon: IconName | null;
  title: string;
  text: string | null;
}

export type HomeSectionVM =
  | { kind: "text"; title: string | null; body: RichText }
  | { kind: "hero"; title: string; subtitle: string | null; primary: MenuLink | null; secondary: MenuLink | null; trust: IconItemVM[]; products: string[]; badgeTitle: string | null; badgeText: string | null; image: ImageVM | null }
  | { kind: "concerns"; title: string; subtitle: string | null; link: MenuLink | null; concerns: string[] }
  | { kind: "rail"; title: string; subtitle: string | null; link: MenuLink | null; source: "best_sellers" | "top_rated" | "on_sale" | "new_arrivals" | "manual"; products: string[]; limit: number }
  | { kind: "features"; title: string; subtitle: string | null; items: IconItemVM[] }
  | { kind: "bundles"; title: string; subtitle: string | null; link: MenuLink | null; bundles: string[]; limit: number }
  | { kind: "brands"; title: string; subtitle: string | null; link: MenuLink | null; brands: string[]; showTabs: boolean }
  | { kind: "articles"; title: string; subtitle: string | null; link: MenuLink | null; articles: string[]; limit: number }
  | { kind: "newsletter"; title: string; text: string | null; placeholder: string | null; button: string | null; successTitle: string | null; successText: string | null };

const iconItems = (arr: RawIconItem[] | null | undefined): IconItemVM[] =>
  (arr ?? []).filter((x) => text(x.title)).map((x) => ({ icon: isIcon(x.icon) ? x.icon : null, title: text(x.title), text: orNull(x.text) }));
const RAIL_SOURCES = ["best_sellers", "top_rated", "on_sale", "new_arrivals", "manual"] as const;

/** Homepage sections in the admin's order. */
export const mapHomeSections = (site: RawSite, base: string): HomeSectionVM[] => mapSections(site.homepage?.sections, base);

/** Dynamic-zone blocks (homepage, pages) in the admin's order. Unknown components are skipped. */
export function mapSections(sections: RawHomeSection[] | null | undefined, base: string): HomeSectionVM[] {
  const out: HomeSectionVM[] = [];
  for (const s of sections ?? []) {
    if (s.__component === "page.rich-text") {
      out.push({ kind: "text", title: orNull(s.title), body: s.body ?? [] });
      continue;
    }
    const title = text(s.title);
    const subtitle = orNull(s.subtitle);
    switch (s.__component) {
      case "home.hero":
        out.push({ kind: "hero", title, subtitle, primary: link(s.primary_cta), secondary: link(s.secondary_cta), trust: iconItems(s.trust_points), products: s.hero_products ?? [], badgeTitle: orNull(s.badge_title), badgeText: orNull(s.badge_text), image: image(s.image, title, base) });
        break;
      case "home.concern-grid":
        out.push({ kind: "concerns", title, subtitle, link: link(s.link), concerns: s.concerns ?? [] });
        break;
      case "home.product-rail":
        out.push({ kind: "rail", title, subtitle, link: link(s.link), source: RAIL_SOURCES.includes(s.source) ? s.source : "best_sellers", products: s.products ?? [], limit: Number(s.limit) || 8 });
        break;
      case "home.features":
        out.push({ kind: "features", title, subtitle, items: iconItems(s.items) });
        break;
      case "home.bundles":
        out.push({ kind: "bundles", title, subtitle, link: link(s.link), bundles: s.bundles ?? [], limit: Number(s.limit) || 3 });
        break;
      case "home.brands-strip":
        out.push({ kind: "brands", title, subtitle, link: link(s.link), brands: s.brands ?? [], showTabs: s.show_tabs !== false });
        break;
      case "home.articles":
        out.push({ kind: "articles", title, subtitle, link: link(s.link), articles: s.articles ?? [], limit: Number(s.limit) || 3 });
        break;
      case "home.newsletter":
        out.push({ kind: "newsletter", title, text: orNull(s.text), placeholder: orNull(s.placeholder), button: orNull(s.button), successTitle: orNull(s.success_title), successText: orNull(s.success_text) });
        break;
    }
  }
  return out;
}

export const mapHomeSeo = (site: RawSite, base: string): SeoVM => mapSeo(site.homepage?.seo, base);

// ───────────────────────────── cart / checkout ─────────────────────────────

export interface CartLineVM extends ProductCardVM {
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  couponEligible: boolean;
  couponDiscount: number;
  lineAfterCoupon: number;
  /** quantity was lowered to what is available */
  adjusted: boolean;
  /** no more of this product can be added */
  maxReached: boolean;
}

export interface QuoteVM {
  lines: CartLineVM[];
  unavailable: { slug: string; name: string; reason: "unavailable" | "no_price" | "out_of_stock" }[];
  subtotal: number;
  discount: number;
  coupon: { code: string; percent: number } | null;
  couponError: string | null;
  excludedNames: string[];
  excludedMessage: string | null;
  governorate: string | null;
  deliveryFee: number | null;
  deliveryTime: string;
  total: number;
  samples: string[];
}

export interface ConflictVM {
  a: string;
  aProduct: string;
  b: string;
  bProduct: string;
}

/** Strapi's quote + the catalogue's card data (image, bottle, brand) for each line. */
export function mapQuote(q: RawQuote, catalog: CatalogVM): QuoteVM {
  const by = new Map(catalog.products.map((p) => [p.slug, p]));
  return {
    lines: q.items.flatMap((i) => {
      const p = by.get(i.slug);
      if (!p) return [];
      return [{
        ...toCard(p),
        price: i.list_price,
        finalPrice: i.unit_price,
        discountPercent: i.discount_percent,
        quantity: i.quantity,
        unitPrice: i.unit_price,
        lineTotal: i.line_total,
        couponEligible: i.coupon_eligible,
        couponDiscount: i.coupon_discount,
        lineAfterCoupon: i.line_total_after_coupon,
        adjusted: i.adjusted,
        maxReached: i.max_reached,
      }];
    }),
    unavailable: q.unavailable_items.map((u) => ({ slug: u.product, name: u.name, reason: u.reason })),
    subtotal: q.subtotal,
    discount: q.discount,
    coupon: q.coupon_code ? { code: q.coupon_code, percent: Number(q.coupon_percent) || 0 } : null,
    couponError: q.coupon_error,
    excludedNames: q.coupon_excluded_items,
    excludedMessage: q.coupon_excluded_message,
    governorate: q.governorate,
    deliveryFee: q.delivery_fee,
    deliveryTime: q.delivery_time,
    total: q.total,
    samples: q.samples,
  };
}

/** Ingredient pairs that clash among the given products (cart, quiz routine). */
export function conflictsAmong(slugs: string[], catalog: CatalogVM): ConflictVM[] {
  const by = new Map(catalog.products.map((p) => [p.slug, p]));
  const ing = new Map(catalog.ingredients.map((i) => [i.slug, i.name]));
  const ps = slugs.map((s) => by.get(s)).filter((p): p is ProductVM => !!p);
  const out: ConflictVM[] = [];
  for (const [a, b] of catalog.conflicts) {
    const A = ps.find((p) => p.ingredients.includes(a));
    const B = ps.find((p) => p.ingredients.includes(b) && p !== A);
    if (A && B && ing.get(a) && ing.get(b)) out.push({ a: ing.get(a)!, aProduct: A.name, b: ing.get(b)!, bProduct: B.name });
  }
  return out;
}

export interface TrackedOrderVM {
  number: string;
  status: RawTrackedOrder["status"];
  governorate: string | null;
  subtotal: number;
  couponCode: string | null;
  discount: number;
  deliveryFee: number;
  total: number;
  createdAt: string;
  items: { slug: string | null; name: string; quantity: number; lineTotal: number }[];
  editable: boolean;
  edited: boolean;
  /** prefill for editing the order (shown only to whoever entered its number + phone) */
  name: string;
  governorateId: string | null;
  area: string;
  address: string;
}

export const mapTrackedOrder = (o: RawTrackedOrder): TrackedOrderVM => ({
  number: o.order_number,
  status: o.status,
  governorate: o.governorate,
  subtotal: Number(o.subtotal) || 0,
  couponCode: o.coupon_code,
  discount: Number(o.discount) || 0,
  deliveryFee: Number(o.delivery_fee) || 0,
  total: Number(o.total) || 0,
  createdAt: o.created_at,
  items: o.items.map((i) => ({ slug: i.slug, name: i.name, quantity: i.quantity, lineTotal: Number(i.line_total) || 0 })),
  editable: o.editable === true,
  edited: !!o.edited_at,
  name: o.customer_name ?? "",
  governorateId: o.governorate_id ?? null,
  area: o.area ?? "",
  address: o.address ?? "",
});

// ───────────────────────────── quiz, learn, consultation ─────────────────────────────

export type QuizKey = "skin" | "concern" | "sensitivity" | "pregnancy" | "steps" | "budget";

export interface QuizVM {
  title: string;
  questions: { key: QuizKey; title: string; hint: string | null; options: { value: string; label: string; subtitle: string | null; iconSvg: string }[] }[];
  resultTitle: string;
  disclaimer: string | null;
  seo: SeoVM;
}

/** Quiz questions in the admin's order; concern options get their icon from the Concerns collection. */
export function mapQuiz(site: RawSite, catalog: CatalogVM, base: string): QuizVM | null {
  const q = site.quiz;
  if (!q?.questions?.length) return null;
  const icon = new Map(catalog.concerns.map((c) => [c.slug, c.iconSvg]));
  return {
    title: text(q.title),
    questions: q.questions
      .filter((x) => x.options?.length)
      .map((x) => ({
        key: x.key,
        title: text(x.title),
        hint: orNull(x.hint),
        options: x.options.map((o) => ({ value: o.value, label: text(o.label), subtitle: orNull(o.subtitle), iconSvg: x.key === "concern" ? icon.get(o.value) ?? "" : "" })),
      })),
    resultTitle: text(q.result_title),
    disclaimer: orNull(q.disclaimer),
    seo: mapSeo(q.seo, base),
  };
}

export interface LearnPageVM {
  title: string;
  subtitle: string | null;
  dictionaryTitle: string | null;
  dictionarySubtitle: string | null;
  disclaimer: string | null;
  seo: SeoVM;
}

export const mapLearnPage = (site: RawSite, base: string): LearnPageVM => ({
  title: text(site.learn_page?.title),
  subtitle: orNull(site.learn_page?.subtitle),
  dictionaryTitle: orNull(site.learn_page?.dictionary_title),
  dictionarySubtitle: orNull(site.learn_page?.dictionary_subtitle),
  disclaimer: orNull(site.learn_page?.disclaimer),
  seo: mapSeo(site.learn_page?.seo, base),
});

export interface ConsultPageVM {
  title: string;
  intro: string | null;
  channels: IconItemVM[];
  formTitle: string | null;
  successTitle: string | null;
  successText: string | null;
  seo: SeoVM;
}

export const mapConsultPage = (site: RawSite, base: string): ConsultPageVM => ({
  title: text(site.consult_page?.title),
  intro: orNull(site.consult_page?.intro),
  channels: iconItems(site.consult_page?.channels),
  formTitle: orNull(site.consult_page?.form_title),
  successTitle: orNull(site.consult_page?.success_title),
  successText: orNull(site.consult_page?.success_text),
  seo: mapSeo(site.consult_page?.seo, base),
});
