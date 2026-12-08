import Image from "next/image";
import Link from "@/components/Link";
import { brandShowcase, bundlePrice, railAllHref, railProducts } from "@/lib/catalog";
import type { CatalogVM, HomeSectionVM, MenuLink } from "@/lib/mappers";
import { toCard } from "@/lib/mappers";
import { Icon } from "../Icon";
import { Price } from "../Price";
import { ProductImage } from "../ProductImage";
import { RichText } from "../RichText";
import { SvgIcon } from "../SvgIcon";
import { BrandShowcase } from "./BrandShowcase";
import { Hero } from "./Hero";
import { BundleAddButton } from "./BundleAddButton";
import { LearnMagazine } from "./LearnMagazine";
import { NewsletterForm } from "./NewsletterForm";
import { ProductShelf } from "./ProductShelf";
import { WhyUs } from "./WhyUs";
import { getT } from "@/lib/locale-server";

type Of<K extends HomeSectionVM["kind"]> = Extract<HomeSectionVM, { kind: K }>;

/* concern grid: white concern cards (icon bubble, editorial number, arrow), the quiz as the raspberry card.
   Phones: concern cards stay compact (name + action); the quiz card keeps its line. */
const CT =
  "group/ct relative flex-1 flex flex-col gap-2 min-h-[196px] p-5 overflow-hidden rounded-[22px] border no-underline [transition:transform_0.22s,box-shadow_0.22s,border-color_0.22s] motion-safe:hover:[transform:translateY(-4px)] max-lap-s:min-h-[180px] max-lap-s:p-[18px] max-tab:min-h-0 max-tab:p-3.5 max-tab:gap-1.5 max-tab:rounded-[18px] motion-reduce:[transition:none]";
const CICO =
  "[display:grid] place-items-center size-14 mb-1.5 rounded-[18px] [transition:transform_0.3s_cubic-bezier(0.2,0.8,0.2,1),background_0.22s,color_0.22s] motion-safe:group-hover/ct:[transform:rotate(-6deg)_scale(1.06)] [&_svg]:size-[30px] [&_svg]:stroke-current [&_svg]:fill-none [&_svg]:[stroke-width:1.6] [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round] max-tab:size-[46px] max-tab:rounded-[14px] max-tab:mb-1 max-tab:[&_svg]:size-[26px] motion-reduce:[transition:none]";
const CNAME = "[font:600_17px/1.4_var(--font-head)] max-tab:text-[15px]";
const CDESC = "text-[14px] leading-[1.65] max-tab:text-[13px]";
const CFOOT = "flex items-center justify-between gap-2 mt-auto pt-2.5";
const CSMALL = "text-[14px] font-medium max-tab:text-[13px]";
const CARROW =
  "[display:grid] place-items-center size-[38px] flex-none rounded-[50%] border [transition:background_0.22s,color_0.22s,border-color_0.22s,transform_0.22s] motion-safe:group-hover/ct:[transform:translateX(calc(4px_*_var(--x-fwd)))] max-tab:size-8 motion-reduce:[transition:none]";
const CARROW_ICO = "size-[18px] [transform:rotate(var(--fwd))]";

