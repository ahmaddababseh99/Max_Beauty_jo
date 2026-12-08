import { apiError } from "@/lib/api-response";
import { trackOrder, trackSchema } from "@/lib/checkout";
import { mapTrackedOrder } from "@/lib/mappers";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { badLocale, requestLocale } from "@/lib/locale-request";
import { MESSAGES } from "@/messages";

// GET /api/track?number=NA-12345&phone=07XXXXXXXX&locale=en|ar → order status (no accounts: number + phone).
const limiter = createRateLimiter({ limit: 20, windowMs: 10 * 60_000 });

export async function GET(request: Request) {
  const locale = requestLocale(request);
  if (!locale) return badLocale();
  const t = MESSAGES[locale];
  // rate-limit before validation, so order-number guessing is throttled regardless of input shape
  if (!limiter.hit(clientIp(request.headers))) return apiError(429, t.checkout.tooMany);
  const url = new URL(request.url);
  const parsed = trackSchema.safeParse({ number: url.searchParams.get("number") ?? "", phone: url.searchParams.get("phone") ?? "" });
  if (!parsed.success) return apiError(400, t.track.invalid);
  try {
    const order = await trackOrder(parsed.data.number, parsed.data.phone, locale);
    if (!order) return apiError(404, t.track.notFound);
    return Response.json({ order: mapTrackedOrder(order) });
  } catch (e) {
    console.error("[track] failed", e);
    return apiError(502, t.checkout.unavailable);
  }
}
