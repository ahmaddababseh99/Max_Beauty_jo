import type { Metadata } from "next";
import Image from "next/image";
import { cacheLife, cacheTag } from "next/cache";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Icon } from "@/components/Icon";
import { Price } from "@/components/Price";
import { BuyBox, SaveForLater } from "@/components/product/BuyBox";
import { DealCard } from "@/components/shop/DealCard";
import { Gallery } from "@/components/product/Gallery";
import { ReadMore } from "@/components/product/ReadMore";
import { hasText, RichText } from "@/components/RichText";
import { TAGS } from "@/lib/cache-tags";
import { JsonLd } from "@/components/JsonLd";
import { loadCatalog, loadChrome, loadProduct, loadRelated, loadSeoSettings } from "@/lib/data";
import { money, percent } from "@/lib/format";
import { toMetaCard, type CatalogVM, type ProductDetailVM } from "@/lib/mappers";
import { initials } from "@/lib/text";
import { getLocale, getT } from "@/lib/locale-server";
import { blocksText, clip, extraBrand, fromPattern, pageMetadata, productLd, productTitle, withShipping } from "@/lib/seo";
import { MESSAGES } from "@/messages";

export async function generateStaticParams() {
  const locale = await getLocale();
  // prerender the best sellers; every other product renders on its first visit and is then cached
  const { products } = await loadCatalog(locale);
  const top = [...products].sort((a, b) => b.salesCount - a.salesCount).slice(0, 100);
  return top.length ? top.map((p) => ({ slug: p.slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/products/[slug]">): Promise<Metadata> {
  "use cache";
  const locale = await getLocale();
  cacheLife("cms");
  cacheTag(TAGS.catalog, TAGS.site);
  const { slug } = await params;
  const p = await loadProduct(slug, locale);
  if (!p) return {};
  const [chrome, catalog, settings] = await Promise.all([loadChrome(locale), loadCatalog(locale), loadSeoSettings(locale)]);
  const delivery = catalog.settings.deliveryTime;
  // the variables of the product patterns in Strapi SEO settings
  const vars = {
    name: p.name, brand: extraBrand(p.name, p.brand), category: categoryOf(catalog, p.categories)?.cat.name, type: p.typeName,
    size: p.size, site: chrome.siteName, delivery,
  };
  const { patterns } = settings;
  return pageMetadata({
    locale, path: `/products/${p.slug}`, chrome,
    // Strapi product → SEO, else the pattern in SEO settings, else the built-in wording
    title: p.seo.title ?? fromPattern(patterns.productTitle, vars) ?? productTitle(locale, p.name, p.brand),
    description:
      p.seo.description
      ?? (ownText(p) ? withShipping(locale, ownText(p), delivery, patterns.shipping) : null)
      ?? fromPattern(patterns.productDescription, vars)
      ?? withShipping(locale, MESSAGES[locale].seo.product(p.name, vars.brand, chrome.siteName), delivery, patterns.shipping),
    image: p.seo.image ?? p.images[0] ?? null,
    canonical: p.seo.canonical,
  });
}

/* Product page (redesign 2026-12-06): gallery in a studio frame beside the info column (price, buy, "معلومات المنتج"
   with the description, the facts); then ingredients / how to use / conflicts; the related products; "keep shopping"
   links. Phones: one column and a floating bar (BuyBox) once the buy row has scrolled away. */
const pd = "[display:grid] grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-14 [align-items:start] pt-1 pb-10 max-lap:gap-9 max-tab-l:grid-cols-[1fr] max-tab-l:gap-[22px]";
const info = "flex flex-col gap-[18px] min-w-0 max-ph-l:gap-4";
const tag = "py-[5px] px-3 rounded-[999px] text-[13px] font-bold leading-[1.3] shadow-[0_4px_10px_-6px_rgba(40,10,25,0.4)]";
const lowbar = "flex gap-2.5 items-start border rounded-[14px] py-2.5 px-3.5 text-[14.5px]";
const fitsLi = "inline-flex items-center gap-1.5 min-h-[34px] py-1 px-3 rounded-[999px] border text-[14px]";
// facts: the 1px gaps over the panel colour (--fline) draw the dividers; delivery (the first row) and a lone second
// fact take the whole row; one column when the column is under 420px (container query on the box around the list)
const factLi = "flex items-center gap-3 min-w-0 py-3.5 px-4 bg-blush2 first:col-span-full [&:nth-child(2):last-child]:col-span-full [@container_(max-width:419px)]:py-3 [@container_(max-width:419px)]:px-3.5";
const factIco = "[display:grid] place-items-center flex-none w-10 h-10 rounded-[13px] bg-card text-acc [border:1px_solid_var(--fline)] [@container_(max-width:419px)]:w-[38px] [@container_(max-width:419px)]:h-[38px] [@container_(max-width:419px)]:rounded-[12px]";
const factText = "flex flex-col gap-px min-w-0";
const factB = "text-[14.5px] font-semibold leading-[1.5]";
const sec = "pb-6";
const secH2 = "text-[21px] mb-3";
const moreCard = "flex items-center gap-3.5 min-h-[76px] py-3 ps-3 pe-[18px] rounded-[20px] border border-line bg-card text-ink no-underline font-semibold [transition:border-color_0.2s,transform_0.25s,box-shadow_0.25s] can-hover:hover:border-acc can-hover:hover:[transform:translateY(-2px)] can-hover:hover:shadow-[0_10px_24px_rgba(43,20,38,0.08)]";
const moreArt = "w-16 h-[52px] rounded-[14px] border border-line [display:grid] place-items-center overflow-hidden flex-none";
const moreChev = "size-[18px] text-acc [transform:rotate(var(--fwd))] flex-none";

/** The product's own words for a description: its short description, else the start of its description. */
const ownText = (p: ProductDetailVM) => p.shortDescription ?? clip(blocksText(p.description)) ?? null;

export default function ProductPage({ params }: PageProps<"/[lang]/products/[slug]">) {
  return (
    <div className="wrap">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductView params={params} />
      </Suspense>
    </div>
  );
}

/** The product's category for the breadcrumb, in the product's own order of categories: the first child category
 *  (with its parent), else the first top-level one. */
function categoryOf(catalog: CatalogVM, slugs: string[]) {
  for (const slug of slugs) {
    for (const top of catalog.categories) {
      const child = top.children.find((c) => c.slug === slug);
      if (child) return { parent: top, cat: child };
    }
  }
  const top = catalog.categories.find((c) => slugs.includes(c.slug));
  return top ? { parent: null, cat: top } : null;
}

async function ProductView({ params }: { params: Promise<{ slug: string }> }) {
  const t = await getT();
  const locale = await getLocale();
  const { slug } = await params;
  const [p, catalog, chrome] = await Promise.all([loadProduct(slug, locale), loadCatalog(locale), loadChrome(locale)]);
  if (!p) notFound();
  const { settings } = catalog;
  const out = p.stock === "out";
  const brand = p.brandSlug ? catalog.brands.find((b) => b.slug === p.brandSlug) : undefined;
  const where = categoryOf(catalog, p.categories);
  const concerns = catalog.concerns.filter((c) => p.concerns.includes(c.slug));
  // the time of day only means something for skincare (a product type); a baby bottle has none
  const usage = p.type ? ({ am: "sun", pm: "moon", both: "sun" } as const)[p.usageTime] : null;
  const skin = p.allSkin ? [t.product.allSkin] : p.skinLabels.map((l) => t.product.skin(l));
  const crumbs = where
    ? [...(where.parent ? [{ label: where.parent.name, href: `/categories/${where.parent.slug}` }] : []), { label: where.cat.name, href: `/categories/${where.cat.slug}` }]
    : p.typeName && p.type ? [{ label: p.typeName, href: `/shop?type=${p.type}` }] : [];
  const about = hasText(p.description) || !!p.shortDescription;
  // below the product: the ingredients, how to use and conflicts (the description is in the info column)
  const more = p.ingredientInfo.length > 0 || !!p.howToUse || p.conflicts.length > 0;

  return (
    <>
      <JsonLd data={productLd(locale, p, chrome.siteName, clip(p.seo.description ?? ownText(p)))} />
      <Breadcrumb items={[...crumbs, { label: p.name }]} />
      <div className={pd}>
        <Gallery
          images={p.images}
          bottle={p.bottle}
          textureImage={p.textureImage}
          tags={
            (p.discountPercent > 0 || p.stock !== "in") && (
              <div className="absolute top-[18px] inset-s-[18px] z-1 flex flex-col items-start gap-1.5 max-ph-l:top-3.5 max-ph-l:inset-s-3.5">
                {p.discountPercent > 0 && <span className={`${tag} bg-[#a8174a] text-white`}>{t.card.sale(percent(p.discountPercent))}</span>}
                {p.stock === "low" && <span className={`${tag} bg-[#fff1dc] text-[#7a3f00]`}>{t.card.lowStock}</span>}
                {out && <span className={`${tag} bg-[#2b1426] text-white`}>{t.card.outOfStock}</span>}
              </div>
            )
          }
        />

        <div className={info}>
          {/* no brand pill above the name (owner 2026-12-08: "remove this part from products, make it at the bottom of
              the page"): the brand is the "كل منتجات …" card in "كمّل تسوّق" at the end of the page */}
          <h1 className="text-[clamp(24px,2.6vw,34px)] leading-[1.4]">{p.name}</h1>
          {(p.size || p.typeName) && <p className="-mt-2 mb-0 text-mut text-[15px]">{[p.typeName, p.size].filter(Boolean).join(" · ")}</p>}

          {p.priced ? (
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3 flex-wrap">
                <Price price={p.price} finalPrice={p.finalPrice} discountPercent={p.discountPercent} size="lg" />
                {p.discountPercent > 0 && <span className="bg-acc text-acc-ink text-[13px] py-1 px-[11px] rounded-[999px] font-bold">{t.card.sale(percent(p.discountPercent))}</span>}
              </div>
              {(p.discountPercent > 0 || settings.priceNote) && (
                <p className="m-0 text-[13.5px] text-mut">
                  {[p.discountPercent > 0 ? t.product.save(money(p.price - p.finalPrice, locale)) : null, settings.priceNote].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
          ) : (
            <div className="flex gap-3 items-start py-3.5 px-4 rounded-[18px] bg-blush2 border border-line">
              <Icon name="clock" className="size-[22px] text-acc flex-none mt-1" />
              <div>
                <b className="block font-head text-[19px] font-semibold">{t.card.noPrice}</b>
                <span className="block text-[14.5px] text-mut leading-[1.7]">{t.product.soonText}</span>
              </div>
            </div>
          )}

          {(skin.length > 0 || concerns.length > 0 || p.fragranceFree || usage) && (
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-bold text-mut">{t.product.fits}</span>
              <ul className="flex flex-wrap gap-2 list-none m-0 p-0">
                {p.fragranceFree && <li className={`${fitsLi} bg-[color-mix(in_srgb,var(--ok)_12%,transparent)] border-transparent text-ok`}><Icon name="check" className="size-[15px] text-ok" />{t.product.fragranceFree}</li>}
                {skin.map((x) => <li key={x} className={`${fitsLi} border-line bg-card`}>{x}</li>)}
                {concerns.map((c) => <li key={c.slug} className={`${fitsLi} border-line bg-card hover:border-acc`}><Link className="text-acc font-semibold no-underline" href={`/concerns/${c.slug}`}>{c.name}</Link></li>)}
                {usage && <li className={`${fitsLi} border-line bg-card`}><Icon name={usage} className="size-[15px] text-acc" />{t.product.usage[p.usageTime]}</li>}
              </ul>
            </div>
          )}

          {p.stock === "low" && (
            <div className={`${lowbar} bg-[#fff4e2] border-[#f6d7a6] text-[#6b3d00]`} role="status">
              <Icon name="alert" className="text-[#b86e00] mt-0.5 flex-none" />
              <div><b className="me-1.5">{t.product.lowTitle}</b>{t.product.lowText}</div>
            </div>
          )}
          {out && (
            <div className={`${lowbar} bg-blush2 border-line text-ink`} role="status">
              <Icon name="alert" className="text-acc mt-0.5 flex-none" />
              <div><b className="me-1.5">{t.product.outTitle}</b>{t.product.outText}</div>
            </div>
          )}

          {p.priced ? (
            <BuyBox
              slug={p.slug}
              name={p.name}
              out={out}
              price={{ price: p.price, finalPrice: p.finalPrice, discountPercent: p.discountPercent }}
              image={p.images[0] ?? null}
              bottle={p.bottle}
            />
          ) : (
            <SaveForLater slug={p.slug} />
          )}

          {/* "معلومات المنتج" (2026-12-08, owner: "should come before the facts"): the product's own description from
              Strapi, clamped with "اقرأ المزيد" when long. Hidden while the product has none. */}
          {about && (
            <section className="pt-[18px] px-5 pb-2 rounded-[22px] bg-card border border-line max-ph-l:pt-4 max-ph-l:px-4 max-ph-l:pb-1.5" aria-labelledby="about-title">
              <div className="flex items-center gap-3 mb-3">
                <span className="[display:grid] place-items-center flex-none w-[42px] h-[42px] rounded-[14px] bg-blush2 text-acc" aria-hidden="true"><Icon name="book" className="size-5" /></span>
                <div>
                  <h2 id="about-title" className="m-0 text-[18px] leading-[1.4]">{t.product.infoTitle}</h2>
                  <p className="mt-0.5 mb-0 text-mut text-[13.5px] leading-[1.5]">{t.product.infoNote}</p>
                </div>
              </div>
              <ReadMore>
                {p.shortDescription && <p className="text-[16px] font-semibold">{p.shortDescription}</p>}
                <RichText blocks={p.description} headingOffset={2} />
              </ReadMore>
            </section>
          )}

          {/* facts (CLAUDE.md §7): delivery (+ cash on delivery), expiry "صالح لغاية MM/YYYY", authenticity. Redesigned
              again 2026-12-08 (owner: "fix the UI and UX"): one joined panel, delivery as the full-width row on top,
              the others side by side under it, the icon beside the text; one column when the column is narrow */}
          <div className="@container">
          <ul className="[--fline:color-mix(in_srgb,var(--acc)_9%,var(--line))] list-none m-0 p-0 [display:grid] grid-cols-2 gap-px rounded-[20px] overflow-hidden bg-[var(--fline)] [border:1px_solid_var(--fline)] [@container_(max-width:419px)]:grid-cols-[minmax(0,1fr)]">
            <li className={factLi}>
              <span className={factIco} aria-hidden="true"><Icon name="truck" className="size-5" /></span>
              <span className={factText}>
                <b className={factB}>{out ? t.card.unavailable : t.card.delivery(settings.deliveryTime)}</b>
                {!out && <small className="text-mut text-[13px] leading-[1.5]">{t.product.payOnDelivery}</small>}
              </span>
            </li>
            {p.expiry && (
              <li className={factLi}>
                <span className={factIco} aria-hidden="true"><Icon name="cal" className="size-5" /></span>
                <span className={factText}><b className={factB}>{t.product.expiry(p.expiry)}</b></span>
              </li>
            )}
            {settings.authenticityTitle && (
              <li className={factLi}>
                <span className={factIco} aria-hidden="true"><Icon name="shield" className="size-5" /></span>
                <span className={factText}>
                  <b className={factB}>{settings.authenticityTitle}</b>
                  {settings.authenticityText && <small className="text-mut text-[13px] leading-[1.5]">{settings.authenticityText}</small>}
                </span>
              </li>
            )}
          </ul>
          </div>

          {/* "does it suit your skin?" only means something for skincare */}
          {(p.type || concerns.length > 0) && <p className="flex gap-2.5 items-start m-0 text-[14.5px] text-mut leading-[1.7]">
            <Icon name="chat" className="size-5 text-acc flex-none mt-[3px]" />
            <span>
              {t.product.notSure} <Link className="text-acc font-semibold" href="/skin-quiz">{t.product.quiz}</Link> {t.product.or} <Link className="text-acc font-semibold" href="/consultation">{t.product.askExpert}</Link>
            </span>
          </p>}
        </div>
      </div>

      {/* below the product: the ingredients, how to use and conflicts, when Strapi has them (the "معلومات المنتج"
          facts section was removed 2026-12-08, owner: "remove this section"; its facts are in the info column) */}
      {more && (
        <div className="pt-[34px] pb-4 [border-top:1px_solid_var(--line)] [&>section+section]:[border-top:1px_solid_var(--line)] [&>section+section]:pt-6">
          {p.ingredientInfo.length > 0 && (
            <section className={sec}>
              <h2 className={secH2}>{t.product.ingredientsTitle}</h2>
              <ul className="list-none m-0 p-0 [display:grid] grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-2.5 max-ph-l:grid-cols-[1fr]">
                {p.ingredientInfo.map((i) => (
                  <li key={i.slug} className="flex gap-2.5 p-3.5 rounded-[16px] bg-blush2 border border-line">
                    <Icon name="drop" className="size-5 text-acc flex-none mt-[3px]" />
                    <div>
                      <Link className="text-ink no-underline hover:text-acc" href={`/shop?ingredient=${i.slug}`}><b className="block">{i.name}</b></Link>
                      {i.whatItDoes && <span className="block text-[14px] text-mut leading-[1.7]">{i.whatItDoes}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {p.howToUse && (
            <section className={sec}>
              <h2 className={secH2}>{t.product.howToUse}</h2>
              <p className="m-0 leading-[1.9] max-w-[820px] flex gap-3 items-start p-4 rounded-[16px] bg-blush2 border border-line">{usage && <Icon name={usage} className="text-acc flex-none mt-[5px]" />}<span>{p.howToUse}</span></p>
            </section>
          )}
          {p.conflicts.length > 0 && (
            <section className={sec}>
              <h2 className={secH2}>{t.product.conflictsTitle}</h2>
              {p.conflicts.map((c, k) => (
                <div key={k} className="max-w-[820px] flex gap-2.5 bg-[color-mix(in_srgb,var(--warn)_12%,transparent)] rounded-[14px] p-3 text-[14.5px] mb-2">
                  <Icon name="alert" className="text-warn flex-none" />
                  <div>
                    {t.product.conflict.has} <b>{c.mine}</b>{t.common.sep}{t.product.conflict.avoid} <b>{c.other}</b>. {c.advice}
                  </div>
                </div>
              ))}
            </section>
          )}
        </div>
      )}

      <Suspense fallback={null}>
        <MoreProducts slug={p.slug} />
      </Suspense>

      {(brand || where) && (
        <nav className="pt-2 pb-[52px]" aria-label={t.product.keepShopping}>
          <h2 className="text-[21px] mb-3.5">{t.product.keepShopping}</h2>
          <div className="[display:grid] grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-3">
            {brand && (
              <Link href={`/brands/${brand.slug}`} className={moreCard}>
                <span className={`${moreArt} bg-white`}>
                  {brand.logo ? <Image className="w-full h-full object-contain py-1.5 px-2" src={brand.logo.url} alt="" width={brand.logo.width} height={brand.logo.height} sizes="96px" /> : <b className="text-[#a8174a] font-head">{initials(brand.name)}</b>}
                </span>
                <span className="flex-1">{t.product.allFromBrand(brand.name)}</span>
                <Icon name="chev" className={moreChev} />
              </Link>
            )}
            {where && (
              <Link href={`/categories/${where.cat.slug}`} className={moreCard}>
                <span className={`${moreArt} bg-blush2 text-acc`}><Icon name="spark" className="size-[22px]" /></span>
                <span className="flex-1">{t.product.allInCategory(where.cat.name)}</span>
                <Icon name="chev" className={moreChev} />
              </Link>
            )}
          </div>
        </nav>
      )}
    </>
  );
}

/**
 * Under the product: "منتجات ذات صلة", every product picked in Strapi's "Related products" field, in the admin's order,
 * as the offers cards (DealCard with the "تصفح المنتج" button) (owner, 2026-12-08: "display all related products").
 * Only those: with none picked the whole section, heading included, is hidden ("don't display anything without a
 * relation from Strapi"). No automatic fill-in from the category (CLAUDE.md §6).
 */
async function MoreProducts({ slug }: { slug: string }) {
  const t = await getT();
  const locale = await getLocale();
  const [related, catalog] = await Promise.all([loadRelated(slug, locale), loadCatalog(locale)]);
  const items = related.filter((p) => p.slug !== slug);
  if (!items.length) return null;
  return (
    <section className="mt-[26px] mb-9" aria-labelledby="more-title">
      <h2 id="more-title" className="text-[21px] mb-3.5">{t.product.relatedTitle}</h2>
      {/* three per row on desktop (the [display:grid] stops at 900px), two on phones */}
      <div className="[display:grid] grid-cols-[repeat(auto-fill,minmax(min(100%,250px),1fr))] gap-[18px] max-w-[900px] max-ph:grid-cols-[repeat(2,minmax(0,1fr))] max-ph:gap-2.5">
        {items.map((p) => (
          <DealCard key={p.slug} p={toMetaCard(p, catalog)} explore sizes="(max-width: 480px) 50vw, 300px" />
        ))}
      </div>
    </section>
  );
}

function ProductSkeleton() {
  return (
    <div className={`${pd} mt-13`} aria-hidden="true">
      <div className="relative aspect-square rounded-[28px] overflow-hidden bg-tile border border-line isolate max-ph-l:rounded-[22px]" />
      <div className={info}>
        <div className="h-10 w-[70%] bg-tile rounded-[12px]" />
        <div className="h-8 w-[40%] bg-tile rounded-[12px]" />
      </div>
    </div>
  );
}
