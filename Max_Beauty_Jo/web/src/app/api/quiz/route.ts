import { apiError } from "@/lib/api-response";
import { loadCatalog } from "@/lib/data";
import { conflictsAmong, toCard } from "@/lib/mappers";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { buildRoutine, concernProducts, routinePrice } from "@/lib/routine";
import { badLocale, requestLocale } from "@/lib/locale-request";
import { MESSAGES } from "@/messages";
import { answersSchema as schema } from "@/lib/quiz-input";

// POST /api/quiz?locale=en|ar { answers } → the morning + evening routine built from the published catalogue, and
// every product for the customer's concern (best fit first) to choose from.
const limiter = createRateLimiter({ limit: 60, windowMs: 60_000 });

export async function POST(request: Request) {
  const locale = requestLocale(request);
  if (!locale) return badLocale();
  const t = MESSAGES[locale];
  if (!limiter.hit(clientIp(request.headers))) return apiError(429, t.checkout.tooMany);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError(400, t.checkout.badRequest);
  const catalog = await loadCatalog(locale);
  const r = buildRoutine(catalog, parsed.data.answers);
  const concern = catalog.concerns.find((c) => c.slug === parsed.data.answers.concern);
  const step = ({ step, product }: (typeof r.am)[number]) => ({ step, product: toCard(product) });
  return Response.json({
    am: r.am.map(step),
    pm: r.pm.map(step),
    slugs: r.slugs,
    conflicts: conflictsAmong(r.slugs, catalog),
    price: routinePrice(catalog, r.slugs),
    goal: concern?.shortLabel ?? null,
    matches: concernProducts(catalog, parsed.data.answers).map(toCard),
  });
}
