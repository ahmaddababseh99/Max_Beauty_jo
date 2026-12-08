import { z } from "zod";

// Shop filters live in the URL (CLAUDE.md §9): concern, skin, type, ingredient, brand, max,
// fragrance_free, men, offers, q, sort (popular | price_asc | price_desc | discount), page, and cat (one category slug:
// only brand pages read it, for their sections; other listings ignore it).
// Multi-value filters are comma separated (?concern=acne,dry); repeated keys are accepted too.
// Shared by server components and client components: no server-only imports here.

// "discount" (biggest discount first) is offered on /offers only
export const SORTS = ["popular", "price_asc", "price_desc", "discount"] as const;
export type Sort = (typeof SORTS)[number];
export const LIST_KEYS = ["concern", "skin", "type", "ingredient", "brand"] as const;
export type ListKey = (typeof LIST_KEYS)[number];
export const FLAG_KEYS = ["fragrance_free", "men", "offers"] as const;
export type FlagKey = (typeof FLAG_KEYS)[number];

export interface ShopFilters {
  concern: string[];
  skin: string[];
  type: string[];
  ingredient: string[];
  brand: string[];
  fragrance_free: boolean;
  men: boolean;
  offers: boolean;
  max: number | null;
  q: string;
  sort: Sort;
  page: number;
  /** brand pages: the section (category slug) picked in the brand's section chips; "" = all */
  cat: string;
}

export type SearchParamsRecord = Record<string, string | string[] | undefined>;

export const emptyFilters = (): ShopFilters => ({
  concern: [], skin: [], type: [], ingredient: [], brand: [],
  fragrance_free: false, men: false, offers: false, max: null, q: "", sort: "popular", page: 1, cat: "",
});

const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/);
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const list = (v: string | string[] | undefined) =>
  [...new Set((Array.isArray(v) ? v : v ? [v] : []).flatMap((x) => x.split(",")).map((x) => x.trim().toLowerCase()))]
    .filter((x) => slug.safeParse(x).success)
    .slice(0, 30);
const flag = (v: string | string[] | undefined) => ["1", "true", "yes"].includes((first(v) ?? "").toLowerCase());

/** Untrusted query string → valid filters. Unknown or malformed values are ignored, never an error. */
export function parseFilters(sp: SearchParamsRecord): ShopFilters {
  const f = emptyFilters();
  for (const k of LIST_KEYS) f[k] = list(sp[k]);
  for (const k of FLAG_KEYS) f[k] = flag(sp[k]);
  const max = Number(first(sp.max));
  f.max = Number.isFinite(max) && max > 0 ? Math.min(Math.round(max), 100000) : null;
  f.q = (first(sp.q) ?? "").trim().slice(0, 80);
  const sort = first(sp.sort);
  f.sort = (SORTS as readonly string[]).includes(sort ?? "") ? (sort as Sort) : "popular";
  const page = Number(first(sp.page));
  f.page = Number.isInteger(page) && page > 1 ? Math.min(page, 10000) : 1;
  const cat = (first(sp.cat) ?? "").trim().toLowerCase();
  f.cat = slug.safeParse(cat).success ? cat : "";
  return f;
}

/** Filters → query string (without "?"). Defaults are left out so URLs stay short. */
export function toQuery(f: ShopFilters): string {
  const q = new URLSearchParams();
  for (const k of LIST_KEYS) if (f[k].length) q.set(k, f[k].join(","));
  if (f.max !== null) q.set("max", String(f.max));
  for (const k of FLAG_KEYS) if (f[k]) q.set(k, "1");
  if (f.q) q.set("q", f.q);
  if (f.cat) q.set("cat", f.cat);
  if (f.sort !== "popular") q.set("sort", f.sort);
  if (f.page > 1) q.set("page", String(f.page));
  return q.toString();
}

export const hrefWith = (path: string, f: ShopFilters) => {
  const q = toQuery(f);
  return q ? `${path}?${q}` : path;
};
