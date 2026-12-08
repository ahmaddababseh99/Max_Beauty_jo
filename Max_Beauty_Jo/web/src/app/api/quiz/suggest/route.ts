import { apiError } from "@/lib/api-response";
import { loadCatalog } from "@/lib/data";
import { toCard } from "@/lib/mappers";
import { answersSchema } from "@/lib/quiz-input";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { suggestProducts } from "@/lib/routine";
import { badLocale, requestLocale } from "@/lib/locale-request";
import { MESSAGES } from "@/messages";

// POST /api/quiz/suggest?locale=en|ar { answers } → the 3 products shown under the quiz's answers while it is taken
// (the answers so far).
// One call per answer picked, so the limit is higher than /api/quiz's.
const limiter = createRateLimiter({ limit: 120, windowMs: 60_000 });

export async function POST(request: Request) {
  const locale = requestLocale(request);
  if (!locale) return badLocale();
  const t = MESSAGES[locale];
  if (!limiter.hit(clientIp(request.headers))) return apiError(429, t.checkout.tooMany);
  const parsed = answersSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError(400, t.checkout.badRequest);
  const catalog = await loadCatalog(locale);
  const products = suggestProducts(catalog, parsed.data.answers);
  return Response.json({ products: products.map(toCard) });
}
