// Raw response shapes of the custom storefront endpoints in cms/src/api/storefront.
// Only lib/strapi.ts and lib/mappers.ts may use these; components get view models from mappers.ts.

export const ICON_NAMES = [
  "truck", "shield", "cal", "chat", "baby", "alert", "refresh", "gift", "clock", "spark", "tag", "drop", "heart", "check",
] as const;
export type RawIconName = (typeof ICON_NAMES)[number];

export interface RawMedia {
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
}

export interface RawLink {
  label: string;
  url: string;
  highlight?: boolean | null;
}

export interface RawSeo {
  meta_title?: string | null;
  meta_description?: string | null;
  share_image?: { url: string; alternativeText?: string | null; width?: number | null; height?: number | null } | null;
  /** the canonical link: a path ("/products/x", "/en/products/x") or a full address; filled in by Strapi */
  canonical_url?: string | null;
}

/** SEO settings single type (no draft & publish): store pages' SEO, patterns of the automatic text, social profiles. */
export interface RawSeoSettings {
  shop?: RawSeo | null;
  offers?: RawSeo | null;
  brands_page?: RawSeo | null;
  categories_page?: RawSeo | null;
  routines?: RawSeo | null;
  product_title?: string | null;
  product_description?: string | null;
  category_title?: string | null;
  category_description?: string | null;
  brand_title?: string | null;
  brand_description?: string | null;
  shipping_sentence?: string | null;
  social_links?: RawLink[] | null;
}

export interface RawIconItem {
  icon: RawIconName | null;
  title: string;
  text?: string | null;
}

export interface RawAnnouncement {
  text: string;
  icon: RawIconName | null;
}

export type RawMenuKind = "link" | "skin_mega" | "categories_mega" | "brands_mega";

export interface RawMenuItem {
  label: string;
  kind: RawMenuKind;
  url: string | null;
  highlight: boolean | null;
  visible: boolean | null;
}

export interface RawMenuColumn {
  title: string;
  links: RawLink[];
}

export interface RawGlobal {
  documentId: string;
  site_name: string;
  site_name_en: string | null;
  logo: RawMedia | null;
  /** logo for dark backgrounds: dark mode and the plum footer */
  logo_dark?: RawMedia | null;
  /** browser tab icon (square PNG) */
  favicon?: RawMedia | null;
  /** phone home-screen icon (square PNG, not transparent) */
  app_icon?: RawMedia | null;
  search_placeholder: string | null;
  announcements: RawAnnouncement[];
  navigation: RawMenuItem[];
  mega_menu: RawMenuColumn[];
  mega_concerns_title: string | null;
  mega_types_title: string | null;
  mega_ingredients_title: string | null;
  mega_promo_title: string | null;
  mega_promo_text: string | null;
  mega_promo_cta: RawLink | null;
  footer_text: string | null;
  footer_columns: RawMenuColumn[];
  footer_policies_title: string | null;
  copyright: string | null;
  demo_note: string | null;
  whatsapp_number: string | null;
  whatsapp_hours: string | null;
  seo: RawSeo | null;
}

interface RawSectionBase {
  __component: string;
  title: string;
  subtitle?: string | null;
  link?: RawLink | null;
}

export type RawHomeSection =
  | { __component: "page.rich-text"; title: string | null; body: RawBlocks | null }
  | (RawSectionBase & {
      __component: "home.hero";
      primary_cta: RawLink | null;
      secondary_cta: RawLink | null;
      trust_points: RawIconItem[];
      hero_products: string[];
      badge_title: string | null;
      badge_text: string | null;
      image: RawMedia | null;
    })
  | (RawSectionBase & { __component: "home.concern-grid"; concerns: string[] })
  | (RawSectionBase & {
      __component: "home.product-rail";
      source: "best_sellers" | "top_rated" | "on_sale" | "new_arrivals" | "manual";
      products: string[];
      limit: number | null;
    })
  | (RawSectionBase & { __component: "home.features"; items: RawIconItem[] })
  | (RawSectionBase & { __component: "home.bundles"; bundles: string[]; limit: number | null })
  | (RawSectionBase & { __component: "home.brands-strip"; brands: string[]; show_tabs?: boolean | null })
  | (RawSectionBase & { __component: "home.articles"; articles: string[]; limit: number | null })
  | (RawSectionBase & {
      __component: "home.newsletter";
      text: string | null;
      placeholder: string | null;
      button: string | null;
      success_title: string | null;
      success_text: string | null;
    });

