// Cache tags for Strapi data. Every Strapi read is cached under one of these,
// and the Strapi webhook (POST /api/revalidate) expires them on Publish.
export const TAGS = {
  site: "strapi:site",
  catalog: "strapi:catalog",
} as const;

export type CacheTag = (typeof TAGS)[keyof typeof TAGS];
