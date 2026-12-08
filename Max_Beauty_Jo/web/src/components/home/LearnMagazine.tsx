import Image from "next/image";
import Link from "@/components/Link";
import type { CatalogVM, HomeSectionVM } from "@/lib/mappers";
import { getT } from "@/lib/locale-server";
import { Icon } from "../Icon";
import { SvgIcon } from "../SvgIcon";

type ArticlesSection = Extract<HomeSectionVM, { kind: "articles" }>;

/**
 * Homepage "Learn about your skin" (home.articles), laid out like a magazine front page (owner's pick, 2026-12-04):
 * the first article is a large cover story, the others a numbered list beside it, and the section's link
 * (the ingredient dictionary) closes the list. Articles: the ones picked in Strapi, in that order, else all; up to `limit`.
 */
export async function LearnMagazine({ x, catalog }: { x: ArticlesSection; catalog: CatalogVM }) {
  const picked = x.articles.length ? x.articles.map((slug) => catalog.articles.find((a) => a.slug === slug)).filter((a) => !!a) : catalog.articles;
  const [lead, ...rest] = picked.slice(0, Math.max(1, x.limit));
  if (!lead) return null;
  const t = await getT();
  return (
    <section className="band pt-0" aria-labelledby="learn-title">
      <div className="wrap">
        <div className="sh">
          <div>
            <h2 id="learn-title">{x.title}</h2>
            {x.subtitle && <p>{x.subtitle}</p>}
          </div>
        </div>
        <div className={`[display:grid] gap-7 items-stretch ${rest.length || x.link ? "grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] max-lap-s:grid-cols-[minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)] max-w-[760px]"}`}>
          {/* cover story */}
          <Link
            className="group/lead flex flex-col overflow-hidden rounded-[26px] border border-line bg-card no-underline text-ink [transition:box-shadow_0.25s,border-color_0.25s] hover:border-[color-mix(in_srgb,var(--acc)_40%,var(--line))] hover:shadow-[0_18px_40px_rgba(40,10,25,0.1)] motion-reduce:[transition:none]"
            href={`/learn/${lead.slug}`}
          >
            <span className="relative [display:grid] place-items-center h-[220px] overflow-hidden bg-[radial-gradient(120%_120%_at_85%_10%,#fde9e4_0%,var(--blush)_45%,#f3cfc8_100%)] max-tab-xs:h-[170px]" aria-hidden="true">
              {lead.cover ? (
                <Image src={lead.cover.url} alt="" fill sizes="(max-width: 1000px) 100vw, 620px" className="object-cover" />
              ) : (
                <>
                  <i className="absolute rounded-[50%] [border:1.5px_solid_color-mix(in_srgb,var(--acc)_22%,transparent)] size-[260px]" />
                  <i className="absolute rounded-[50%] [border:1.5px_solid_color-mix(in_srgb,var(--acc)_22%,transparent)] size-[170px] bg-[rgba(255,255,255,0.55)]" />
                  <SvgIcon
                    markup={lead.iconSvg}
                    className="relative size-[84px] stroke-acc fill-none [stroke-width:1.3] [stroke-linecap:round] [stroke-linejoin:round] [transition:transform_0.4s_cubic-bezier(0.2,0.8,0.2,1)] motion-safe:group-hover/lead:[transform:scale(1.08)_rotate(-4deg)] motion-reduce:[transition:none]"
                  />
                </>
              )}
            </span>
            <span className="flex flex-col gap-2.5 flex-1 pt-[22px] px-[26px] pb-6 max-tab-xs:p-[18px]">
              {lead.tag && <span className="inline-block self-start py-1 px-3 rounded-[999px] text-[13px] font-semibold bg-blush text-acc">{lead.tag}</span>}
              <h3 className="text-[length:clamp(21px,2.2vw,26px)] leading-[1.4] m-0">{lead.title}</h3>
              {lead.excerpt && <p className="m-0 text-mut leading-[1.85] line-clamp-3">{lead.excerpt}</p>}
              <span className="flex items-center justify-between gap-3 mt-auto pt-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-mut text-[14px]">
                  <Icon name="clock" className="size-[17px]" />
                  {t.article.minutes(lead.readMinutes)}
                </span>
                <span className="inline-flex items-center gap-1.5 min-h-10 py-[9px] px-4 rounded-[999px] bg-acc text-acc-ink text-[14px] font-semibold [transition:filter_0.2s] group-hover/lead:[filter:brightness(1.1)] motion-reduce:[transition:none]">
                  {t.article.read}
                  <Icon name="chev" className="size-4 [transform:rotate(var(--fwd))]" />
                </span>
              </span>
            </span>
          </Link>
          {(rest.length > 0 || x.link) && (
            // numbered list + dictionary
            <div className="flex flex-col gap-3.5">
              {rest.length > 0 && (
                <ol className="list-none m-0 p-0 flex flex-col flex-1 max-lap-s:flex-none">
                  {rest.map((a, i) => (
                    // rows share the cover story's height evenly
                    <li key={a.slug} className="flex flex-1 [li+&]:[border-top:1px_solid_var(--line)] max-lap-s:flex-none">
                      <Link
                        className="group/row flex-1 [display:grid] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-[18px] py-[22px] px-3.5 min-h-24 no-underline text-ink rounded-[16px] [transition:background_0.2s] hover:bg-blush2 max-tab-xs:gap-3 max-tab-xs:py-[18px] max-tab-xs:px-2 max-tab-xs:min-h-0 motion-reduce:[transition:none]"
                        href={`/learn/${a.slug}`}
                      >
                        <span
                          className="[font:600_46px/1_var(--font-head)] tracking-[-0.03em] text-transparent [-webkit-text-stroke:1.5px_color-mix(in_srgb,var(--acc)_55%,transparent)] [transition:color_0.25s] group-hover/row:text-acc group-hover/row:[-webkit-text-stroke-color:var(--acc)] max-tab-xs:text-[36px] motion-reduce:[transition:none]"
                          aria-hidden="true"
                        >
                          {String(i + 2).padStart(2, "0")}
                        </span>
                        <span>
                          {a.tag && <small className="block text-acc font-semibold text-[13.5px] mb-1">{t.article.meta(a.tag, a.readMinutes)}</small>}
                          <h3 className="m-0 text-[18px] leading-[1.45] max-tab-xs:text-[16px]">{a.title}</h3>
                        </span>
                        <Icon
                          name="chev"
                          className="size-5 text-acc [transform:rotate(var(--fwd))] [transition:transform_0.25s] motion-safe:group-hover/row:[transform:rotate(var(--fwd))_translateY(4px)] motion-reduce:[transition:none]"
                        />
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
              {x.link && (
                <Link
                  className="flex items-center gap-3.5 mt-auto py-4 px-[18px] rounded-[18px] bg-blush2 [border:1px_dashed_color-mix(in_srgb,var(--acc)_35%,var(--line))] no-underline text-ink [transition:background_0.2s] hover:bg-blush motion-reduce:[transition:none]"
                  href={x.link.href}
                >
                  <Icon name="search" className="size-[22px] text-acc flex-none" />
                  <span>
                    <b className="block font-head">{x.link.label}</b>
                    <small className="text-mut text-[13.5px]">{t.learn.search}</small>
                  </span>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
