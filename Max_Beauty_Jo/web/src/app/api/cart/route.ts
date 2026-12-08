import { apiError } from "@/lib/api-response";
import { cartSchema, CheckoutRejected, quote } from "@/lib/checkout";
import { loadCatalog } from "@/lib/data";
import { conflictsAmong, mapQuote } from "@/lib/mappers";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { badLocale, requestLocale } from "@/lib/locale-request";
import { MESSAGES } from "@/messages";

// POST /api/cart?locale=en|ar → Strapi's server-side quote for the cart (prices, coupon, delivery fee, stock caps)
// plus what the drawer and checkout show next to it: card data and ingredient conflicts.
// With `edit` it quotes changes to a placed order (Strapi checks number + phone and that it is still editable).
const limiter = createRateLimiter({ limit: 120, windowMs: 60_000 });

export async function POST(request: Request) {
  const locale = requestLocale(request);
  if (!locale) return badLocale();
  const t = MESSAGES[locale];
  if (!limiter.hit(clientIp(request.headers))) return apiError(429, t.checkout.tooMany);
  const parsed = cartSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError(400, t.checkout.badRequest);
  const input = parsed.data;
  const catalog = await loadCatalog(locale);
  if (!input.items.length) return Response.json({ quote: null, conflicts: [] });
  try {
    const q = mapQuote(await quote(input, locale), catalog);
    return Response.json({ quote: q, conflicts: conflictsAmong(q.lines.map((l) => l.slug), catalog) });
  } catch (e) {
    if (e instanceof CheckoutRejected) return apiError(400, e.message, { field: e.field, product: e.product, reason: e.reason });
    console.error("[cart] quote failed", e);
    return apiError(502, t.checkout.unavailable);
  }
}
