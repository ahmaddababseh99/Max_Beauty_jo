import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { ShopView } from "@/components/shop/ShopView";
import { categoryNav } from "@/lib/catalog";
import { TAGS } from "@/lib/cache-tags";
import { loadCatalog, loadChrome, loadSeoSettings } from "@/lib/data";
import type { CatalogVM } from "@/lib/mappers";
import { getLocale } from "@/lib/locale-server";
import { fromPattern, listOf, mostCommon, pageMetadata, withShipping } from "@/lib/seo";
import { MESSAGES } from "@/messages";

/** A category (top level or child) and its parent, if any. */
function findCategory(catalog: CatalogVM, slug: string | null) {
  for (const top of catalog.categories) {
    if (top.slug === slug) return { cat: top, parent: null };
    const child = top.children.find((c) => c.slug === slug);
    if (child) return { cat: child, parent: top };
  }
  return null;
}

export async function generateStaticParams() {
  const locale = await getLocale();
  const { categories } = await loadCatalog(locale);
  const all = categories.flatMap((c) => [c.slug, ...c.children.map((k) => k.slug)]);
  return all.length ? all.map((slug) => ({ slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/categories/[slug]">): Promise<Metadata> {
  "use cache";
  const locale = await getLocale();
  cacheLife("cms");
  cacheTag(TAGS.catalog, TAGS.site);
  const { slug } = await params;
  const [catalog, chrome, settings] = await Promise.all([loadCatalog(locale), loadChrome(locale), loadSeoSettings(locale)]);
  const found = findCategory(catalog, slug);
  if (!found) return {};
  const t = MESSAGES[locale];
  // a parent category lists its children's products too
  const children = "children" in found.cat ? found.cat.children : [];
  const inCat = new Set([found.cat.slug, ...children.map((c) => c.slug)]);
  const products = catalog.products.filter((p) => p.categories.some((c) => inCat.has(c)));
  const delivery = catalog.settings.deliveryTime;
  // the variables of the category patterns in Strapi SEO settings
  const vars = {
    name: found.cat.name, parent: found.parent?.name, children: listOf(locale, children.map((c) => c.name), 4),
    brands: listOf(locale, mostCommon(products.map((p) => p.brand))), count: products.length || null, site: chrome.siteName, delivery,
  };
  const { seo } = found.cat;
  const { patterns } = settings;
  // Strapi's Categories → SEO first, then the pattern in SEO settings, then the built-in wording
  return pageMetadata({
    locale, path: `/categories/${found.cat.slug}`, chrome,
    title: seo.title ?? fromPattern(patterns.categoryTitle, vars) ?? t.seo.categoryTitle(found.cat.name),
    description:
      seo.description
      ?? fromPattern(patterns.categoryDescription, vars)
      ?? withShipping(locale, t.seo.category(found.cat.name, products.length, chrome.siteName), delivery, patterns.shipping),
    image: seo.image,
    canonical: seo.canonical,
  });
}

/**
 * /categories/[slug]: a category's products; a parent category includes all its children's products. The heading
 * band has pills for the parent ("all") and its sub-categories; with few results, the parent's best sellers follow.
 */
export default function CategoryPage({ params, searchParams }: PageProps<"/[lang]/categories/[slug]">) {
  return (
    <ShopView
      params={params}
      searchParams={searchParams}
      resolve={(catalog, _f, slug) => {
        const found = findCategory(catalog, slug);
        if (!found) return null;
        const nav = categoryNav(catalog, found.cat.slug);
        const top = found.parent ?? found.cat;
        return {
          path: `/categories/${found.cat.slug}`,
          preset: { category: found.cat.slug },
          category: true,
          heading: {
            title: found.cat.name,
            intro: null,
            crumbs: found.parent ? [{ label: found.parent.name, href: `/categories/${found.parent.slug}` }] : [],
            nav: { of: top.name, items: nav.items },
          },
          more: found.parent ? { slug: found.parent.slug, name: found.parent.name } : undefined,
        };
      }}
    />
  );
}
