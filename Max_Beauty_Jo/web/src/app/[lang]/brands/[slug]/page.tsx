import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { brandHeadData } from "@/components/shop/BrandHead";
import { ShopView } from "@/components/shop/ShopView";
import { TAGS } from "@/lib/cache-tags";
import { loadCatalog, loadChrome, loadSeoSettings } from "@/lib/data";
import { getLocale, getT } from "@/lib/locale-server";
import { fromPattern, listOf, mostCommon, pageMetadata, withShipping } from "@/lib/seo";
import { MESSAGES } from "@/messages";

export async function generateStaticParams() {
  const locale = await getLocale();
  const { brands } = await loadCatalog(locale);
  return brands.length ? brands.map((b) => ({ slug: b.slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/brands/[slug]">): Promise<Metadata> {
  "use cache";
  const locale = await getLocale();
  cacheLife("cms");
  cacheTag(TAGS.catalog, TAGS.site);
  const { slug } = await params;
  const [catalog, chrome, settings] = await Promise.all([loadCatalog(locale), loadChrome(locale), loadSeoSettings(locale)]);
  const b = catalog.brands.find((x) => x.slug === slug);
  if (!b) return {};
  const t = MESSAGES[locale];
  const products = catalog.products.filter((p) => p.brandSlug === b.slug);
  // the brand's most common sub-categories (top-level ones when its products have none)
  const child = new Map(catalog.categories.flatMap((c) => c.children.map((k) => [k.slug, k.name] as const)));
  const top = new Map(catalog.categories.map((c) => [c.slug, c.name] as const));
  const subs = mostCommon(products.flatMap((p) => p.categories.map((c) => child.get(c))));
  const categories = listOf(locale, subs.length ? subs : mostCommon(products.flatMap((p) => p.categories.map((c) => top.get(c)))));
  const delivery = catalog.settings.deliveryTime;
  const vars = { name: b.name, origin: b.origin, categories, count: products.length || null, site: chrome.siteName, delivery };
  const { patterns } = settings;
  // Strapi's Brands → SEO first, then the brand's own description, then the pattern in SEO settings, then built-in
  return pageMetadata({
    locale, path: `/brands/${b.slug}`, chrome,
    title: b.seo.title ?? fromPattern(patterns.brandTitle, vars) ?? t.seo.brandTitle(b.name),
    description:
      b.seo.description
      ?? (b.description ? withShipping(locale, b.description, delivery, patterns.shipping) : null)
      ?? fromPattern(patterns.brandDescription, vars)
      ?? withShipping(locale, t.seo.brand(b.name, products.length, chrome.siteName), delivery, patterns.shipping),
    image: b.seo.image,
    canonical: b.seo.canonical,
  });
}

/** /brands/[slug]: that brand's products, under the brand heading and its sections (?cat=, redesign 2026-12-08). */
export default async function BrandPage({ params, searchParams }: PageProps<"/[lang]/brands/[slug]">) {
  const t = await getT();
  return (
    <ShopView
      params={params}
      searchParams={searchParams}
      resolve={(catalog, filters, slug) => {
        const b = catalog.brands.find((x) => x.slug === slug);
        if (!b) return null;
        const path = `/brands/${b.slug}`;
        const brand = brandHeadData(catalog, b, filters, path);
        return {
          path,
          // a section the brand has no products in is ignored (all its products show)
          preset: brand.current ? { brand: b.slug, category: brand.current } : { brand: b.slug },
          hide: ["brand"],
          heading: { title: b.name, intro: b.description ?? b.origin, crumbs: [{ label: t.brands.title, href: "/brands" }], logo: b.logo },
          brand,
        };
      }}
    />
  );
}
