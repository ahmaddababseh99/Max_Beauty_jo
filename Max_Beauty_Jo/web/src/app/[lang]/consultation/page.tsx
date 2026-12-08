import type { Metadata } from "next";
import { Breadcrumb } from "@/components/Breadcrumb";
import { ConsultForm } from "@/components/consult/ConsultForm";
import { Icon } from "@/components/Icon";
import { Sparkle } from "@/components/newhome/Sparkle";
import { loadCatalog, loadChrome, loadConsultPage } from "@/lib/data";
import { getLocale, getT } from "@/lib/locale-server";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const [page, chrome] = await Promise.all([loadConsultPage(locale), loadChrome(locale)]);
  if (!page.title) return {};
  return pageMetadata({
    locale, path: "/consultation", chrome,
    title: page.seo.title ?? page.title,
    description: page.seo.description ?? page.intro,
    image: page.seo.image, canonical: page.seo.canonical,
  });
}

/**
 * /consultation (redesign 2026-12-06): the title and intro, "how it works" as a short chat (the customer's message,
 * then the store's two replies and a typing indicator), the page's channels from Strapi as cards, and the request form
 * (→ Strapi "Consultation requests") in a sticky card beside them. Content: Consultation page single type.
 */
/* the chat: the customer writes from the start side, the store replies from the other; each bubble rises in after the
   one before it, then the store's typing dots (nothing moves with reduced motion) */
const BUBBLE =
  "max-w-[82%] py-[11px] px-[15px] text-[15px] leading-[1.65] opacity-0 animate-[consult-bubble_0.45s_ease-out_forwards] nth-2:[animation-delay:0.5s] nth-3:[animation-delay:1s] motion-reduce:opacity-100 motion-reduce:animate-none";
const DOT =
  "size-[7px] rounded-[50%] bg-acc animate-[consult-dot_1.2s_ease-in-out_infinite] nth-2:[animation-delay:0.15s] nth-3:[animation-delay:0.3s] motion-reduce:animate-none motion-reduce:opacity-60";

export default async function ConsultationPage() {
  const locale = await getLocale();
  const t = await getT();
  const [page, catalog] = await Promise.all([loadConsultPage(locale), loadCatalog(locale)]);
  const [ask, ...replies] = t.consult.steps;
  return (
    <div className="wrap">
      <Breadcrumb items={[{ label: page.title }]} />
      <div className="[display:grid] grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-[clamp(24px,4vw,48px)] [align-items:start] pt-2 pb-16 max-tab-l:grid-cols-[minmax(0,1fr)]">
        <div>
          <h1 className="m-0 text-[clamp(30px,3.8vw,46px)] leading-[1.25]">{page.title}</h1>
          {page.intro && <p className="lead mt-3.5 mb-[26px]">{page.intro}</p>}

          {/* how it works: a short chat on a dotted blush panel */}
          <section
            className="relative pt-[18px] px-[18px] pb-5 border border-line rounded-[24px] [background:radial-gradient(circle_at_1px_1px,color-mix(in_srgb,var(--acc)_12%,transparent)_1px,transparent_0)_0_0_/_18px_18px,var(--blush2)]"
            aria-labelledby="consult-how"
          >
            <h2 id="consult-how" className="flex items-center gap-2.5 mb-4 pb-3.5 border-b border-b-line text-[16px]">
              <span className="[display:grid] place-items-center size-9 rounded-[50%] bg-acc text-acc-ink" aria-hidden="true"><Sparkle className="w-[18px]" /></span>
              {t.consult.howTitle}
            </h2>
            <ol className="flex flex-col gap-2.5 m-0 p-0 list-none">
              <li className={`${BUBBLE} self-start rounded-ss-[6px] rounded-se-[18px] rounded-es-[18px] rounded-ee-[18px] bg-card border border-line`}>{ask}</li>
              {replies.map((r, i) => (
                <li key={i} className={`${BUBBLE} self-end rounded-ss-[18px] rounded-se-[6px] rounded-es-[18px] rounded-ee-[18px] bg-acc text-acc-ink`}>{r}</li>
              ))}
            </ol>
            <span
              className="flex gap-1 w-fit mt-2.5 ms-auto py-2.5 px-3.5 rounded-[18px] bg-[color-mix(in_srgb,var(--acc)_14%,var(--card))] opacity-0 animate-[consult-bubble_0.4s_ease-out_1.5s_forwards] motion-reduce:opacity-100 motion-reduce:animate-none"
              aria-hidden="true"
            >
              <i className={DOT} /><i className={DOT} /><i className={DOT} />
            </span>
          </section>

          {/* the page's channels (Strapi) */}
          {page.channels.length > 0 && (
            <ul className="[display:grid] gap-2.5 mt-[18px] mb-0 p-0 list-none">
              {page.channels.map((ch, i) => (
                <li key={i} className="flex items-start gap-3.5 py-3.5 px-4 border border-line rounded-[18px] bg-card">
                  {ch.icon && (
                    <span className="flex-none [display:grid] place-items-center size-10 rounded-[12px] bg-blush text-acc">
                      <Icon name={ch.icon} className="size-5" />
                    </span>
                  )}
                  <div>
                    <b className="block text-[15.5px]">{ch.title}</b>
                    {ch.text && <p className="mt-0.5 mb-0 text-mut text-[14px] leading-[1.6]">{ch.text}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="sticky top-[130px] max-tab-l:static">
          <ConsultForm
            title={page.formTitle}
            concerns={catalog.concerns.map((c) => ({ name: c.name, iconSvg: c.iconSvg }))}
            successTitle={page.successTitle}
            successText={page.successText}
          />
        </div>
      </div>
    </div>
  );
}
