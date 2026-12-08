import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { PHONE_RE } from "@/lib/checkout";
import { serverEnv } from "@/lib/env";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { badLocale, requestLocale } from "@/lib/locale-request";
import { MESSAGES } from "@/messages";

// POST /api/consultation?locale=en|ar (multipart) → Strapi "Consultation requests" (+ optional skin photo in the media library).
const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60_000 });
const MAX_PHOTO = 5 * 1024 * 1024;
const schema = z.object({
  name: z.string().trim().min(1).max(80),
  phone: z.string().transform((v) => v.replace(/\s/g, "")).pipe(z.string().regex(PHONE_RE)),
  concern: z.string().trim().max(120).optional().default(""),
  channel: z.enum(["whatsapp", "call"]).default("whatsapp"),
  message: z.string().trim().max(2000).optional().default(""),
});

/** JPEG / PNG / WebP by their first bytes; the browser's declared type is not trusted. */
async function sniff(file: File): Promise<string | null> {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x)) return "image/png";
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function POST(request: Request) {
  const locale = requestLocale(request);
  if (!locale) return badLocale();
  const t = MESSAGES[locale];
  if (!limiter.hit(clientIp(request.headers))) return apiError(429, t.checkout.tooMany);
  const form = await request.formData().catch(() => null);
  if (!form) return apiError(400, t.checkout.badRequest);
  const parsed = schema.safeParse(Object.fromEntries(["name", "phone", "concern", "channel", "message"].map((k) => [k, form.get(k) ?? undefined])));
  if (!parsed.success) {
    const field = String(parsed.error.issues[0]?.path[0] ?? "");
    return apiError(400, field === "phone" ? t.consult.errors.phone : field === "name" ? t.consult.errors.name : t.checkout.badRequest, { field });
  }
  const photo = form.get("photo");
  const out = new FormData();
  for (const [k, v] of Object.entries(parsed.data)) out.set(k, v);
  if (photo instanceof File && photo.size > 0) {
    if (photo.size > MAX_PHOTO) return apiError(400, t.consult.errors.photoSize, { field: "photo" });
    const type = await sniff(photo);
    if (!type) return apiError(400, t.consult.errors.photoType, { field: "photo" });
    out.set("photo", new Blob([await photo.arrayBuffer()], { type }), `photo.${type.split("/")[1]}`);
  }
  try {
    const { STRAPI_URL, STOREFRONT_API_SECRET } = serverEnv();
    const res = await fetch(new URL(`/api/consultation/submit?locale=${locale}`, STRAPI_URL), {
      method: "POST",
      body: out,
      headers: STOREFRONT_API_SECRET ? { "x-storefront-key": STOREFRONT_API_SECRET } : {},
    });
    const j = (await res.json().catch(() => null)) as { error?: { message: string; details?: { field?: string } } } | null;
    if (res.status === 400 && j?.error) return apiError(400, j.error.message, { field: j.error.details?.field ?? null });
    if (!res.ok) throw new Error(`Strapi responded ${res.status}`);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("[consultation] failed", e);
    return apiError(502, t.checkout.unavailable);
  }
}