export interface RawQuizOption {
  value: string;
  label: string;
  subtitle: string | null;
}

export interface RawQuiz {
  title: string | null;
  questions: {
    key: "skin" | "concern" | "sensitivity" | "pregnancy" | "steps" | "budget";
    title: string;
    hint: string | null;
    options: RawQuizOption[];
  }[];
  result_title: string | null;
  disclaimer: string | null;
  seo?: RawSeo | null;
  routine_discount_percent: number | null;
}

export interface RawSite {
  global: RawGlobal | null;
  homepage: { sections: RawHomeSection[]; seo: RawSeo | null };
  quiz: RawQuiz | null;
  consult_page: {
    title: string | null;
    intro: string | null;
    channels: RawIconItem[];
    form_title: string | null;
    success_title: string | null;
    success_text: string | null;
    seo?: RawSeo | null;
  } | null;
  learn_page: {
    title: string | null;
    subtitle: string | null;
    dictionary_title: string | null;
    dictionary_subtitle: string | null;
    disclaimer: string | null;
    seo?: RawSeo | null;
  } | null;
  seo_settings?: RawSeoSettings | null;
}

// Strapi "blocks" rich text, kept loose: rendered by a dedicated renderer.
export type RawBlocks = { type: string; children?: unknown[]; [k: string]: unknown }[];

export type RawStockStatus = "in_stock" | "low_stock" | "out_of_stock";

/** A product as listed in /storefront/catalog: no page-only fields. The stock number is never sent. */
export interface RawListProduct {
  id: string;
  slug: string;
  name: string;
  name_en: string | null;
  brand: string | null;
  brand_slug: string | null;
  type: string | null;
  concerns: string[];
  skin_types: string[];
  all_skin_types: boolean | null;
  ingredients: string[];
  categories: string[];
  related: string[];
  /** null when the product has no price yet */
  price: number | null;
  discount_percent: number;
  /** Strapi's "Show in offers" switch: false = never on /offers (missing = on) */
  show_in_offers?: boolean;
  final_price: number | null;
  size: string | null;
  stock_status: RawStockStatus;
  expiry_date: string | null;
  pregnancy_safe: boolean | null;
  fragrance_free: boolean | null;
  for_men: boolean | null;
  usage_time: "am" | "pm" | "both" | null;
  sales_count: number | null;
  images: (RawMedia | null)[];
  bottle_shape: "pump" | "tube" | "dropper" | "jar" | "spray" | "bottle" | null;
  body_color: string | null;
  label_color: string | null;
  featured: boolean | null;
  created_at: string | null;
  /** last change in Strapi (the sitemap's lastmod) */
  updated_at?: string | null;
  /** SEO → canonical link (the sitemap leaves out a product whose link points to another page) */
  canonical?: string | null;
}

/** A full product from /storefront/products/:slug (and the related endpoint). */
export interface RawProduct extends RawListProduct {
  short_description: string | null;
  description: RawBlocks | null;
  how_to_use: string | null;
  texture_image: RawMedia | null;
  seo: RawSeo | null;
}

export interface RawCategoryNode {
  slug: string;
  name: string;
  sort: number;
  seo?: RawSeo | null;
  children: { slug: string; name: string; sort: number; seo?: RawSeo | null }[];
}

