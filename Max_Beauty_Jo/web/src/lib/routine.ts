import { couponPrice } from "./catalog";
import type { CatalogVM, ProductVM } from "./mappers";

// The skin quiz's matching (port of the demo's buildRoutine(), extended 2026-12-06): a morning and evening routine, and
// the 3 products shown under every answer while the quiz is being taken. Pure (no I/O), unit-tested. Rules:
//  - products that are sold out are never picked; products with a price come before those without one (an unpriced
//    product can be recommended and opened, it just can't go in the cart yet)
//  - budget ("eco" / "mid" / "prem"): a product's price against the store's limits (Store settings → budget_eco_max /
//    budget_mid_max, 12 and 25 JD: up to 12 = eco, up to 25 = mid, above = prem); a product without a price takes its
//    brand's usual level (Brands → price_tier); neither: no band. The answer works as a filter: products in the band
//    come first, then those with no band, then the others
//  - pregnancy "yes": only products marked pregnancy_safe in Strapi when the step has any; otherwise products whose name
//    or ingredients name a retinoid, hydroquinone or salicylic acid are left out (the result always advises a specialist)
//  - each product is used once in a routine; the cleanser is shared by both routines
// The demo also scored by star rating; ratings were removed from the store, so that term is gone.

export type Answers = Partial<Record<"skin" | "concern" | "sensitivity" | "pregnancy" | "steps" | "budget", string>>;
export type StepKey = "cleanse" | "serum" | "moisturize" | "spf" | "treat";
export type Band = "eco" | "mid" | "prem";

export interface Routine {
  am: { step: StepKey; product: ProductVM }[];
  pm: { step: StepKey; product: ProductVM }[];
  slugs: string[];
}

// product-type slugs and ingredient preferences per step (routine logic, not content)
const TYPES = { cleanser: ["cleanser"], serum: ["serum"], moisturizer: ["moisturizer"], sunscreen: ["sunscreen"], eye: ["eye"], treatment: ["treatment", "serum", "toner"] };
const AM_SERUM_PREFS = ["vitc", "niacinamide", "hyaluronic"];
/** product types a suggestion can be (everything a face routine uses) */
const ROUTINE_TYPES = new Set(["cleanser", "toner", "serum", "treatment", "moisturizer", "sunscreen", "eye", "mist"]);
/** the routine step of a type, so the 3 picks are 3 different steps (a treatment is used like a serum, a mist like a toner) */
const STEP_OF: Record<string, string> = { treatment: "serum", mist: "toner" };
const stepOf = (type: string) => STEP_OF[type] ?? type;
const PREGNANCY_CAUTION_INGREDIENTS = ["retinol", "retinal", "tretinoin", "adapalene", "hydroquinone", "salicylic"];
const PREGNANCY_CAUTION_NAME = /ريتينول|ريتينال|ريتينويد|ريتين|تريتينوين|أدابالين|ادابالين|هيدروكينون|هيدروكوينون|ساليسيليك|retin|tretinoin|adapalene|hydroquinone|salicylic|\bbha\b/i;
const BANDS: Band[] = ["eco", "mid", "prem"];

export const pregnancyCaution = (p: ProductVM) =>
  p.ingredients.some((i) => PREGNANCY_CAUTION_INGREDIENTS.includes(i)) || PREGNANCY_CAUTION_NAME.test(`${p.name} ${p.nameEn ?? ""}`);

/** Price band of every product that has one: its price against the budget limits, else its brand's usual level. */
export function priceBands(catalog: CatalogVM): Map<string, Band> {
  const { ecoMax, midMax } = catalog.settings.budget;
  const tiers = new Map(catalog.brands.map((b) => [b.slug, b.priceTier]));
  const out = new Map<string, Band>();
  for (const p of catalog.products) {
    const band = p.priced ? (p.finalPrice <= ecoMax ? "eco" : p.finalPrice <= midMax ? "mid" : "prem") : p.brandSlug ? tiers.get(p.brandSlug) : null;
    if (band) out.set(p.slug, band);
  }
  return out;
}

/** Budget answer × product band. Strong enough to act as a filter (a match outweighs every other answer); a
 *  neighbouring band is a softer miss than the opposite one; no band: 0. */
const BUDGET_FIT: Record<Band, Record<Band, number>> = {
  eco: { eco: 10, mid: -4, prem: -10 },
  mid: { eco: -3, mid: 10, prem: -6 },
  prem: { eco: -8, mid: -3, prem: 10 },
};
const isBand = (x: string | undefined): x is Band => !!x && (BANDS as string[]).includes(x);

/** How well a product fits the answers (higher is better). */
function scorer(a: Answers, bands: Map<string, Band>) {
  const sensitive = a.skin === "sensitive" || (a.sensitivity !== undefined && a.sensitivity !== "no");
  return (p: ProductVM, prefs: string[] = []) => {
    let s = 0;
    if (a.skin) s += p.allSkin || p.skinTypes.includes(a.skin) ? 3 : p.skinTypes.length ? -1 : 0.5;
    if (a.concern && p.concerns.includes(a.concern)) s += 4;
    if (sensitive) s += (p.fragranceFree ? 1.5 : 0) + (p.concerns.includes("sensitive") || p.skinTypes.includes("sensitive") ? 1 : 0);
    if (prefs.some((x) => p.ingredients.includes(x))) s += 1;
    const band = bands.get(p.slug);
    if (isBand(a.budget) && band) s += BUDGET_FIT[a.budget][band];
    if (p.priced) s += 0.75;
    if (p.image) s += 0.25;
    return s;
  };
}

