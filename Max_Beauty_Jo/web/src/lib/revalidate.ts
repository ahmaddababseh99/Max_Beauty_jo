import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { TAGS, type CacheTag } from "./cache-tags";

// Logic for the Strapi → storefront webhook. The route handler stays thin and calls these.

/** Constant-time check of "Authorization: Bearer <secret>". */
export function isAuthorized(header: string | null, secret: string): boolean {
  if (!header || !secret) return false;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) return false;
  const a = createHash("sha256").update(match[1]).digest();
  const b = createHash("sha256").update(secret).digest();
  return timingSafeEqual(a, b);
}

// Strapi webhook body: { event, createdAt, model?, uid?, entry? }. Only what we need is checked.
export const webhookPayloadSchema = z.looseObject({
  event: z.string().min(1).max(64),
  model: z.string().max(128).optional(),
  uid: z.string().max(256).optional(),
});
export type WebhookPayload = z.infer<typeof webhookPayloadSchema>;

// Single types served by /storefront/site.
const SITE_MODELS = new Set(["global", "homepage", "quiz", "consult-page", "learn-page", "seo-setting"]);
// Content the storefront never reads: changes here need no refresh.
const PRIVATE_MODELS = new Set([
  "order", "customer", "coupon", "consultation-request", "newsletter-subscriber", "subscription", "review",
]);

/** Which cached data a Strapi event makes stale. */
export function tagsFor(payload: WebhookPayload): CacheTag[] {
  if (payload.event.startsWith("media.")) return [TAGS.site, TAGS.catalog];
  const model = payload.model;
  if (!model) return [TAGS.site, TAGS.catalog];
  if (SITE_MODELS.has(model)) return [TAGS.site];
  if (PRIVATE_MODELS.has(model)) return [];
  // Everything else (products, categories, brands, governorates, store settings, …) is in /storefront/catalog.
  return [TAGS.catalog];
}
