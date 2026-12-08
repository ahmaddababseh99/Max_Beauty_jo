"use client";

import Link from "@/components/Link";
import { useEffect, useRef, useState } from "react";
import { OPEN_CART_EVENT } from "@/lib/events";
import { money, percent } from "@/lib/format";
import type { ConflictVM, ProductCardVM, QuizVM } from "@/lib/mappers";
import type { StepKey } from "@/lib/routine";
import { addToCart, setCoupon } from "@/lib/saved";
import { toast } from "@/lib/toast";
import { Icon } from "../Icon";
import { ProductCard } from "../ProductCard";
import { ProductImage } from "../ProductImage";
import { SvgIcon } from "../SvgIcon";
import { useLocale, useT } from "@/components/LocaleProvider";

interface RoutineResult {
  am: { step: StepKey; product: ProductCardVM }[];
  pm: { step: StepKey; product: ProductCardVM }[];
  slugs: string[];
  conflicts: ConflictVM[];
  price: { total: number; price: number; coupon: { code: string; percent: number } | null; anyOwnDiscount: boolean; priced: string[] };
  goal: string | null;
  /** every product for the concern answer, best fit first */
  matches: ProductCardVM[];
}

type Answers = Record<string, string>;
type Picks = { state: "loading" } | { state: "ready"; products: ProductCardVM[] } | { state: "error" };

/**
 * The skin quiz: one question at a time (from Strapi). Picking an answer moves straight on to the next question (owner
 * 2026-12-08: "when I click any answer move to the next one without clicking التالي", then "remove التالي", then "make
 * it faster": no pause): there is no "next" button, only "back" from the 2nd question. The last
 * question doesn't move on by itself: its products show under the answers, and "شوف روتينك" finishes. No products while
 * answering (owner's request 2026-12-06): only the last question shows 3 products for all the answers (from
 * /api/quiz/suggest) at the end of the page, and its budget answers show their price range (Store settings).
 * After the last question: the morning and evening routine built on the server, then every product for the customer's
 * concern to choose from (12 at a time, "show more").
 * Phones: on the last question back / "شوف روتينك" sit in a bar at the bottom of the screen, and picking a budget brings
 * its products into view.
 */
const MORE = 12;

/* styles (ported from the demo: .qz .prog .qopts .qo .rt .step …) */
const QZ = "mx-auto pt-8 pb-16";
const PROG = "h-1.5 bg-line rounded-[3px] overflow-hidden";
const PROG_BAR = "block h-full bg-acc transition-[width] duration-300";
/** the question / result heading: focus moves to it for screen readers; a heading isn't a control, so no ring */
const H1 = "text-[clamp(26px,3.4vw,38px)] focus:[outline:none]";
const SPARK = "w-[15px] h-[18px] text-acc flex-none";
const SOON = "flex items-start gap-2 mt-3.5 mb-0 py-3 px-3.5 rounded-[14px] bg-blush text-[14.5px] leading-[1.6]";
const SOON_ICO = "size-[18px] flex-none mt-[3px] text-acc";
/** the 3 picks: one column of rows on phones */
const CARDS = "list-none m-0 p-0 [display:grid] grid-cols-[repeat(3,minmax(0,1fr))] gap-3.5 max-ph-l:grid-cols-[1fr] max-ph-l:gap-2.5";
const STEP_SMALL = "text-mut block text-[13px]";

