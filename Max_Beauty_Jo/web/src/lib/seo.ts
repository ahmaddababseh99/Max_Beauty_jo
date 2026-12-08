import type { Metadata } from "next";
import { DEFAULT_LOCALE, LOCALES, MESSAGES, type Locale } from "@/messages";
import { serverEnv } from "./env";
import { localePath } from "./locale";
import type { ArticleVM, ImageVM, ProductDetailVM, SiteChrome } from "./mappers";

// Search engines and share cards (server only: reads the environment).
// Every indexable page builds its metadata with pageMetadata(): its title (the layout adds " · site name"), a
// description of at most ~160 characters, the canonical address, the same page in the other language (hreflang),
// and the Open Graph / X card. Structured data (schema.org JSON-LD) is built here and rendered by components/JsonLd.

/** Open Graph language codes (Facebook's list) */
const OG_LOCALE: Record<Locale, string> = { ar: "ar_AR", en: "en_US" };

/** The store's public origin, e.g. "https://maxbeautyjo.com" (no trailing slash). */
export function siteUrl(): string {
  const env = serverEnv();
  if (env.SITE_URL) return new URL(env.SITE_URL).origin;
  // hosted on Vercel without SITE_URL: its production domain
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SITE_URL is required in production: canonical links and the sitemap need the store's address (see web/.env.example)");
  }
  return `http://localhost:${process.env.PORT || 3000}`;
}

/** A path ("/shop") in a language → its full address: https://…/shop (Arabic) or https://…/en/shop (English). */
export function absoluteUrl(locale: Locale, path: string): string {
  return `${siteUrl()}${localePath(locale, path)}`;
}

/** The page's own address and the same page in each language; x-default (other languages) is the Arabic one. */
export function alternatesFor(locale: Locale, path: string): NonNullable<Metadata["alternates"]> {
  const languages: Record<string, string> = {};
  for (const l of LOCALES) languages[l] = absoluteUrl(l, path);
  languages["x-default"] = absoluteUrl(DEFAULT_LOCALE, path);
  return { canonical: absoluteUrl(locale, path), languages };
}

/**
 * Strapi's canonical link as a full address: a path on the site gets the domain ("/en/products/x" →
 * "https://…/en/products/x", a trailing "/" dropped); a full http(s) address stays as it is. Null when empty or
 * not a valid link (the page then uses its own address).
 */
export function canonicalUrl(value: string | null | undefined): string | null {
  const v = (value ?? "").trim();
  if (/^https?:\/\/\S+$/i.test(v)) return v;
  if (!/^\/(?!\/)\S*$/.test(v)) return null;
  return `${siteUrl()}${v.length > 1 ? v.replace(/\/+$/, "") : v}`;
}

