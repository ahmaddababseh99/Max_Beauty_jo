import { revalidateTag } from "next/cache";
import { apiError } from "@/lib/api-response";
import { TAGS } from "@/lib/cache-tags";
import { CheckoutRejected, editOrder, editSchema } from "@/lib/checkout";
import { loadCatalog } from "@/lib/data";
import { mapQuote } from "@/lib/mappers";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { badLocale, requestLocale } from "@/lib/locale-request";
import { MESSAGES } from "@/messages";

// POST /api/orders/edit?locale=en|ar → saves a customer's changes to a placed order (same order number). Strapi checks the
// order number + phone, that the order is still "received" or "preparing", the stock and every price again.
const limiter = createRateLimiter({ limit: 10, windowMs: 10 * 60_000 });

export async function POST(request: Request) {
  const locale = requestLocale(request);
  if (!locale) return badLocale();
  const t = MESSAGES[locale];
  // rate-limit before validation, so a flood of malformed bodies is throttled too
  if (!limiter.hit(clientIp(request.headers))) return apiError(429, t.checkout.tooMany);
  const parsed = editSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const field = String(parsed.error.issues[0]?.path[0] ?? "");
    return apiError(400, t.checkout.fixFields, { field: field || null });
  }
  try {
    const order = await editOrder(parsed.data, locale);
    // stock changed in Strapi without a Publish: refresh the catalogue (stock states) now
    revalidateTag(TAGS.catalog, { expire: 0 });
    const catalog = await loadCatalog(locale);
    return Response.json({ order: { number: order.order_number, status: order.status, quote: mapQuote(order, catalog) } });
  } catch (e) {
    if (e instanceof CheckoutRejected) return apiError(400, e.message, { field: e.field, product: e.product, reason: e.reason });
    console.error("[orders/edit] failed", e);
    return apiError(502, t.checkout.unavailable);
  }
}