export function QuizView({ quiz, deliveryTime, budget }: { quiz: QuizVM; deliveryTime: string; budget: { ecoMax: number; midMax: number } }) {
  const locale = useLocale();
  const t = useT();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [result, setResult] = useState<RoutineResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picks, setPicks] = useState<Picks | null>(null);
  /** how many of the concern's products the result shows; "show more" adds MORE and focuses the first new one */
  const [showing, setShowing] = useState(MORE);
  const moreList = useRef<HTMLUListElement>(null);
  const focusAt = useRef<number | null>(null);
  const cache = useRef(new Map<string, ProductCardVM[]>());
  const heading = useRef<HTMLHeadingElement>(null);
  const picksRef = useRef<HTMLElement>(null);
  /** set by a tap on an answer on a phone: scroll its products into view once they are on the page */
  const reveal = useRef(false);
  const n = quiz.questions.length;
  const done = step >= n;
  const q = done ? null : quiz.questions[step];
  const answered = q ? answers[q.key] : undefined;

  // move focus to the new question / the result for keyboard and screen-reader users (not on arrival: the page
  // starts at the top anyway)
  const focusedAt = useRef<{ step: number; result: RoutineResult | null }>({ step: 0, result: null });
  useEffect(() => {
    if (focusedAt.current.step === step && focusedAt.current.result === result) return;
    focusedAt.current = { step, result };
    heading.current?.focus();
  }, [step, result]);

  // products only on the last question: for all the answers so far (the budget too once picked)
  const upTo = q && step === n - 1 ? Object.fromEntries(quiz.questions.filter((x) => answers[x.key]).map((x) => [x.key, answers[x.key]])) : null;
  const picksKey = upTo && Object.keys(upTo).length ? JSON.stringify(upTo) : null;
  useEffect(() => {
    if (!picksKey) return;
    const hit = cache.current.get(picksKey);
    const ctrl = new AbortController();
    // in a callback, not the effect body: the cached list shows at once, a new one after "loading"
    queueMicrotask(() => !ctrl.signal.aborted && setPicks(hit ? { state: "ready", products: hit } : { state: "loading" }));
    if (hit) return () => ctrl.abort();
    fetch(`/api/quiz/suggest?locale=${locale}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers: JSON.parse(picksKey) }), signal: ctrl.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const j = (await r.json()) as { products: ProductCardVM[] };
        cache.current.set(picksKey, j.products);
        setPicks({ state: "ready", products: j.products });
      })
      .catch((e: Error) => e.name !== "AbortError" && setPicks({ state: "error" }));
    return () => ctrl.abort();
  }, [picksKey, locale]);

  // phones: the products of a new answer are below the options, so bring them up (the bar with "شوف روتينك" stays in reach)
  useEffect(() => {
    const el = picksRef.current;
    if (!picksKey || !reveal.current || !el) return;
    reveal.current = false;
    const hdr = document.querySelector("header");
    // a sticky header will cover the top of the screen by its height (the announcement bar above it scrolls away)
    const under = hdr && ["sticky", "fixed"].includes(getComputedStyle(hdr).position) ? hdr.getBoundingClientRect().height : 0;
    const y = el.getBoundingClientRect().top;
    if (y > innerHeight * 0.55) {
      window.scrollTo({ top: scrollY + y - under - 12, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }, [picksKey]);

  useEffect(() => {
    if (!done) return;
    const ctrl = new AbortController();
    fetch(`/api/quiz?locale=${locale}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers }), signal: ctrl.signal })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j?.error?.message ?? t.checkout.unavailable);
        setResult(j);
      })
      .catch((e: Error) => e.name !== "AbortError" && setError(e.message));
    return () => ctrl.abort();
  }, [done, answers, locale, t]);

  useEffect(() => {
    const i = focusAt.current;
    if (i === null) return;
    focusAt.current = null;
    moreList.current?.children[i]?.querySelector<HTMLElement>('a[href*="/products/"]')?.focus();
  }, [showing]);

  const go = (to: number) => {
    reveal.current = false;
    // the picks stay: a new question without an answer yet has the same answers so far (same products), and when
    // the answers so far differ, the effect above loads theirs
    setStep(to);
  };
  const restart = () => {
    setAnswers({});
    setResult(null);
    setError(null);
    setShowing(MORE);
    go(0);
  };

  // "لغاية 12 د.أ للمنتج" / "من 12 لـ 25 د.أ" / "أكثر من 25 د.أ" under the budget answers
  const jd = (x: number) => `${percent(x)} ${t.money.currency}`;
  const range = (v: string) =>
    v === "eco" ? t.quiz.budgetRange.eco(jd(budget.ecoMax)) : v === "mid" ? t.quiz.budgetRange.mid(percent(budget.ecoMax), jd(budget.midMax)) : v === "prem" ? t.quiz.budgetRange.prem(jd(budget.midMax)) : null;

  if (q) {
    const last = step === n - 1;
    // "see all": the shop filtered by the skin type and concern answered so far
    const shop = new URLSearchParams(Object.entries({ skin: upTo?.skin, concern: upTo?.concern }).filter((e): e is [string, string] => !!e[1])).toString();
    const shown = picks?.state === "ready" ? picks.products : [];
    const anyPriced = shown.some((p) => p.priced);
    return (
      // phones: on the last question back / "شوف روتينك" become a bar at the bottom of the screen, after the products
      // (still first in the reading order); on the other questions "back" just sits under the answers
      <div className={`${QZ} max-w-[780px] max-ph-l:flex max-ph-l:flex-col`}>
        <div className={`${PROG} mb-[22px] max-ph-l:mb-2`} role="progressbar" aria-valuemin={0} aria-valuemax={n} aria-valuenow={step} aria-label={quiz.title}>
          <b className={PROG_BAR} style={{ width: `${(step / n) * 100}%` }} />
        </div>
        <p className="note">{t.quiz.progress(step + 1, n)}</p>
        <h1 ref={heading} tabIndex={-1} className={H1}>{q.title}</h1>
        {q.hint && <p className="lead mt-2.5 mx-0 mb-0">{q.hint}</p>}
        {/* the answers as cards of one height per row (owner 2026-12-08: "the cards don't match together"): two a row for
            2 or 4 answers, else three, a short last row centred; phones: two a row (a lone last one takes the row), so
            the products come into view sooner */}
        <ul
          className="flex flex-wrap justify-center gap-3 mt-[22px] p-0 list-none max-ph-l:gap-2.5 max-ph-l:mt-[18px]"
          style={{ "--qcols": q.options.length === 2 || q.options.length === 4 ? 2 : Math.min(3, q.options.length) } as React.CSSProperties}
        >
          {q.options.map((o) => (
            <li
              key={o.value}
              className="flex [flex:0_0_calc((100%_-_(var(--qcols)_-_1)_*_12px)_/_var(--qcols))] min-w-0 max-ph-l:[flex-basis:calc((100%_-_10px)_/_2)] max-ph-l:last:odd:[flex-basis:100%]"
            >
              <button
                type="button"
                // pressed: marked the moment the finger or button goes down; hover only on devices that hover (on phones
                // it stuck on the card under the finger in the next question)
                className={`flex-1 w-full text-start p-[18px] rounded-[18px] border-[1.5px] flex flex-col gap-1 min-h-[84px] [touch-action:manipulation] [transition:border-color_0.12s,background_0.12s] relative cursor-pointer can-hover:hover:border-acc can-hover:hover:bg-blush2 active:border-acc active:bg-blush2 active:[transition:none] max-ph-l:p-3.5 max-ph-l:min-h-0 max-ph-l:rounded-[16px] ${answered === o.value ? "border-acc bg-blush2" : "border-line bg-card"}`}
                aria-pressed={answered === o.value}
                onClick={() => {
                  setAnswers((a) => ({ ...a, [q.key]: o.value }));
                  if (last) {
                    reveal.current = matchMedia("(max-width: 560px)").matches;
                    return;
                  }
                  // straight on to the next question (owner 2026-12-08: "make it faster"; it waited 160 ms for the tick);
                  // focus then goes to the new question's heading
                  go(step + 1);
                }}
              >
                {o.iconSvg && <SvgIcon className="size-[30px] stroke-acc fill-none stroke-[1.5] [stroke-linecap:round] max-ph-l:size-[26px]" markup={o.iconSvg} />}
                <b className="text-[17px] max-ph-l:text-[16px] max-ph-l:pe-[22px]">{o.label}</b>
                {o.subtitle && <small className="text-mut text-[14px] max-ph-l:text-[13px] max-ph-l:leading-[1.55]">{o.subtitle}</small>}
                {/* the budget answers' price range (Store settings) */}
                {q.key === "budget" && range(o.value) && (
                  <span
                    className={`self-start mt-2 py-[3px] px-2.5 rounded-[999px] whitespace-nowrap text-[13px] font-semibold text-acc [font-variant-numeric:tabular-nums] ${answered === o.value ? "bg-[color-mix(in_srgb,var(--acc)_15%,transparent)]" : "bg-[color-mix(in_srgb,var(--acc)_9%,transparent)]"}`}
                  >
                    {range(o.value)}
                  </span>
                )}
                {/* the picked answer: a tick in the corner (not colour alone) */}
                <span
                  className={`absolute top-3 inset-e-3 size-[26px] rounded-[50%] [display:grid] place-items-center bg-acc text-acc-ink [transition:opacity_0.1s,transform_0.14s_cubic-bezier(0.2,0.8,0.2,1)] max-ph-l:top-2.5 max-ph-l:inset-e-2.5 max-ph-l:size-[22px] ${answered === o.value ? "opacity-100 [transform:none]" : "opacity-0 [transform:scale(0.6)]"}`}
                  aria-hidden="true"
                >
                  <Icon name="check" className="size-[15px] stroke-current stroke-[2.6] max-ph-l:size-[13px]" />
                </span>
              </button>
            </li>
          ))}
        </ul>

        {/* no "next" (owner 2026-12-08: "remove التالي"): an answer moves on by itself; "back" from the 2nd question,
            and on the last one "شوف روتينك" (the bar at the bottom of the screen on phones) */}
        {(step > 0 || last) && (
          <div
            className={`flex items-center justify-between gap-3 mt-6 max-ph-l:order-2 ${last ? "max-ph-l:sticky max-ph-l:bottom-0 max-ph-l:z-3 max-ph-l:mt-[18px] max-ph-l:mx-[calc(-1*max(4vw,16px))] max-ph-l:mb-0 max-ph-l:pt-2.5 max-ph-l:px-[max(4vw,16px)] max-ph-l:pb-[calc(10px+env(safe-area-inset-bottom))] max-ph-l:bg-bg max-ph-l:border-t max-ph-l:border-t-line max-ph-l:shadow-[0_-8px_20px_rgba(31,26,30,0.06)]" : ""}`}
          >
            {step > 0 && (
              <button type="button" className="btn ghost max-ph-l:min-h-12" onClick={() => go(step - 1)}>
                {t.quiz.back}
              </button>
            )}
            {last && (
              <button
                type="button"
                className="btn ms-auto max-ph-l:min-h-12 max-ph-l:flex-1 max-ph-l:justify-center"
                disabled={!answered}
                onClick={() => go(step + 1)}
              >
                {t.quiz.finish}
                <Icon name="chev" className="size-[18px] [transform:rotate(var(--fwd))]" />
              </button>
            )}
          </div>
        )}

        {picksKey && (
          // the products under the answers
          <section
            ref={picksRef}
            className="mt-[30px] p-5 rounded-[24px] border border-line bg-[linear-gradient(180deg,var(--blush2),var(--card)_70%)] max-ph-l:p-3.5 max-ph-l:rounded-[20px] max-ph-l:order-1 max-ph-l:mt-[22px]"
            aria-labelledby="quiz-picks"
            aria-busy={picks?.state === "loading"}
          >
            <div className="flex items-start justify-between gap-y-3 gap-x-5 flex-wrap mb-4 max-ph-l:gap-y-0.5">
              <div>
                <h2 id="quiz-picks" className="flex items-center gap-2 text-[19px]">
                  <svg className={SPARK} viewBox="329.98 83.93 83.97 102.4" aria-hidden="true" focusable="false">
                    <path fill="currentColor" d="M371.97 83.93Q380.36 124.89 413.95 135.13Q380.36 145.37 371.97 186.33Q363.57 145.37 329.98 135.13Q363.57 124.89 371.97 83.93Z" />
                  </svg>
                  {t.quiz.picksTitle}
                </h2>
                <p className="note">{t.quiz.picksHint}</p>
              </div>
              {shop && (
                <Link
                  className="inline-flex items-center gap-1.5 min-h-11 ps-3.5 pe-2.5 rounded-[999px] text-acc font-semibold text-[14.5px] no-underline transition-[background] duration-150 hover:bg-blush max-ph-l:ps-0"
                  href={`/shop?${shop}`}
                >
                  {t.quiz.picksAll}
                  <Icon name="chev" className="size-4 [transform:rotate(var(--fwd))]" />
                </Link>
              )}
            </div>
            <p className="absolute w-px h-px overflow-hidden [clip-path:inset(50%)] whitespace-nowrap m-0" role="status">
              {picks?.state === "loading" ? t.quiz.picksLoading : picks?.state === "ready" ? (shown.length ? t.quiz.picksReady(shown.length) : t.quiz.picksNone) : ""}
            </p>
            {picks?.state === "ready" && shown.length > 0 ? (
              <>
                <ul className={CARDS}>
                  {shown.map((p, i) => (
                    <li
                      key={p.slug}
                      className="flex *:flex-1 motion-safe:animate-[quiz-pickIn_0.45s_cubic-bezier(0.2,0.8,0.2,1)_backwards] motion-safe:[animation-delay:calc(var(--i,0)*70ms)]"
                      style={{ "--i": i } as React.CSSProperties}
                    >
                      <ProductCard p={p} deliveryTime={deliveryTime} row />
                    </li>
                  ))}
                </ul>
                {q.key === "budget" && !anyPriced && <p className={SOON}><Icon name="clock" className={SOON_ICO} />{t.quiz.budgetSoon}</p>}
              </>
            ) : picks?.state === "ready" || picks?.state === "error" ? (
              <p className="note">{t.quiz.picksNone}</p>
            ) : (
              // loading: three soft placeholders the size of a card
              <ul className={CARDS} aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <li
                    key={i}
                    className="flex min-h-[380px] rounded-[20px] [background:linear-gradient(100deg,var(--blush2)_30%,var(--card)_50%,var(--blush2)_70%)_0_0_/_300%_100%] border border-line motion-safe:animate-[quiz-shimmer_1.4s_linear_infinite] max-ph-l:min-h-[128px]"
                  />
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    );
  }

  const label = (key: string) => quiz.questions.find((x) => x.key === key)?.options.find((o) => o.value === answers[key])?.label ?? null;
  const pregnant = answers.pregnancy === "yes";
  const col = (title: string, icon: "sun" | "moon", list: RoutineResult["am"]) => (
    <section className="bg-card border border-line rounded-[20px] p-[18px]" aria-label={title}>
      <h2 className="flex gap-2 items-center mb-2 text-[18px] font-medium"><Icon name={icon} className="text-acc" />{title}</h2>
      <ol className="list-none m-0 p-0">
        {list.map(({ step: k, product: p }, i) => (
          <li key={`${k}-${p.slug}`} className="[display:grid] grid-cols-[28px_64px_minmax(0,1fr)] gap-3 items-center py-2.5 border-t border-t-line">
            <span className="size-7 rounded-[50%] bg-blush [display:grid] place-items-center font-bold text-[14px]">{i + 1}</span>
            <span className="size-16 bg-tile rounded-[12px] overflow-hidden block *:w-full *:h-full *:block">
              <ProductImage image={p.image} bottle={p.bottle} sizes="64px" alt="" />
            </span>
            <div>
              <small className={STEP_SMALL}>{t.quiz.steps[k]}</small>
              <Link className="no-underline font-semibold leading-[1.35] block hover:text-acc" href={`/products/${p.slug}`}>{p.name}</Link>
              <small className={STEP_SMALL}>{[p.brand, p.priced ? money(p.finalPrice, locale) : t.card.noPrice].filter(Boolean).join(" · ")}</small>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );

  const priced = result?.price.priced ?? [];
  const unpriced = result ? result.slugs.length - priced.length : 0;

  return (
    <div className={`${QZ} max-w-[980px]`} aria-busy={!result && !error}>
      <div className={`${PROG} mb-[22px]`}><b className={`${PROG_BAR} w-full`} /></div>
      <h1 ref={heading} tabIndex={-1} className={H1}>{quiz.resultTitle}</h1>
      {error && <p className="text-bad" role="alert">{error}</p>}
      {!result && !error && <p className="lead">{t.quiz.building}</p>}
      {result && (
        <>
          <p className="lead mt-2.5 mx-0 mb-0">{t.quiz.lead(label("skin"), result.goal)}</p>
          {result.slugs.length === 0 ? (
            <p className="lead">{t.quiz.empty}</p>
          ) : (
            <>
              <div className="[display:grid] grid-cols-[1fr_1fr] gap-4 my-[22px] max-tab:grid-cols-[1fr]">
                {col(t.quiz.am, "sun", result.am)}
                {col(t.quiz.pm, "moon", result.pm)}
              </div>
              {result.conflicts.map((c, i) => (
                <div key={i} className="flex gap-2.5 bg-[color-mix(in_srgb,var(--warn)_12%,transparent)] rounded-[14px] p-3 text-[14.5px] mb-2">
                  <Icon name="alert" className="text-warn" />
                  <div><b>{c.a}</b> ({c.aProduct}) {t.common.and}<b>{c.b}</b> ({c.bProduct}): {t.cart.conflict}</div>
                </div>
              ))}
              {priced.length === 0 ? (
                <p className={SOON}><Icon name="clock" className={SOON_ICO} />{t.quiz.noPrices}</p>
              ) : (
                <div className="flex flex-wrap gap-4 items-center justify-between bg-blush rounded-[20px] py-[18px] px-5">
                  <div>
                    <b>{t.quiz.count(priced.length)}</b>
                    <span className="block font-bold text-[24px] [font-variant-numeric:tabular-nums]">
                      {money(result.price.price, locale)}
                      {result.price.price < result.price.total && <s className="font-normal text-mut text-[15px] ms-1.5">{money(result.price.total, locale)}</s>}
                    </span>
                    {result.price.coupon && result.price.price < result.price.total && (
                      <span className="note">{t.quiz.discountNote(percent(result.price.coupon.percent), result.price.anyOwnDiscount)}</span>
                    )}
                    {unpriced > 0 && <span className="note">{t.quiz.someUnpriced(unpriced)}</span>}
                  </div>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      // only products with a price can go in the cart
                      priced.forEach((slug) => addToCart(slug, 1));
                      if (result.price.coupon) setCoupon(result.price.coupon.code);
                      toast({
                        text: result.price.coupon ? t.quiz.added(result.price.coupon.code) : t.quiz.addedNoCoupon,
                        icon: "check",
                        action: { label: t.toast.viewCart, event: OPEN_CART_EVENT },
                      });
                    }}
                  >
                    <Icon name="bag" />
                    {t.quiz.add}
                  </button>
                </div>
              )}
            </>
          )}
          {result.matches.length > 0 && (
            // every product for the concern, 12 at a time
            <section className="mt-[34px] pt-[26px] border-t border-t-line" aria-labelledby="quiz-all">
              <h2 id="quiz-all" className="flex items-center gap-2 text-[22px]">
                <svg className={SPARK} viewBox="329.98 83.93 83.97 102.4" aria-hidden="true" focusable="false">
                  <path fill="currentColor" d="M371.97 83.93Q380.36 124.89 413.95 135.13Q380.36 145.37 371.97 186.33Q363.57 145.37 329.98 135.13Q363.57 124.89 371.97 83.93Z" />
                </svg>
                {t.quiz.allTitle(result.goal)}
              </h2>
              <p className="note">{t.quiz.allHint(result.matches.length)}</p>
              <ul className="list-none m-0 p-0 [display:grid] grid-cols-[repeat(4,minmax(0,1fr))] gap-3.5 max-tab-l:grid-cols-[repeat(3,minmax(0,1fr))] max-tab:grid-cols-[repeat(2,minmax(0,1fr))] max-tab:gap-2.5" ref={moreList}>
                {result.matches.slice(0, showing).map((p) => (
                  <li key={p.slug} className="relative flex [&>article]:flex-1">
                    <ProductCard p={p} deliveryTime={deliveryTime} />
                  </li>
                ))}
              </ul>
              {showing < result.matches.length && (
                <button
                  type="button"
                  className="btn ghost flex mt-[22px] mx-auto min-w-[220px] justify-center"
                  onClick={() => {
                    focusAt.current = showing;
                    setShowing((x) => x + MORE);
                  }}
                >
                  {t.quiz.showMore(Math.min(MORE, result.matches.length - showing))}
                </button>
              )}
            </section>
          )}
          <p className="note mt-3.5">
            {quiz.disclaimer && <>{quiz.disclaimer.replace(/[.\s]+$/, "")}{pregnant && t.quiz.pregnancyAdvice}. </>}
            {t.quiz.ask} <Link href="/consultation">{t.quiz.book}</Link>.
          </p>
        </>
      )}
      <button type="button" className="btn ghost sm" onClick={restart}>
        <Icon name="refresh" />
        {t.quiz.retake}
      </button>
    </div>
  );
}
