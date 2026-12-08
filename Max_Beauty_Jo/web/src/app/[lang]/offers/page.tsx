import type { Metadata } from "next";
import { ShopView } from "@/components/shop/ShopView";
import { loadCatalog, loadChrome, loadSeoSettings } from "@/lib/data";
import { getLocale, getT } from "@/lib/locale-server";
import { pageMetadata, withShipping } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const [chrome, catalog, settings] = await Promise.all([loadChrome(locale), loadCatalog(locale), loadSeoSettings(locale)]);
  const { offers } = settings.pages;
  return pageMetadata({
    locale, path: "/offers", chrome, title: offers.title ?? t.seo.offersTitle,
    description: offers.description ?? withShipping(locale, t.offers.intro, catalog.settings.deliveryTime, settings.patterns.shipping),
    image: offers.image, canonical: offers.canonical,
  });
}

/** /offers: products whose own discount_percent > 0 and whose "Show in offers" switch is on, under OffersHead. */
export default async function OffersPage({ searchParams }: PageProps<"/[lang]/offers">) {
  const t = await getT();
  return (
    <ShopView
      searchParams={searchParams}
      resolve={() => ({ path: "/offers", preset: { offers: true }, hideFlags: ["offers"], offers: true, heading: { title: t.shop.offersTitle, intro: t.offers.intro, crumbs: [] } })}
    />
  );
}