/** Ties: more sales, then cheaper for "eco" / dearer for "prem", then the admin's order. */
const tieBreak = (a: Answers) => (x: ProductVM, y: ProductVM) =>
  y.salesCount - x.salesCount ||
  (x.priced && y.priced && a.budget === "eco" ? x.finalPrice - y.finalPrice : 0) ||
  (x.priced && y.priced && a.budget === "prem" ? y.finalPrice - x.finalPrice : 0) ||
  x.order - y.order;

/** Pregnancy: the pregnancy-safe products of a list when it has any, else the list without the caution ingredients. */
function forPregnancy(list: ProductVM[], a: Answers) {
  if (a.pregnancy !== "yes") return list;
  const safe = list.filter((p) => p.pregnancySafe);
  return safe.length ? safe : list.filter((p) => !pregnancyCaution(p));
}

export function buildRoutine(catalog: CatalogVM, a: Answers): Routine {
  const used = new Set<string>();
  const score = scorer(a, priceBands(catalog));
  const ties = tieBreak(a);

  const pick = (types: string[], when: "am" | "pm" | null, prefs: string[] = []): ProductVM | null => {
    const c = forPregnancy(
      catalog.products.filter(
        (p) => p.type !== null && types.includes(p.type) && p.stock !== "out" && !used.has(p.slug) && (!when || p.usageTime === when || p.usageTime === "both"),
      ),
      a,
    );
    if (!c.length) return null;
    const best = [...c].sort((x, y) => score(y, prefs) - score(x, prefs) || ties(x, y))[0];
    used.add(best.slug);
    return best;
  };

  const full = a.steps === "full";
  const cleanser = pick(TYPES.cleanser, null);
  const amSerum = full ? pick(TYPES.serum, "am", AM_SERUM_PREFS) : null;
  const moisturizer = pick(TYPES.moisturizer, null);
  const sunscreen = pick(TYPES.sunscreen, "am");
  const treatment = a.concern === "eye" ? pick(TYPES.eye, null) : pick(TYPES.treatment, "pm", a.concern === "aging" ? ["retinol"] : []);

  const steps = (list: [StepKey, ProductVM | null | false][]) =>
    list.filter((x): x is [StepKey, ProductVM] => !!x[1]).map(([step, product]) => ({ step, product }));
  return {
    am: steps([["cleanse", cleanser], ["serum", amSerum], ["moisturize", moisturizer], ["spf", sunscreen]]),
    pm: steps([["cleanse", cleanser], ["treat", treatment], ["moisturize", full && moisturizer]]),
    slugs: [...used],
  };
}

/**
 * The products shown under the quiz's answers: the best `n` matches for the answers so far, each for a different
 * routine step (so they read like a small routine), best first.
 */
export function suggestProducts(catalog: CatalogVM, a: Answers, n = 3): ProductVM[] {
  const score = scorer(a, priceBands(catalog));
  const ties = tieBreak(a);
  const pool = forPregnancy(catalog.products.filter((p) => p.type !== null && ROUTINE_TYPES.has(p.type) && p.stock !== "out"), a)
    // the eye concern is about eye products
    .filter((p) => a.concern !== "eye" || p.type === "eye" || p.concerns.includes("eye"));
  const ranked = pool.map((p) => ({ p, s: score(p) })).sort((x, y) => y.s - x.s || ties(x.p, y.p));
  const out: ProductVM[] = [];
  const steps = new Set<string>();
  for (const { p } of ranked) {
    if (steps.has(stepOf(p.type!))) continue;
    steps.add(stepOf(p.type!));
    out.push(p);
    if (out.length === n) return out;
  }
  // fewer steps than n: fill with the next best
  for (const { p } of ranked) if (out.length < n && !out.includes(p)) out.push(p);
  return out;
}

/**
 * After the last question: every product for the customer's problem (the concern answer), best fit first (skin type,
 * sensitivity, budget, then sales), never sold out, the pregnancy answer respected, so the customer can choose any.
 */
export function concernProducts(catalog: CatalogVM, a: Answers): ProductVM[] {
  const concern = a.concern;
  if (!concern) return [];
  const score = scorer(a, priceBands(catalog));
  const ties = tieBreak(a);
  return forPregnancy(catalog.products.filter((p) => p.concerns.includes(concern) && p.stock !== "out"), a)
    .sort((x, y) => score(y) - score(x) || ties(x, y));
}

/** Routine price with the routine coupon (Store settings → routine_coupon_code), same rule as checkout. Only products
 *  with a price count (the others can't be bought yet). */
export function routinePrice(catalog: CatalogVM, slugs: string[]) {
  const by = new Map(catalog.products.map((p) => [p.slug, p]));
  const items = slugs.map((s) => by.get(s)).filter((p): p is ProductVM => !!p && p.priced);
  const coupon = catalog.settings.routineCoupon;
  return { ...couponPrice(items, coupon?.percent ?? 0), coupon, anyOwnDiscount: items.some((p) => p.discountPercent > 0), priced: items.map((p) => p.slug) };
}
