import type { Metadata } from "next";
import { Breadcrumb } from "@/components/Breadcrumb";
import { BrandDirectory } from "@/components/BrandDirectory";
import { loadCatalog, loadChrome, loadSeoSettings } from "@/lib/data";
import { getLocale, getT } from "@/lib/locale-server";
import { pageMetadata, withShipping } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const [chrome, catalog, settings] = await Promise.all([loadChrome(locale), loadCatalog(locale), loadSeoSettings(locale)]);
  const { brands } = settings.pages;
  return pageMetadata({
    locale, path: "/brands", chrome, title: brands.title ?? t.seo.brandsTitle,
    description: brands.description ?? withShipping(locale, t.seo.brands(catalog.brands.length, chrome.siteName), catalog.settings.deliveryTime, settings.patterns.shipping),
    image: brands.image, canonical: brands.canonical,
  });
}

/** /brands: search, the picked brands ("show in menu", in the Strapi order), then every brand A–Z. */
export default async function BrandsPage() {
  const t = await getT();
  const locale = await getLocale();
  const catalog = await loadCatalog(locale);
  const counts = new Map<string, number>();
  for (const p of catalog.products) if (p.brandSlug) counts.set(p.brandSlug, (counts.get(p.brandSlug) ?? 0) + 1);
  // catalog.brands keeps the Strapi sort order, which is the order of the picked brands
  const brands = catalog.brands.map((b) => ({ slug: b.slug, name: b.name, logo: b.logo, origin: b.origin, count: counts.get(b.slug) ?? 0, featured: b.inMenu }));
  return (
    <BrandDirectory
      brands={brands}
      crumb={<Breadcrumb items={[{ label: t.brands.title }]} />}
      title={t.brands.title}
      subtitle={catalog.settings.brandsSubtitle}
    />
  );
}
