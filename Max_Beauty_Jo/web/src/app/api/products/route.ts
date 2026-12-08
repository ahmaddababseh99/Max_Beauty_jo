import { z } from "zod";
import { loadCatalog } from "@/lib/data";
import { badLocale, requestLocale } from "@/lib/locale-request";
import { toMetaCard } from "@/lib/mappers";

// GET /api/products?slugs=a,b,c&locale=en|ar → card data (with the "type · size" line) for products saved on the device (wishlist).
// Unknown or unpublished slugs are simply left out.
const slugs = z.string().max(4000).transform((v) => [...new Set(v.split(",").map((s) => s.trim()).filter(Boolean))])
  .pipe(z.array(z.string().regex(/^[a-z0-9][a-z0-9-]{0,99}$/)).max(100));

export async function GET(request: Request) {
  const locale = requestLocale(request);
  if (!locale) return badLocale();
  const parsed = slugs.safeParse(new URL(request.url).searchParams.get("slugs") ?? "");
  if (!parsed.success) return Response.json({ error: { status: 400, message: "slugs must be a comma-separated list of up to 100 product slugs" } }, { status: 400 });
  const catalog = await loadCatalog(locale);
  const by = new Map(catalog.products.map((p) => [p.slug, p]));
  return Response.json({
    deliveryTime: catalog.settings.deliveryTime,
    products: parsed.data.map((s) => by.get(s)).filter((p) => !!p).map((p) => toMetaCard(p, catalog)),
  });
}
