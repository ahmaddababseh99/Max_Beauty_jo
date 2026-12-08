import type { Metadata } from "next";
import { Breadcrumb } from "@/components/Breadcrumb";
import { CategoryDirectory } from "@/components/shop/CategoryDirectory";
import { categoryDirectory } from "@/lib/catalog";
import { loadCatalog, loadChrome, loadSeoSettings } from "@/lib/data";
import { getLocale, getT } from "@/lib/locale-server";
import { pageMetadata, withShipping } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const [chrome, catalog, settings] = await Promise.all([loadChrome(locale), loadCatalog(locale), loadSeoSettings(locale)]);
  const { categories } = settings.pages;
  return pageMetadata({
    locale, path: "/categories", chrome, title: categories.title ?? t.seo.categoriesTitle,
    description: categories.description ?? withShipping(locale, t.seo.categories(catalog.categories.length, chrome.siteName), catalog.settings.deliveryTime, settings.patterns.shipping),
    image: categories.image, canonical: categories.canonical,
  });
}

/** /categories: every top-level category (department) in the Strapi order, with its sub-categories (owner 2026-12-08). */
export default async function CategoriesPage() {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const catalog = await loadCatalog(locale);
  const departments = categoryDirectory(catalog);
  const tree = new Set(catalog.categories.flatMap((c) => [c.slug, ...c.children.map((k) => k.slug)]));
  return (
    <CategoryDirectory
      crumb={<Breadcrumb items={[{ label: t.categoriesPage.title }]} />}
      departments={departments}
      subs={departments.reduce((n, d) => n + d.children.length, 0)}
      products={catalog.products.filter((p) => p.categories.some((c) => tree.has(c))).length}
    />
  );
}
