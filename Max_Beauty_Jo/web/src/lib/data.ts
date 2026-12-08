import { cache } from "react";
import type { Locale } from "@/messages";
import { serverEnv } from "./env";
import { mapCatalog, mapConsultPage, mapHomeSections, mapHomeSeo, mapLearnPage, mapQuiz, mapProductDetail, mapSeoSettings, mapSiteChrome, type CatalogVM, type ProductDetailVM, type ProductVM, type SiteChrome } from "./mappers";
import { getCatalog, getCatalogStamp, getProduct, getRelated, getSite } from "./strapi";
import type { RawCatalog } from "./strapi-types";

// Server-side loaders: Strapi calls (cached + tagged in strapi.ts) mapped to view models, per language.
// React cache() maps each response once per request.

/*
 * Development: the catalogue (4,000+ products) is the same for every page until a Publish in Strapi, so it is read and
 * mapped once per language and shared by every request, instead of on each one (2026-12-07: that work, and in development each
 * request keeping its own ~7 MB copy alive, made the local site slow down over time). Every request still reads
 * getCatalogStamp(), a tiny cache entry with the catalogue's tag and lifetime holding a fingerprint of its content: when a
 * Publish changes the catalogue the stamp changes and the next request maps the new one, and a surrounding "use cache"
 * scope still gets the catalogue's tag. Shared copies are found by their stamp only (never by age or by what another
 * request did), so the two render passes of a prerender always make the same cache reads; the 3 newest per language
 * are kept, for renders that began just before a Publish. Shared by every request, so nothing may change it: frozen in
 * development.
 */
interface CatalogEntry {
  raw: RawCatalog;
  vm: CatalogVM;
}
const shared = new Map<string, CatalogEntry>();
const KEEP = 3;

const catalogEntry = cache(async (locale: Locale): Promise<CatalogEntry> => {
  // Production reads and maps per request, as before, until the shared copy is tested there: a page's background
  // rebuild after a Publish renders twice and must make the same cache reads both times (a first, time-based stamp
  // broke that in a production test on 2026-12-07; the content stamp has not been tested in production yet).
  if (process.env.NODE_ENV !== "development") {
    const raw = await getCatalog(locale);
    return { raw, vm: mapCatalog(raw, serverEnv().STRAPI_URL) };
  }
  const stamp = await getCatalogStamp(locale);
  const hit = shared.get(stamp);
  if (hit) return hit;
  const raw = await getCatalog(locale);
  const entry: CatalogEntry = { raw, vm: mapCatalog(raw, serverEnv().STRAPI_URL) };
  if (process.env.NODE_ENV === "development") {
    deepFreeze(entry.raw);
    deepFreeze(entry.vm);
  }
  shared.set(stamp, entry);
  const mine = [...shared.keys()].filter((k) => k.startsWith(`${locale}:`));
  for (const old of mine.slice(0, -KEEP)) shared.delete(old);
  return entry;
});

function deepFreeze(o: unknown) {
  if (!o || typeof o !== "object" || Object.isFrozen(o)) return;
  Object.freeze(o);
  for (const v of Object.values(o)) deepFreeze(v);
}

export const loadChrome = cache(async (locale: Locale): Promise<SiteChrome> => {
  const [site, { raw }] = await Promise.all([getSite(locale), catalogEntry(locale)]);
  return mapSiteChrome(site, raw, serverEnv().STRAPI_URL);
});

export const loadCatalog = cache(async (locale: Locale): Promise<CatalogVM> => (await catalogEntry(locale)).vm);

export const loadProduct = cache(async (slug: string, locale: Locale): Promise<ProductDetailVM | null> => {
  const [raw, catalog] = await Promise.all([getProduct(slug, locale), loadCatalog(locale)]);
  return raw ? mapProductDetail(raw, catalog, serverEnv().STRAPI_URL) : null;
});

/** Exactly the products picked in Strapi, in the admin's order (no automatic fill-in). */
export const loadRelated = cache(async (slug: string, locale: Locale): Promise<ProductVM[]> => {
  const [related, catalog] = await Promise.all([getRelated(slug, locale), loadCatalog(locale)]);
  const by = new Map(catalog.products.map((p) => [p.slug, p]));
  return related.map((r) => by.get(r.slug)).filter((p): p is ProductVM => !!p);
});

export const loadHome = cache(async (locale: Locale) => {
  const site = await getSite(locale);
  return {
    sections: mapHomeSections(site, serverEnv().STRAPI_URL),
    seo: mapHomeSeo(site, serverEnv().STRAPI_URL),
  };
});

export const loadQuiz = cache(async (locale: Locale) => mapQuiz(await getSite(locale), await loadCatalog(locale), serverEnv().STRAPI_URL));
export const loadLearnPage = cache(async (locale: Locale) => mapLearnPage(await getSite(locale), serverEnv().STRAPI_URL));
export const loadConsultPage = cache(async (locale: Locale) => mapConsultPage(await getSite(locale), serverEnv().STRAPI_URL));
/** Strapi "SEO settings" (search titles / descriptions of the store pages and the automatic patterns) */
export const loadSeoSettings = cache(async (locale: Locale) => mapSeoSettings(await getSite(locale), serverEnv().STRAPI_URL));
