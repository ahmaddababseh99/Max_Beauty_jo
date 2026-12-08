import type { Metadata } from "next";
import { ShopView } from "@/components/shop/ShopView";
import { loadCatalog, loadChrome, loadSeoSettings } from "@/lib/data";
import { getLocale, getT } from "@/lib/locale-server";
import { pageMetadata, withShipping } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const [chrome, catalog, settings] = await Promise.all([loadChrome(locale), loadCatalog(locale), loadSeoSettings(locale)]);
  const { shop } = settings.pages;
  // Strapi SEO settings → "صفحة كل المنتجات", else the built-in wording. Filtered / searched / later pages (?…)
  // point their canonical here; robots.txt keeps crawlers off them.
  return pageMetadata({
    locale, path: "/shop", chrome, title: shop.title ?? t.seo.shopTitle,
    description: shop.description ?? withShipping(locale, t.seo.shop(catalog.products.length, chrome.siteName), catalog.settings.deliveryTime, settings.patterns.shipping),
    image: shop.image, canonical: shop.canonical,
  });
}

/** /shop: every product, filters and sort in the query string. A single skin / type / ingredient filter, men or a search names the page. */
export default async function ShopPage({ searchParams }: PageProps<"/[lang]/shop">) {
  const t = await getT();
  return (
    <ShopView
      searchParams={searchParams}
      resolve={(catalog, f) => {
        const one = <T extends { slug: string; name: string }>(list: T[], v: string[]) => (v.length === 1 ? list.find((x) => x.slug === v[0]) : undefined);
        const skin = one(catalog.skinTypes, f.skin);
        const type = one(catalog.productTypes, f.type);
        const ing = one(catalog.ingredients, f.ingredient);
        const concern = catalog.concerns.find((c) => f.concern.length === 1 && c.slug === f.concern[0]);
        const title = f.q
          ? t.search.resultsTitle(f.q)
          : f.men ? t.shop.menTitle
          : concern ? concern.name
          : type ? type.name
          : skin ? t.shop.skinTitle(skin.name)
          : ing ? t.shop.ingredientTitle(ing.name)
          : t.shop.allTitle;
        return {
          path: "/shop",
          preset: {},
          tiles: true,
          heading: { title, intro: concern ? t.shop.concernIntro(concern.shortLabel) : t.shop.defaultIntro, crumbs: [] },
        };
      }}
    />
  );
}