/** One line of plain text of at most `max` characters, cut at a word and ended with "…" when it was longer. */
export function clip(value: string | null | undefined, max = 160): string | undefined {
  const t = (value ?? "").replace(/\s+/g, " ").trim();
  if (!t) return undefined;
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s،,.;:؛–-]+$/, "")}…`;
}

/** Sentences joined with spaces, empty ones left out. */
export const sentences = (...parts: (string | null | undefined)[]) =>
  parts.map((p) => (p ?? "").trim()).filter(Boolean).join(" ");

/**
 * Fills a pattern from Strapi SEO settings: "{name}[ من {brand}]" → "كريم مرطب من CeraVe". A [ … ] part is dropped
 * when a variable in it is empty; unknown variables are empty. Values are inserted as they are (never re-read as
 * a pattern), and spaces before punctuation left by a dropped part are removed.
 */
export function fillTemplate(pattern: string, vars: Record<string, string | number | null | undefined>, max = Infinity): string {
  const value = (k: string) => (vars[k] == null ? "" : String(vars[k]).trim());
  const render = (p: string) => p
    .replace(/\[([^[\]]*)\]/g, "$1")
    .replace(/\{(\w+)\}/g, (_, k: string) => value(k))
    .replace(/\s+/g, " ")
    .replace(/\s+([،,.:;؛])/g, "$1")
    .trim();
  // the [ … ] parts whose variables all have a value stay (still marked, so they can be dropped below)
  let kept = pattern.replace(/\[([^[\]]*)\]/g, (whole, part: string) => ([...part.matchAll(/\{(\w+)\}/g)].some((m) => !value(m[1])) ? "" : whole));
  let out = render(kept);
  // too long (a long product name, many categories): drop the optional parts, the last one first, until it fits,
  // so the text ends on a whole sentence instead of being cut
  while (out.length > max && /\[[^[\]]*\]/.test(kept)) {
    kept = kept.replace(/\[[^[\]]*\](?=[^[]*$)/, "");
    out = render(kept);
  }
  return out;
}

/** A pattern filled (optional parts dropped while it is over `max` characters, the description limit by default),
 *  or null when there is no pattern or it comes out empty. */
export const fromPattern = (pattern: string | null | undefined, vars: Record<string, string | number | null | undefined>, max = 160) =>
  (pattern ? fillTemplate(pattern, vars, max) : "") || null;

/**
 * A short description (under ~110 characters) gets the delivery sentence: Strapi SEO settings → delivery sentence
 * ("توصيل داخل الأردن[ {delivery}] والدفع عند الاستلام."), else the built-in one.
 */
export function withShipping(locale: Locale, description: string | null | undefined, delivery: string, pattern?: string | null): string {
  const d = (description ?? "").trim();
  if (d.length >= 110) return d;
  return sentences(d, fromPattern(pattern, { delivery }) ?? MESSAGES[locale].seo.shipping(delivery));
}

/** Names joined for a sentence ("أ، ب، ج"), the first `max` only. */
export const listOf = (locale: Locale, names: (string | null | undefined)[], max = 3) =>
  [...new Set(names.filter((n): n is string => !!n))].slice(0, max).join(MESSAGES[locale].common.sep);

/** The names that occur most often, most first (e.g. a category's brands). */
export function mostCommon(names: (string | null | undefined)[], max = 3): string[] {
  const count = new Map<string, number>();
  for (const n of names) if (n) count.set(n, (count.get(n) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([n]) => n);
}

/** Plain text of Strapi rich text (blocks), for a description. */
export function blocksText(blocks: unknown, max = 400): string {
  let out = "";
  const walk = (node: unknown) => {
    if (out.length > max || !node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(walk);
    const n = node as { text?: unknown; children?: unknown };
    if (typeof n.text === "string") out += n.text;
    if (n.children) {
      walk(n.children);
      out += " ";
    }
  };
  walk(blocks);
  return out.replace(/\s+/g, " ").trim();
}

/** The brand when the product's name doesn't already say it (most English names start with it), else null. */
export const extraBrand = (name: string, brand: string | null) => (brand && !name.toLowerCase().includes(brand.toLowerCase()) ? brand : null);

/** "Name من Brand" / "Brand Name", unless the name already says the brand. */
export function productTitle(locale: Locale, name: string, brand: string | null): string {
  const b = extraBrand(name, brand);
  return b ? MESSAGES[locale].seo.productTitle(name, b) : name;
}

/** The share card's picture when the page has none: Strapi's Global → SEO → share image, else the generated card. */
function shareImage(chrome: SiteChrome, alt: string) {
  const img = chrome.seo.image;
  return img
    ? { url: img.url, width: img.width, height: img.height, alt: img.alt || alt }
    : { url: `${siteUrl()}/share.png`, width: 1200, height: 630, alt };
}

export interface PageSeo {
  locale: Locale;
  /** the page's path without the language, e.g. "/shop" or "/products/x" */
  path: string;
  chrome: SiteChrome;
  /** without the site name: the layout's template adds " · MaxBeautyjo" */
  title: string;
  description?: string | null;
  /** the title already has the site name (the homepage): no template */
  absoluteTitle?: boolean;
  /** the page's own picture (product photo, article cover, Strapi share image) */
  image?: ImageVM | null;
  /** Strapi SEO → canonical link (filled in automatically with the page's own address). Another page's address
   *  makes that page the canonical one, without the hreflang pair (which only canonical pages may carry). */
  canonical?: string | null;
  article?: { publishedTime: string | null; modifiedTime: string | null; section: string | null };
}

/** Title, description, canonical + hreflang, Open Graph and the X card of an indexable page. */
export function pageMetadata(o: PageSeo): Metadata {
  const description = clip(o.description);
  const self = absoluteUrl(o.locale, o.path);
  const url = canonicalUrl(o.canonical) ?? self;
  const own = o.image ? { url: o.image.url, width: o.image.width, height: o.image.height, alt: o.image.alt || o.title } : null;
  const image = own ?? shareImage(o.chrome, o.chrome.siteName);
  const common = {
    url,
    siteName: o.chrome.siteName,
    locale: OG_LOCALE[o.locale],
    alternateLocale: LOCALES.filter((l) => l !== o.locale).map((l) => OG_LOCALE[l]),
    title: o.title,
    description,
    images: [image],
  };
  // a title that already names the store (the homepage's, or one typed in Strapi) gets no " · MaxBeautyjo"
  const absolute = o.absoluteTitle || o.title.toLowerCase().includes(o.chrome.siteName.toLowerCase());
  return {
    title: absolute ? { absolute: o.title } : o.title,
    description,
    alternates: url === self ? alternatesFor(o.locale, o.path) : { canonical: url },
    // big image previews and full snippets in Google (Discover needs max-image-preview:large). Only here, not in the
    // layout: a 404 (Next adds "noindex") or a noindex page (checkout, tracking, wishlist) must not also say "index".
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
    openGraph: o.article
      ? {
          ...common,
          type: "article",
          publishedTime: o.article.publishedTime ?? undefined,
          modifiedTime: o.article.modifiedTime ?? undefined,
          section: o.article.section ?? undefined,
        }
      : { ...common, type: "website" },
    twitter: { card: "summary_large_image", title: o.title, description, images: [{ url: image.url, alt: image.alt }] },
  };
}

// ───────────────────────────── structured data (schema.org) ─────────────────────────────

type Ld = Record<string, unknown>;

const orgId = () => `${siteUrl()}/#organization`;

