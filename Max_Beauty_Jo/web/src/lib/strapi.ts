import { createHash } from "node:crypto";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS, type CacheTag } from "./cache-tags";
import { serverEnv } from "./env";
import type { Locale } from "@/messages";
import type { RawCatalog, RawProduct, RawSite } from "./strapi-types";

// Typed client for the Strapi storefront endpoints (server only). Every read is for one language (?locale=en|ar);
// both languages share the cache tags, so a Publish in either refreshes both.
// Responses are cached with "use cache" (Cache Components) and tagged; a Publish in Strapi
// calls /api/revalidate, which expires the tag so the next request reads fresh content.

export class StrapiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly path: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "StrapiError";
  }
}

/** Cached read. A 404 is a normal answer here (unknown slug): it resolves to null instead of throwing,
 *  and is cached under the same tags, so publishing that slug later expires it. */
async function read<T>(path: string, tags: CacheTag[]): Promise<T | null> {
  "use cache";
  cacheLife("cms");
  cacheTag(...tags);
  const url = new URL(`/api${path}`, serverEnv().STRAPI_URL);
  let res: Response;
  try {
    res = await fetch(url);
  } catch (cause) {
    throw new StrapiError(`Strapi is unreachable at ${url.origin}`, 503, path, { cause });
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new StrapiError(`Strapi responded ${res.status} for ${path}`, res.status, path);
  const body = (await res.json()) as { data: T };
  return body.data;
}

async function get<T>(path: string, tags: CacheTag[]): Promise<T> {
  const data = await read<T>(path, tags);
  if (data === null) throw new StrapiError(`Strapi responded 404 for ${path}`, 404, path);
  return data;
}

/** Global (header, menus, footer, announcements), homepage sections, quiz, consultation and learn pages. */
export function getSite(locale: Locale): Promise<RawSite> {
  return get<RawSite>(`/storefront/site?locale=${locale}`, [TAGS.site]);
}

/** Products, categories tree, taxonomies, bundles, articles, pages, governorates, store settings. */
export function getCatalog(locale: Locale): Promise<RawCatalog> {
  return get<RawCatalog>(`/storefront/catalog?locale=${locale}`, [TAGS.catalog]);
}

/** A fingerprint of the cached catalogue, in its own tiny cache entry with the catalogue's tag and lifetime, so a Publish
 *  (revalidateTag) replaces both. data.ts maps the catalogue once per language and only maps it again when this changes.
 *  Made from the content, not the time: pages rebuilding at the same moment after a Publish all get the same stamp
 *  (a time-based one made them disagree and broke their background rebuild). Reading it also gives any surrounding
 *  "use cache" scope the catalogue's tag and lifetime. */
export async function getCatalogStamp(locale: Locale): Promise<string> {
  "use cache";
  cacheLife("cms");
  cacheTag(TAGS.catalog);
  const catalog = await getCatalog(locale);
  return `${locale}:${createHash("sha1").update(JSON.stringify(catalog)).digest("base64url")}`;
}

/** One published product with its page-only fields, or null when it doesn't exist or isn't published. */
export function getProduct(slug: string, locale: Locale): Promise<RawProduct | null> {
  return read<RawProduct>(`/storefront/products/${encodeURIComponent(slug)}?locale=${locale}`, [TAGS.catalog]);
}

/** Exactly the related products picked in Strapi for this product, in order. Empty when none or unknown. */
export async function getRelated(slug: string, locale: Locale): Promise<RawProduct[]> {
  return (await read<RawProduct[]>(`/storefront/products/${encodeURIComponent(slug)}/related?locale=${locale}`, [TAGS.catalog])) ?? [];
}
