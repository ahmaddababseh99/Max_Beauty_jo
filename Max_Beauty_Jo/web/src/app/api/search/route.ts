import { z } from "zod";
import { runShop } from "@/lib/catalog";
import { loadCatalog } from "@/lib/data";
import { money } from "@/lib/format";
import { badLocale, requestLocale } from "@/lib/locale-request";
import { MESSAGES } from "@/messages";
import { emptyFilters } from "@/lib/shop-params";

// GET /api/search?q=…&locale=en|ar → header suggestions: the top 5 matches and the total count.
const query = z.string().trim().min(1).max(80);

export async function GET(request: Request) {
  const locale = requestLocale(request);
  if (!locale) return badLocale();
  const parsed = query.safeParse(new URL(request.url).searchParams.get("q") ?? "");
  if (!parsed.success) return Response.json({ error: { status: 400, message: "q is required (1–80 characters)" } }, { status: 400 });
  const catalog = await loadCatalog(locale);
  const r = runShop(catalog, { ...emptyFilters(), q: parsed.data });
  return Response.json({
    total: r.total,
    items: r.items.slice(0, 5).map((p) => ({
      slug: p.slug, name: p.name, brand: p.brand, price: p.priced ? money(p.finalPrice, locale) : MESSAGES[locale].card.noPrice, image: p.image, bottle: p.bottle,
    })),
  });
}