const More = ({ link }: { link: MenuLink | null }) => (link ? <Link className="more" href={link.href}>{link.label}</Link> : null);
const Head = ({ title, subtitle, level = 2 }: { title: string; subtitle?: string | null; level?: 1 | 2 }) => {
  const H = level === 1 ? "h1" : "h2";
  return (
    <div>
      <H>{title}</H>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
};

/**
 * "شو مشكلة بشرتك؟": one card per concern (icon bubble, number, name, optional description, count or "see solutions")
 * and, as the last card, the section link (the skin quiz) highlighted, so 7 concerns + 1 fill an even 4×2 / 2×4 grid.
 */
async function Concerns({ x, catalog }: { x: Of<"concerns">; catalog: CatalogVM }) {
  const t = await getT();
  const list = x.concerns.length ? x.concerns.map((s) => catalog.concerns.find((c) => c.slug === s)).filter((c) => !!c) : catalog.concerns;
  if (!list.length) return null;
  const counts = new Map<string, number>();
  for (const p of catalog.products) for (const c of p.concerns) counts.set(c, (counts.get(c) ?? 0) + 1);
  return (
    <section className="band" aria-labelledby="home-concerns-title">
      <div className="wrap">
        {/* soft panel */}
        <div className="p-[clamp(22px,3.4vw,40px)] rounded-[28px] bg-blush2 border border-line">
          <div className="max-w-[640px] mb-6">
            <h2 id="home-concerns-title">{x.title}</h2>
            {x.subtitle && <p className="mt-1.5 mx-0 mb-0 text-mut">{x.subtitle}</p>}
          </div>
          <ul className="list-none m-0 p-0 [display:grid] grid-cols-4 auto-rows-[1fr] gap-3.5 max-tab:grid-cols-2 max-tab:auto-rows-auto max-tab:gap-2.5">
            {list.map((c, i) => {
              const n = counts.get(c.slug) ?? 0;
              return (
                <li key={c.slug} className="flex min-w-0">
                  <Link className={`${CT} bg-card border-line text-ink hover:border-[color-mix(in_srgb,var(--acc)_40%,var(--line))] hover:shadow-[0_16px_34px_rgba(40,10,25,0.1)]`} href={`/concerns/${c.slug}`}>
                    <span
                      className="absolute top-3.5 inset-e-[18px] [font:600_30px/1_var(--font-head)] tracking-[-0.02em] text-[color-mix(in_srgb,var(--acc)_14%,transparent)] [transition:color_0.22s] group-hover/ct:text-[color-mix(in_srgb,var(--acc)_32%,transparent)] max-tab:text-[22px] max-tab:top-3 max-tab:inset-e-3 motion-reduce:[transition:none]"
                      aria-hidden="true"
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className={`${CICO} bg-blush text-acc group-hover/ct:bg-acc group-hover/ct:text-acc-ink`}><SvgIcon markup={c.iconSvg} /></span>
                    <b className={CNAME}>{c.name}</b>
                    {c.description && <span className={`${CDESC} text-mut line-clamp-2 max-tab:hidden`}>{c.description}</span>}
                    <span className={CFOOT}>
                      {/* a zero count reads like an empty shelf, so it only shows once the concern has products */}
                      <small className={`${CSMALL} text-acc`}>{n > 0 ? t.common.products(n) : t.concernsHome.explore}</small>
                      <span className={`${CARROW} border-line text-acc group-hover/ct:bg-acc group-hover/ct:border-acc group-hover/ct:text-acc-ink`} aria-hidden="true"><Icon name="chev" className={CARROW_ICO} /></span>
                    </span>
                  </Link>
                </li>
              );
            })}
            {x.link && (
              <li className="flex min-w-0">
                {/* the quiz card */}
                <Link
                  className={`${CT} bg-[linear-gradient(150deg,#a8174a,#7a0f36)] border-transparent text-white hover:shadow-[0_16px_34px_rgba(122,15,54,0.35)] after:content-[''] after:absolute after:-inset-e-15 after:bottom-[-70px] after:size-[190px] after:rounded-[50%] after:bg-[radial-gradient(circle,rgba(255,255,255,0.2),transparent_70%)] after:pointer-events-none`}
                  href={x.link.href}
                >
                  <span className={`${CICO} bg-[rgba(255,255,255,0.16)] text-white group-hover/ct:bg-white group-hover/ct:text-[#a8174a]`}><Icon name="spark" /></span>
                  <b className={CNAME}>{x.link.label}</b>
                  <span className={`${CDESC} text-[rgba(255,255,255,0.85)] line-clamp-3 max-tab:line-clamp-4`}>{t.concernsHome.quizText}</span>
                  <span className={CFOOT}>
                    <small className={`${CSMALL} text-white`}>{t.concernsHome.quizGo}</small>
                    <span className={`${CARROW} border-[rgba(255,255,255,0.4)] text-white group-hover/ct:bg-white group-hover/ct:border-white group-hover/ct:text-[#a8174a]`} aria-hidden="true"><Icon name="chev" className={CARROW_ICO} /></span>
                  </span>
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}

async function ProductRail({ x, catalog }: { x: Of<"rail">; catalog: CatalogVM }) {
  const items = railProducts(catalog, x.source, x.products, x.limit);
  if (!items.length) return null;
  const t = await getT();
  return (
    <ProductShelf
      title={x.title}
      subtitle={x.subtitle}
      more={x.link ?? { label: t.rail.seeAll, href: railAllHref(x.source), highlight: false }}
      products={items.map(toCard)}
    />
  );
}

function Features({ x }: { x: Of<"features"> }) {
  if (!x.items.length) return null;
  return <WhyUs title={x.title} subtitle={x.subtitle} items={x.items} />;
}

export function BundleCard({ bundle, catalog, label }: { bundle: CatalogVM["bundles"][number]; catalog: CatalogVM; label: string }) {
  const by = new Map(catalog.products.map((p) => [p.slug, p]));
  const coupon = catalog.settings.bundleCoupon;
  const { items, total, price } = bundlePrice(bundle, by, coupon?.percent ?? 0);
  if (!items.length) return null;
  return (
    <div className="bg-card border border-line rounded-[20px] p-[18px] flex flex-col gap-3">
      <div className="flex bg-tile rounded-[14px] p-1.5 justify-center [&>*]:w-[25%] [&>*]:h-auto [&>*]:aspect-[1]">
        {items.map((p) => <ProductImage key={p.slug} image={p.image} bottle={p.bottle} sizes="80px" />)}
      </div>
      <h3>{bundle.title}</h3>
      {bundle.description && <p className="m-0 text-mut text-[15px]">{bundle.description}</p>}
      <ul className="m-0 ps-[18px] text-[14.5px]">
        {items.map((p) => <li key={p.slug}><Link href={`/products/${p.slug}`}>{p.name}</Link></li>)}
      </ul>
      <div className="flex justify-between items-center gap-2.5 mt-auto flex-wrap">
        <Price price={total} finalPrice={price} discountPercent={price < total ? 1 : 0} />
        <BundleAddButton slugs={items.filter((p) => p.stock !== "out").map((p) => p.slug)} label={label} coupon={coupon?.code ?? null} />
      </div>
    </div>
  );
}

async function Bundles({ x, catalog }: { x: Of<"bundles">; catalog: CatalogVM }) {
  const t = await getT();
  const list = (x.bundles.length ? x.bundles.map((slug) => catalog.bundles.find((b) => b.slug === slug)).filter((b) => !!b) : catalog.bundles).slice(0, x.limit);
  if (!list.length) return null;
  return (
    <section className="band">
      <div className="wrap">
        <div className="sh"><Head title={x.title} subtitle={x.subtitle} /><More link={x.link} /></div>
        <div className="[display:grid] grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
          {list.map((b) => <BundleCard key={b.slug} bundle={b} catalog={catalog} label={t.bundle.add} />)}
        </div>
      </div>
    </section>
  );
}

function Brands({ x, catalog }: { x: Of<"brands">; catalog: CatalogVM }) {
  const { brands, tabs } = brandShowcase(catalog, x.brands);
  if (!brands.length) return null;
  return <BrandShowcase title={x.title} subtitle={x.subtitle} link={x.link} brands={brands} tabs={x.showTabs ? tabs : []} total={catalog.brands.length} />;
}

export async function ArticleCard({ a }: { a: CatalogVM["articles"][number] }) {
  const t = await getT();
  return (
    <Link className="group/ar bg-card border border-line rounded-[20px] overflow-hidden flex flex-col no-underline [transition:border-color_0.2s] hover:border-acc" href={`/learn/${a.slug}`}>
      <span className="h-[130px] bg-blush [display:grid] place-items-center w-full">
        {a.cover ? (
          <Image className="w-full h-full object-cover" src={a.cover.url} alt="" width={a.cover.width} height={a.cover.height} sizes="(max-width: 600px) 100vw, 400px" />
        ) : (
          <SvgIcon markup={a.iconSvg} className="size-[60px] stroke-acc fill-none [stroke-width:1.4] [stroke-linecap:round]" />
        )}
      </span>
      <span className="p-4">
        {a.tag && <small className="text-acc font-semibold">{t.article.meta(a.tag, a.readMinutes)}</small>}
        <h3 className="my-1.5 mx-0 group-hover/ar:text-acc">{a.title}</h3>
        {a.excerpt && <p className="m-0 text-mut text-[15px]">{a.excerpt.length > 90 ? `${a.excerpt.slice(0, 90)}…` : a.excerpt}</p>}
      </span>
    </Link>
  );
}

/** The homepage dynamic zone, in the order set in Strapi. */
export function HomeSections({ sections, catalog }: { sections: HomeSectionVM[]; catalog: CatalogVM }) {
  return (
    <>
      {sections.map((x, i) => {
        switch (x.kind) {
          case "text":
            return (
              <section key={i} className={i === 0 ? "band pt-2" : "band pt-0"}>
                <div className="wrap">
                  <div className="prose max-w-[760px]">
                    {x.title && <h2 className="mb-3">{x.title}</h2>}
                    <RichText blocks={x.body} />
                  </div>
                </div>
              </section>
            );
          case "hero": return <Hero key={i} x={x} catalog={catalog} />;
          case "concerns": return <Concerns key={i} x={x} catalog={catalog} />;
          case "rail": return <ProductRail key={i} x={x} catalog={catalog} />;
          case "features": return <Features key={i} x={x} />;
          case "bundles": return <Bundles key={i} x={x} catalog={catalog} />;
          case "brands": return <Brands key={i} x={x} catalog={catalog} />;
          case "articles": return <LearnMagazine key={i} x={x} catalog={catalog} />;
          case "newsletter":
            return (
              <section key={i} className="band pt-0">
                <div className="wrap">
                  <NewsletterForm copy={{ title: x.title, text: x.text, placeholder: x.placeholder, button: x.button, successTitle: x.successTitle, successText: x.successText }} />
                </div>
              </section>
            );
        }
      })}
    </>
  );
}