/** The store as an organisation (logo, name, social profiles from SEO settings) and the website with its product
 *  search: on the homepage. */
export function storeLd(locale: Locale, chrome: SiteChrome, socialLinks: string[] = []): Ld[] {
  const home = absoluteUrl(locale, "/");
  const names = [chrome.siteName, chrome.siteNameEn].filter((n, i, a): n is string => !!n && a.indexOf(n) === i);
  return [
    {
      "@context": "https://schema.org",
      "@type": "OnlineStore",
      "@id": orgId(),
      name: names[0],
      ...(names[1] ? { alternateName: names[1] } : {}),
      url: absoluteUrl(DEFAULT_LOCALE, "/"),
      ...(chrome.logo ? { logo: { "@type": "ImageObject", url: chrome.logo.url, width: chrome.logo.width, height: chrome.logo.height } } : {}),
      ...(chrome.seo.description ? { description: chrome.seo.description } : {}),
      ...(socialLinks.length ? { sameAs: socialLinks } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${home}#website`,
      url: home,
      name: names[0],
      ...(names[1] ? { alternateName: names[1] } : {}),
      inLanguage: locale,
      publisher: { "@id": orgId() },
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${absoluteUrl(locale, "/shop")}?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

/** The visible breadcrumb as a BreadcrumbList; the last step (the page itself) has no link. */
export function breadcrumbLd(locale: Locale, items: { label: string; href?: string }[]): Ld {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      ...(c.href && i < items.length - 1 ? { item: absoluteUrl(locale, c.href) } : {}),
    })),
  };
}

const AVAILABILITY = { in: "https://schema.org/InStock", low: "https://schema.org/LimitedAvailability", out: "https://schema.org/OutOfStock" } as const;

/** A product with its price and stock. Only for priced products: Google needs an offer (a price), never invented. */
export function productLd(locale: Locale, p: ProductDetailVM, siteName: string, description: string | undefined): Ld | null {
  if (!p.priced) return null;
  const url = absoluteUrl(locale, `/products/${p.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: p.name,
    url,
    ...(p.images.length ? { image: p.images.map((i) => i.url) } : {}),
    ...(description ? { description } : {}),
    ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
    ...(p.typeName ? { category: p.typeName } : {}),
    ...(p.size ? { size: p.size } : {}),
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "JOD",
      price: p.finalPrice.toFixed(2),
      availability: AVAILABILITY[p.stock],
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", "@id": orgId(), name: siteName },
    },
  };
}

/** An article's last change, never before its publication (Strapi stamps publishedAt a few ms after updatedAt). */
export function modifiedAt(a: Pick<ArticleVM, "publishedAt" | "updatedAt">): string | null {
  const dates = [a.publishedAt, a.updatedAt].filter((d): d is string => !!d && !Number.isNaN(Date.parse(d)));
  return dates.sort((x, y) => Date.parse(y) - Date.parse(x))[0] ?? null;
}

/** An article from Learn, published by the store. */
export function articleLd(locale: Locale, a: ArticleVM, chrome: SiteChrome, description: string | undefined): Ld {
  const url = absoluteUrl(locale, `/learn/${a.slug}`);
  const image = a.cover ?? a.seo.image;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    mainEntityOfPage: url,
    headline: a.title.length > 110 ? `${a.title.slice(0, 109)}…` : a.title,
    ...(description ? { description } : {}),
    ...(image ? { image: [image.url] } : {}),
    ...(a.publishedAt ? { datePublished: a.publishedAt } : {}),
    ...(modifiedAt(a) ? { dateModified: modifiedAt(a) } : {}),
    ...(a.tag ? { articleSection: a.tag } : {}),
    inLanguage: locale,
    author: { "@type": "Organization", name: chrome.siteName, url: absoluteUrl(locale, "/") },
    publisher: {
      "@type": "Organization",
      "@id": orgId(),
      name: chrome.siteName,
      ...(chrome.logo ? { logo: { "@type": "ImageObject", url: chrome.logo.url } } : {}),
    },
  };
}
