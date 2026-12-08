import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/Link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Icon } from "@/components/Icon";
import { SvgIcon } from "@/components/SvgIcon";
import { Dictionary } from "@/components/learn/Dictionary";
import { loadCatalog, loadChrome, loadLearnPage } from "@/lib/data";
import { getLocale, getT } from "@/lib/locale-server";
import { pageMetadata } from "@/lib/seo";
import { MESSAGES } from "@/messages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const [page, chrome] = await Promise.all([loadLearnPage(locale), loadChrome(locale)]);
  return pageMetadata({
    locale, path: "/learn", chrome,
    title: page.seo.title ?? (page.title || MESSAGES[locale].learn.articlesTitle),
    description: page.seo.description ?? page.subtitle,
    image: page.seo.image, canonical: page.seo.canonical,
  });
}

/** one tint per topic (folder colour + its ink), in the order the topics first appear */
const TINTS = [
  "[--tint:light-dark(#f9e3de,#3a2029)] [--tintInk:light-dark(#8a1440,#ffb3cb)]",
  "[--tint:light-dark(#fbe8d2,#3a2a1a)] [--tintInk:light-dark(#7a4206,#f3c58a)]",
  "[--tint:light-dark(#ebe4f6,#2a2338)] [--tintInk:light-dark(#4f3a86,#c9b8f0)]",
  "[--tint:light-dark(#dff1e8,#1c2e26)] [--tintInk:light-dark(#17603f,#8fd9b6)]",
];
/** the two jump links (articles · dictionary) */
const JUMP =
  "flex items-center gap-3 min-h-14 py-2 pe-[18px] ps-2 border border-line rounded-[18px] bg-card text-ink font-semibold text-[15px] no-underline " +
  "[transition:border-color_0.15s,transform_0.15s] hover:border-[color-mix(in_srgb,var(--acc)_40%,var(--line))] hover:[transform:translateY(-1px)] " +
  "max-tab-xs:flex-[1_1_140px] motion-reduce:transition-none";
const JUMP_ICO = "size-10 p-2.5 rounded-[12px] bg-blush text-acc";

/**
 * /learn (redesign 2026-12-06): the title with two jump links (articles · dictionary), the articles as tinted
 * folders (the topic on the folder's tab, a sheet of paper that rises on hover; one tint per topic, in the order the
 * topics first appear), then the ingredient dictionary as an element table (Dictionary.tsx).
 * Content: Learn page single type + Articles + Ingredients.
 */
