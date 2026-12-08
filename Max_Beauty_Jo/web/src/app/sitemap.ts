import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@/lib/cache-tags";
import { loadCatalog, loadConsultPage, loadHome, loadLearnPage, loadQuiz, loadSeoSettings } from "@/lib/data";
import { absoluteUrl, canonicalUrl } from "@/lib/seo";
import { DEFAULT_LOCALE, LOCALES } from "@/messages";

/**
 * /sitemap.xml: every page that should be in search results, in both languages, each with its other-language
 * version (hreflang) — products (with their photo and last change), categories, brands, concerns, articles,
 * content pages and the main pages. Rebuilt when Strapi publishes (the catalog / site tags) and hourly at most.
 * Not listed: checkout, order tracking, wishlist (noindex), filtered / searched listings (?…, see robots.ts) and
 * pages whose Strapi canonical link points to another page (only original addresses belong in a sitemap).
 * Slugs are the same in both languages, so one path gives both addresses. Limit: 50,000 addresses per file.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("cms");
  cacheTag(TAGS.catalog, TAGS.site);
  const [catalog, quiz, consult, learn, home, settings] = await Promise.all([
    loadCatalog(DEFAULT_LOCALE), loadQuiz(DEFAULT_LOCALE), loadConsultPage(DEFAULT_LOCALE), loadLearnPage(DEFAULT_LOCALE), loadHome(DEFAULT_LOCALE), loadSeoSettings(DEFAULT_LOCALE),
  ]);
  const { pages } = settings;

  const entries: { path: string; canonical?: string | null; lastModified?: string | null; images?: string[] }[] = [
    { path: "/", canonical: home.seo.canonical },
    { path: "/shop", canonical: pages.shop.canonical },
    { path: "/offers", canonical: pages.offers.canonical },
    { path: "/brands", canonical: pages.brands.canonical },
    { path: "/categories", canonical: pages.categories.canonical },
    { path: "/routines", canonical: pages.routines.canonical },
    { path: "/learn", canonical: learn.seo.canonical },
    ...(quiz ? [{ path: "/skin-quiz", canonical: quiz.seo.canonical }] : []),
    ...(consult.title ? [{ path: "/consultation", canonical: consult.seo.canonical }] : []),
    ...catalog.categories.flatMap((c) => [c, ...c.children].map((k) => ({ path: `/categories/${k.slug}`, canonical: k.seo.canonical }))),
    ...catalog.concerns.map((c) => ({ path: `/concerns/${c.slug}`, canonical: c.seo.canonical })),
    ...catalog.brands.map((b) => ({ path: `/brands/${b.slug}`, canonical: b.seo.canonical })),
    ...catalog.articles.map((a) => ({ path: `/learn/${a.slug}`, canonical: a.seo.canonical, lastModified: a.updatedAt ?? a.publishedAt, images: a.cover ? [a.cover.url] : undefined })),
    ...catalog.pages.map((p) => ({ path: `/pages/${p.slug}`, canonical: p.seo.canonical, lastModified: p.updatedAt })),
    ...catalog.products.map((p) => ({ path: `/products/${p.slug}`, canonical: p.canonical, lastModified: p.updatedAt, images: p.image ? [p.image.url] : undefined })),
  ];

  // the main language decides, as the sitemap is built from its content
  const elsewhere = (e: { path: string; canonical?: string | null }) => {
    const c = canonicalUrl(e.canonical);
    return !!c && c !== absoluteUrl(DEFAULT_LOCALE, e.path);
  };
  const seen = new Set<string>();
  return entries
    .filter((e) => !elsewhere(e) && !seen.has(e.path) && !!seen.add(e.path))
    .flatMap((e) => {
      const languages = Object.fromEntries([...LOCALES.map((l) => [l, absoluteUrl(l, e.path)]), ["x-default", absoluteUrl(DEFAULT_LOCALE, e.path)]]);
      return LOCALES.map((l) => ({
        url: absoluteUrl(l, e.path),
        ...(e.lastModified ? { lastModified: e.lastModified } : {}),
        alternates: { languages },
        ...(e.images ? { images: e.images } : {}),
      }));
    });
}
