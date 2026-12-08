import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumb } from "@/components/Breadcrumb";
import { HomeSections } from "@/components/home/HomeSections";
import { hasText, RichText } from "@/components/RichText";
import { TAGS } from "@/lib/cache-tags";
import { loadCatalog, loadChrome } from "@/lib/data";
import { getLocale } from "@/lib/locale-server";
import { blocksText, clip, pageMetadata } from "@/lib/seo";

export async function generateStaticParams() {
  const locale = await getLocale();
  const { pages } = await loadCatalog(locale);
  return pages.length ? pages.map((p) => ({ slug: p.slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/pages/[slug]">): Promise<Metadata> {
  "use cache";
  const locale = await getLocale();
  cacheLife("cms");
  cacheTag(TAGS.catalog, TAGS.site);
  const { slug } = await params;
  const [catalog, chrome] = await Promise.all([loadCatalog(locale), loadChrome(locale)]);
  const page = catalog.pages.find((p) => p.slug === slug);
  if (!page) return {};
  return pageMetadata({
    locale, path: `/pages/${page.slug}`, chrome,
    title: page.seo.title ?? page.title,
    description: page.seo.description ?? clip(blocksText(page.body)),
    image: page.seo.image,
    canonical: page.seo.canonical,
  });
}

/**
 * /pages/[slug]: Strapi "Pages & policies". The body (rich text) comes first, then the page's dynamic-zone
 * sections in the admin's order — the same blocks as the homepage, plus "Text".
 */
export default function StaticPage({ params }: PageProps<"/[lang]/pages/[slug]">) {
  return (
    <Suspense fallback={null}>
      <PageBody params={params} />
    </Suspense>
  );
}

async function PageBody({ params }: { params: Promise<{ slug: string }> }) {
  const locale = await getLocale();
  const { slug } = await params;
  const catalog = await loadCatalog(locale);
  const page = catalog.pages.find((p) => p.slug === slug);
  if (!page) notFound();
  // a hero section brings its own big title (h1): then the page title is not repeated
  const heroFirst = page.sections[0]?.kind === "hero";
  return (
    <>
      <div className="wrap">
        <Breadcrumb items={[{ label: page.title }]} />
        {!heroFirst && <h1 className="page-title mb-3.5">{page.title}</h1>}
        {hasText(page.body) && (
          <article className={`prose max-w-[760px] ${page.sections.length ? "pb-2" : "pb-14"}`}>
            <RichText blocks={page.body} />
          </article>
        )}
      </div>
      {page.sections.length > 0 && <HomeSections sections={page.sections} catalog={catalog} />}
      {!page.sections.length && !hasText(page.body) && <div className="pb-14" />}
    </>
  );
}
