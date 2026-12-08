"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { serverEnv } from "@/lib/env";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { parseLocale } from "@/lib/locale-request";
import { DEFAULT_LOCALE, MESSAGES } from "@/messages";

export type NewsletterState = { status: "idle" | "ok" | "error"; message?: string };

const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60_000 });
const schema = z.object({ email: z.email().max(254) });

/** Homepage newsletter form → Strapi "Newsletter subscribers" (public create). The form sends its language. */
export async function subscribeNewsletter(_prev: NewsletterState, form: FormData): Promise<NewsletterState> {
  const t = MESSAGES[parseLocale(form.get("locale")) ?? DEFAULT_LOCALE];
  const parsed = schema.safeParse({ email: String(form.get("email") ?? "").trim().toLowerCase() });
  if (!parsed.success) return { status: "error", message: t.newsletter.invalidEmail };

  if (!limiter.hit(clientIp(await headers()))) return { status: "error", message: t.newsletter.tooMany };

  try {
    const res = await fetch(new URL("/api/newsletter-subscribers", serverEnv().STRAPI_URL), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ data: { email: parsed.data.email } }),
    });
    if (res.ok) return { status: "ok" };
    // already subscribed (unique email): answer the same as a new signup, so addresses can't be probed
    if (res.status === 400) {
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (/unique/i.test(body?.error?.message ?? "")) return { status: "ok" };
    }
    console.error(`[newsletter] Strapi responded ${res.status}`);
  } catch (e) {
    console.error("[newsletter] Strapi unreachable", e);
  }
  return { status: "error", message: t.newsletter.failed };
}
