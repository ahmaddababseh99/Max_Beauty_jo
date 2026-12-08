import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Image from "next/image";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumb } from "@/components/Breadcrumb";
import { ProductCard } from "@/components/ProductCard";
import { RichText } from "@/components/RichText";
import { SvgIcon } from "@/components/SvgIcon";
import { TAGS } from "@/lib/cache-tags";
import { JsonLd } from "@/components/JsonLd";
import { loadCatalog, loadChrome, loadLearnPage } from "@/lib/data";
import { toCard, type ProductVM } from "@/lib/mappers";
import { getLocale, getT } from "@/lib/locale-server";
import { articleLd, blocksText, clip, modifiedAt, pageMetadata } from "@/lib/seo";

export async function generateStaticParams() {
  const locale = await getLocale();
  const { articles } = await loadCatalog(locale);
  return articles.length ? articles.map((a) => ({ slug: a.slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/learn/[slug]">): Promise<Metadata> {
  "use cache";
  const locale = await getLocale();
  cacheLife("cms");
  cacheTag(TAGS.catalog, TAGS.site);
  const { slug } = await params;
  const [catalog, chrome] = await Promise.all([loadCatalog(locale), loadChrome(locale)]);
  const a = catalog.articles.find((x) => x.slug === slug);
  if (!a) return {};
  return pageMetadata({
    locale, path: `/learn/${a.slug}`, chrome,
    title: a.seo.title ?? a.title,
    description: a.seo.description ?? clip(blocksText(a.body)),
    image: a.seo.image ?? a.cover,
    article: { publishedTime: a.publishedAt, modifiedTime: modifiedAt(a), section: a.tag },
    canonical: a.seo.canonical,
  });
}

/** /learn/[slug]: one article from Strapi (Articles), with the products it links to. */
export default function ArticlePage({ params }: PageProps<"/[lang]/learn/[slug]">) {
  return (
    <div className="wrap">
      <Suspense fallback={null}>
        <ArticleBody params={params} />
      </Suspense>
    </div>
  );
}

async function ArticleBody({ params }: { params: Promise<{ slug: string }> }) {
  const t = await getT();
  const locale = await getLocale();
  const { slug } = await params;
  const [catalog, learn, chrome] = await Promise.all([loadCatalog(locale), loadLearnPage(locale), loadChrome(locale)]);
  const a = catalog.articles.find((x) => x.slug === slug);
  if (!a) notFound();
  const by = new Map(catalog.products.map((p) => [p.slug, p]));
  const related = a.related.map((x) => by.get(x)).filter((p): p is ProductVM => !!p);
  return (
    <>
      <JsonLd data={articleLd(locale, a, chrome, clip(a.seo.description ?? blocksText(a.body)))} />
      <Breadcrumb items={[{ label: learn.title, href: "/learn" }, { label: a.title }]} />
      <article className="max-w-[760px] pb-8">
        {a.tag && <p className="text-acc font-semibold text-[14px]">{t.article.meta(a.tag, a.readMinutes)}</p>}
        <h1 className="page-title">{a.title}</h1>
        {a.cover ? (
          <div className="rounded-[20px] overflow-hidden my-4 bg-blush"><Image className="w-full h-auto block" src={a.cover.url} alt={a.cover.alt} width={a.cover.width} height={a.cover.height} sizes="(max-width: 800px) 100vw, 760px" priority /></div>
        ) : (
          a.iconSvg && <div className="h-40 bg-blush rounded-[20px] [display:grid] place-items-center my-4"><SvgIcon className="size-18 stroke-acc fill-none stroke-[1.4] [stroke-linecap:round]" markup={a.iconSvg} /></div>
        )}
        <div className="prose"><RichText blocks={a.body} /></div>
        <Link className="btn sm" href="/skin-quiz">{t.learn.quizCta}</Link>
      </article>
      {related.length > 0 && (
        <section className="band pt-3" aria-labelledby="art-related">
          <div className="sh"><div><h2 id="art-related">{t.learn.relatedTitle}</h2></div></div>
          <div className="product-grid">{related.map((p) => <ProductCard key={p.slug} p={toCard(p)} deliveryTime={catalog.settings.deliveryTime} />)}</div>
        </section>
      )}
    </>
  );
}
