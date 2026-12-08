import { z } from "zod";

// Server-only configuration. Never import this from a client component.
const schema = z.object({
  STRAPI_URL: z.url({ message: "STRAPI_URL must be a full URL, e.g. http://localhost:1337" }),
  REVALIDATE_SECRET: z.string().min(16, "REVALIDATE_SECRET must be at least 16 characters"),
  // sent to Strapi's checkout endpoints as X-Storefront-Key (STOREFRONT_API_SECRET in cms/.env)
  STOREFRONT_API_SECRET: z.string().min(16).optional(),
  // how many reverse proxies in front of Next append to X-Forwarded-For (rate limiting uses the address they saw)
  TRUSTED_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
  // the store's public address (canonical links, hreflang, sitemap, share cards). Required in production.
  SITE_URL: z.url({ protocol: /^https?$/, message: "SITE_URL must be a full http(s) URL, e.g. https://maxbeautyjo.com" }).optional(),
  // Search Console / Bing Webmaster Tools ownership codes (the content="" of their meta tag), optional
  GOOGLE_SITE_VERIFICATION: z.string().trim().min(1).max(200).regex(/^[\w-]+$/).optional(),
  BING_SITE_VERIFICATION: z.string().trim().min(1).max(200).regex(/^[\w-]+$/).optional(),
});

export type ServerEnv = z.infer<typeof schema>;

let cached: ServerEnv | undefined;

export function serverEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = schema.safeParse({
    STRAPI_URL: process.env.STRAPI_URL,
    REVALIDATE_SECRET: process.env.REVALIDATE_SECRET,
    STOREFRONT_API_SECRET: process.env.STOREFRONT_API_SECRET || undefined,
    TRUSTED_PROXY_HOPS: process.env.TRUSTED_PROXY_HOPS || undefined,
    SITE_URL: process.env.SITE_URL || undefined,
    GOOGLE_SITE_VERIFICATION: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    BING_SITE_VERIFICATION: process.env.BING_SITE_VERIFICATION || undefined,
  });
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid web environment (see web/.env.example): ${issues}`);
  }
  cached = parsed.data;
  return cached;
}
