import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { ShopView } from "@/components/shop/ShopView";
import { TAGS } from "@/lib/cache-tags";
import { loadCatalog, loadChrome, loadSeoSettings } from "@/lib/data";
import { getLocale, getT } from "@/lib/locale-server";
import { pageMetadata, withShipping } from "@/lib/seo";

export async function generateStaticParams() {
  const locale = await getLocale();
  const { concerns } = await loadCatalog(locale);
  // Cache Components needs at least one sample; an unknown slug renders the 404
  return concerns.length ? concerns.map((c) => ({ slug: c.slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/concerns/[slug]">): Promise<Metadata> {
  "use cache";
  const t = await getT();
  const locale = await getLocale();
  cacheLife("cms");
  cacheTag(TAGS.catalog, TAGS.site);
  const { slug } = await params;
  const [catalog, chrome, settings] = await Promise.all([loadCatalog(locale), loadChrome(locale), loadSeoSettings(locale)]);
  const c = catalog.concerns.find((x) => x.slug === slug);
  if (!c) return {};
  // Strapi's Concerns → SEO first, then the concern's own description
  return pageMetadata({
    locale, path: `/concerns/${c.slug}`, chrome,
    title: c.seo.title ?? t.seo.concernTitle(c.shortLabel || c.name),
    description: c.seo.description ?? withShipping(locale, c.description ?? t.shop.concernIntro(c.shortLabel), catalog.settings.deliveryTime, settings.patterns.shipping),
    image: c.seo.image,
    canonical: c.seo.canonical,
  });
}

/** /concerns/[slug]: the shop pre-filtered by one skin concern. */
export default async function ConcernPage({ params, searchParams }: PageProps<"/[lang]/concerns/[slug]">) {
  const t = await getT();
  return (
    <ShopView
      params={params}
      searchParams={searchParams}
      resolve={(catalog, _f, slug) => {
        const c = catalog.concerns.find((x) => x.slug === slug);
        if (!c) return null;
        return {
          path: `/concerns/${c.slug}`,
          preset: { concern: c.slug },
          hide: ["concern"],
          heading: { title: c.name, intro: t.shop.concernIntro(c.shortLabel), crumbs: [] },
        };
      }}
    />
  );
}