export interface RawCatalog {
  products: RawListProduct[];
  categories: RawCategoryNode[];
  brands: { slug: string; name: string; origin_country: string | null; description: string | null; logo: RawMedia | null; show_in_menu?: boolean; sort?: number; price_tier?: "eco" | "mid" | "prem" | null; seo?: RawSeo | null }[];
  concerns: { slug: string; name: string; short_label: string | null; description: string | null; icon_svg: string | null; seo?: RawSeo | null }[];
  skin_types: { slug: string; name: string }[];
  product_types: { slug: string; name: string; texture: string | null; how_to_use: string | null }[];
  ingredients: {
    slug: string;
    name: string;
    name_en: string | null;
    what_it_does: string | null;
    good_for: string | null;
    avoid_with: string | null;
    pregnancy_note: string | null;
    show_in_menu: boolean | null;
  }[];
  ingredient_conflicts: [string, string][];
  bundles: { slug: string; title: string; description: string | null; products: string[]; discount_percent: number; image: RawMedia | null }[];
  articles: {
    slug: string;
    title: string;
    tag: string | null;
    read_minutes: number | null;
    excerpt: string | null;
    icon_svg: string | null;
    cover: RawMedia | null;
    body: RawBlocks | null;
    related_products: string[];
    seo: RawSeo | null;
    published_at?: string | null;
    updated_at?: string | null;
  }[];
  pages: { slug: string; title: string; body: RawBlocks | null; sections?: RawHomeSection[]; show_in_footer: boolean | null; seo?: RawSeo | null; updated_at?: string | null }[];
  samples: string[];
  governorates: { id: string; name: string; delivery_fee: number }[];
  settings: {
    delivery_time_text: string;
    coupon_excluded_message: string;
    low_stock_threshold: number;
    max_samples: number;
    authenticity_title: string | null;
    authenticity_text: string | null;
    price_note: string | null;
    brands_subtitle: string | null;
    budget_eco_max?: number | null;
    budget_mid_max?: number | null;
    bundle_coupon: { code: string; percent: number } | null;
    routine_coupon: { code: string; percent: number } | null;
  } | null;
}

// ── checkout (POST /api/checkout/quote, POST /api/checkout, GET /api/orders/track/:number) ──

export interface RawQuoteItem {
  product: string;
  slug: string;
  name: string;
  quantity: number;
  list_price: number;
  discount_percent: number;
  unit_price: number;
  line_total: number;
  coupon_eligible: boolean;
  coupon_discount: number;
  line_total_after_coupon: number;
  adjusted: boolean;
  max_reached: boolean;
}

export interface RawQuote {
  items: RawQuoteItem[];
  unavailable_items: { product: string; name: string; reason: "unavailable" | "no_price" | "out_of_stock" }[];
  subtotal: number;
  coupon_eligible_subtotal: number;
  coupon_code: string | null;
  coupon_percent: number | null;
  coupon_error: string | null;
  discount: number;
  coupon_excluded_items: string[];
  coupon_excluded_message: string | null;
  governorate: string | null;
  delivery_fee: number | null;
  delivery_time: string;
  payment: "cash_on_delivery";
  total: number;
  samples: string[];
}

export interface RawPlacedOrder extends RawQuote {
  order_number: string;
  status: string;
}

export interface RawTrackedOrder {
  order_number: string;
  status: "received" | "preparing" | "out_for_delivery" | "delivered" | "cancelled";
  payment: "cash_on_delivery";
  governorate: string | null;
  subtotal: number;
  coupon_code: string | null;
  discount: number;
  delivery_fee: number;
  total: number;
  created_at: string;
  items: { slug: string | null; name: string; quantity: number; line_total: number }[];
  /** true while the order is "received" or "preparing": the customer may still change it */
  editable: boolean;
  edited_at: string | null;
  customer_name: string;
  governorate_id: string | null;
  area: string;
  address: string;
}

export interface RawStrapiError {
  status: number;
  name: string;
  message: string;
  details?: { field?: string; product?: string; reason?: string };
}