export default async function LearnPage() {
  const locale = await getLocale();
  const t = await getT();
  const [page, catalog] = await Promise.all([loadLearnPage(locale), loadCatalog(locale)]);
  const count = (slug: string) => catalog.products.filter((p) => p.ingredients.includes(slug)).length;
  const { articles, ingredients } = catalog;
  const topics = [...new Set(articles.map((a) => a.tag ?? ""))];
  return (
    <div className="wrap">
      <Breadcrumb items={[{ label: page.title }]} />
      <header className="flex flex-wrap items-end justify-between gap-y-5 gap-x-8 mb-[34px] max-tab-xs:mb-[26px]">
        <div>
          <h1 className="page-title">{page.title}</h1>
          {page.subtitle && <p className="max-w-[36em] mt-2 mb-0 text-mut text-[16.5px] leading-[1.75]">{page.subtitle}</p>}
        </div>
        {articles.length > 0 && ingredients.length > 0 && (
          <nav className="flex flex-wrap gap-2.5 max-tab-xs:w-full" aria-label={t.learn.jump}>
            <a className={JUMP} href="#articles"><Icon name="book" className={JUMP_ICO} />{t.learn.articles(articles.length)}</a>
            <a className={JUMP} href="#dictionary"><Icon name="flask" className={JUMP_ICO} />{t.learn.ingredients(ingredients.length)}</a>
          </nav>
        )}
      </header>

      {articles.length > 0 && (
        <section id="articles" className="scroll-mt-[150px] pb-[clamp(36px,5vw,64px)]" aria-labelledby="articles-title">
          <h2 id="articles-title" className="mb-1.5 text-[clamp(22px,2.4vw,28px)]">{t.learn.articlesTitle}</h2>
          <ul className="[display:grid] grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-y-[34px] gap-x-4 m-0 pt-[26px] px-0 pb-0 list-none">
            {articles.map((a) => (
              <li key={a.slug} className="flex">
                {/* the folder; keyboard focus draws the ring around its body (below the tab), not the whole link */}
                <Link
                  className={`group/file relative isolate flex-1 flex flex-col text-ink no-underline focus-visible:[outline:0] ${TINTS[topics.indexOf(a.tag ?? "") % TINTS.length]}`}
                  href={`/learn/${a.slug}`}
                >
                  {a.tag && <span className="self-start relative z-1 pt-[7px] px-4 pb-[5px] rounded-t-[14px] bg-(--tint) text-(--tintInk) text-[13px] font-bold">{a.tag}</span>}
                  {/* the folder's front; ::before is the sheet of paper inside it, which rises on hover */}
                  <span
                    className={`relative flex-1 flex flex-col gap-2 pt-5 px-[18px] pb-4 bg-(--tint) ${a.tag ? "rounded-e-[20px] rounded-es-[20px] rounded-ss-none" : "rounded-[20px]"} group-focus-visible/file:[outline:3px_solid_var(--acc)] group-focus-visible/file:outline-offset-[3px] before:content-[''] before:absolute before:-z-1 before:inset-s-[30%] before:inset-e-4 before:-top-3 before:h-12 before:rounded-t-[10px] before:bg-card before:shadow-[0_-2px_10px_rgba(43,20,38,0.1)] before:[transform:rotate(-2deg)] before:[transition:transform_0.25s_ease-out] can-hover:group-hover/file:before:[transform:translateY(-8px)_rotate(-3deg)] motion-reduce:before:transition-none`}
                  >
                    {a.cover ? (
                      <span className="block overflow-hidden mb-1 rounded-[14px] aspect-[16/10] bg-card">
                        <Image className="block w-full h-full object-cover" src={a.cover.url} alt="" width={a.cover.width} height={a.cover.height} sizes="(max-width: 600px) 100vw, 300px" />
                      </span>
                    ) : (
                      <SvgIcon className="absolute top-4 inset-e-4 size-[46px] fill-none stroke-(--tintInk) stroke-[1.4] [stroke-linecap:round] [stroke-linejoin:round] opacity-55" markup={a.iconSvg} />
                    )}
                    <b className={`${a.cover ? "pe-0" : "pe-14"} font-head text-[18px] font-semibold leading-[1.45]`}>{a.title}</b>
                    {a.excerpt && <span className="line-clamp-3 text-[light-dark(#4d4450,#d6ccd4)] text-[14.5px] leading-[1.7]">{a.excerpt}</span>}
                    <span className="flex items-center justify-between gap-2.5 mt-auto pt-3 border-t border-t-[color-mix(in_srgb,var(--tintInk)_18%,transparent)] text-(--tintInk) text-[13.5px] font-semibold">
                      <span className="inline-flex items-center gap-1.5"><Icon name="clock" className="size-4" />{t.article.minutes(a.readMinutes)}</span>
                      <span className="inline-flex items-center gap-1.5">
                        {t.article.read}
                        <Icon name="chev" className="size-4 [transform:rotate(var(--fwd))] transition-[translate] duration-200 can-hover:group-hover/file:[translate:calc(3px_*_var(--x-fwd))_0] motion-reduce:transition-none" />
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {ingredients.length > 0 && (
        <section id="dictionary" className="scroll-mt-[150px] pb-[clamp(36px,5vw,64px)] border-t border-t-line pt-[clamp(32px,4.5vw,56px)]" aria-labelledby="dict-title">
          <h2 id="dict-title" className="mb-1.5 text-[clamp(22px,2.4vw,28px)]">{page.dictionaryTitle}</h2>
          {page.dictionarySubtitle && <p className="mt-0 mb-[18px] text-mut">{page.dictionarySubtitle}</p>}
          <Dictionary
            entries={ingredients.map((i) => ({
              slug: i.slug, name: i.name, nameEn: i.nameEn, whatItDoes: i.whatItDoes, goodFor: i.goodFor,
              avoidWith: i.avoidWith, pregnancyNote: i.pregnancyNote, count: count(i.slug),
            }))}
            disclaimer={page.disclaimer}
          />
          {page.disclaimer && <p className="note">{page.disclaimer}</p>}
        </section>
      )}
    </div>
  );
}
