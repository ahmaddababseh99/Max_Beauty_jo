import { describe, expect, it } from "vitest";
import { mapCatalog } from "./mappers";
import { buildRoutine, concernProducts, priceBands, routinePrice, suggestProducts } from "./routine";
import type { RawCatalog, RawListProduct } from "./strapi-types";

const prod = (slug: string, type: string, o: Partial<RawListProduct> = {}): RawListProduct => ({
  id: slug, slug, name: slug, name_en: slug, brand: "B", brand_slug: "b", type, concerns: [], skin_types: [], all_skin_types: true,
  ingredients: [], categories: [], related: [], price: 10, discount_percent: 0, final_price: 10, size: null, stock_status: "in_stock",
  expiry_date: null, pregnancy_safe: true, fragrance_free: false, for_men: false, usage_time: "both", sales_count: 0, images: [],
  bottle_shape: "bottle", body_color: "#ffffff", label_color: "#a8174a", featured: false, created_at: "", ...o,
});
type RawBrand = RawCatalog["brands"][number];
type RawSettings = NonNullable<RawCatalog["settings"]>;
const brand = (slug: string, price_tier: RawBrand["price_tier"]): RawBrand => ({ slug, name: slug, origin_country: null, description: null, logo: null, price_tier });
const catalog = (products: RawListProduct[], o: { brands?: RawBrand[]; settings?: Partial<RawSettings> } = {}) => mapCatalog({
  products, categories: [], brands: o.brands ?? [], concerns: [], skin_types: [], product_types: [], ingredients: [], ingredient_conflicts: [],
  bundles: [], articles: [], pages: [], samples: [], governorates: [],
  settings: { delivery_time_text: "", coupon_excluded_message: "", low_stock_threshold: 3, max_samples: 2, authenticity_title: null, authenticity_text: null, price_note: null, brands_subtitle: null, bundle_coupon: null, routine_coupon: { code: "ROUTINE10", percent: 10 }, ...o.settings },
} as RawCatalog, "http://x");

const base = [
  prod("cl", "cleanser"), prod("mo", "moisturizer"), prod("spf", "sunscreen", { usage_time: "am" }),
  prod("acne-tr", "treatment", { concerns: ["acne"], usage_time: "pm" }), prod("vitc", "serum", { usage_time: "am", ingredients: ["vitc"] }),
  prod("ret", "serum", { usage_time: "pm", ingredients: ["retinol"], concerns: ["aging"], pregnancy_safe: false }),
];

describe("buildRoutine (port of the demo)", () => {
  it("basic routine: 3 morning steps, 2 evening steps, cleanser shared", () => {
    const r = buildRoutine(catalog(base), { skin: "oily", concern: "acne", steps: "basic", budget: "mid", sensitivity: "no", pregnancy: "no" });
    expect(r.am.map((x) => [x.step, x.product.slug])).toEqual([["cleanse", "cl"], ["moisturize", "mo"], ["spf", "spf"]]);
    expect(r.pm.map((x) => [x.step, x.product.slug])).toEqual([["cleanse", "cl"], ["treat", "acne-tr"]]);
  });
  it("full routine adds a morning serum (vitamin C preferred) and an evening moisturizer", () => {
    const r = buildRoutine(catalog(base), { concern: "acne", steps: "full" });
    expect(r.am.map((x) => x.step)).toEqual(["cleanse", "serum", "moisturize", "spf"]);
    expect(r.am[1].product.slug).toBe("vitc");
    expect(r.pm.map((x) => x.step)).toEqual(["cleanse", "treat", "moisturize"]);
  });
  it("aging prefers retinol at night, but never when pregnant", () => {
    expect(buildRoutine(catalog(base), { concern: "aging", pregnancy: "no" }).pm[1].product.slug).toBe("ret");
    expect(buildRoutine(catalog(base), { concern: "aging", pregnancy: "yes" }).slugs).not.toContain("ret");
  });
  it("skips sold-out products; prefers a product with a price, and uses one without only when there is no other", () => {
    const unpriced = { price: null, final_price: null };
    const r = buildRoutine(catalog([...base, prod("cl2", "cleanser", { sales_count: 99, concerns: ["acne"] }), prod("mo2", "moisturizer", unpriced)].map((p) => (p.slug === "cl" ? { ...p, stock_status: "out_of_stock" as const } : p.slug === "mo" ? { ...p, ...unpriced, sales_count: 5 } : p))), { concern: "acne" });
    expect(r.slugs).toContain("cl2");
    expect(r.slugs).not.toContain("cl");
    // both moisturizers unpriced: the better seller
    expect(r.slugs).toContain("mo");
    const r2 = buildRoutine(catalog([...base, prod("mo3", "moisturizer", unpriced)]), {});
    expect(r2.am.find((x) => x.step === "moisturize")?.product.slug).toBe("mo");
  });
  it("pregnancy: without products marked pregnancy-safe, leaves out retinoids, hydroquinone and salicylic acid", () => {
    const list = [prod("ser-ret", "serum", { name: "سيروم ريتينول", pregnancy_safe: false, usage_time: "pm", concerns: ["aging"] }), prod("ser-ha", "serum", { name: "سيروم هيالورونيك", pregnancy_safe: false, usage_time: "pm" })];
    const r = buildRoutine(catalog(list), { concern: "aging", pregnancy: "yes" });
    expect(r.slugs).toEqual(["ser-ha"]);
    expect(buildRoutine(catalog(list), { concern: "aging", pregnancy: "no" }).slugs).toEqual(["ser-ret"]);
  });
  it("routine price applies the routine coupon only to products without their own discount", () => {
    const c = catalog([prod("a", "cleanser", { price: 20, final_price: 20 }), prod("b", "moisturizer", { price: 10, discount_percent: 10, final_price: 9 })]);
    expect(routinePrice(c, ["a", "b"])).toMatchObject({ total: 29, price: 27, anyOwnDiscount: true, coupon: { code: "ROUTINE10" } });
  });
});

describe("price bands and budget", () => {
  // the store's budget limits default to 12 and 25 JD
  const serums = [5, 10, 15, 20, 30, 40].map((price, i) => prod(`s${price}`, "serum", { price, final_price: price, sales_count: i }));
  const unpriced = { price: null, final_price: null };
  it("a price against the limits (up to 12 eco, up to 25 mid, above prem); no price: the brand's usual level", () => {
    const b = priceBands(catalog([...serums, prod("np", "serum", { ...unpriced, brand_slug: "lux" }), prod("np2", "serum", { ...unpriced, brand_slug: "nobody" })], { brands: [brand("lux", "prem"), brand("nobody", null)] }));
    expect(["s5", "s10", "s15", "s20", "s30", "s40"].map((x) => b.get(x))).toEqual(["eco", "eco", "mid", "mid", "prem", "prem"]);
    expect(b.get("np")).toBe("prem");
    // no price and no level: no band
    expect(b.has("np2")).toBe(false);
  });
  it("uses the limits set in Strapi", () => {
    const b = priceBands(catalog(serums, { settings: { budget_eco_max: 6, budget_mid_max: 18 } }));
    expect(["s5", "s10", "s20"].map((x) => b.get(x))).toEqual(["eco", "mid", "prem"]);
  });
  it("the budget answer picks within its band", () => {
    // inside the band, the better seller first
    expect(suggestProducts(catalog(serums), { budget: "eco" }, 1)[0].slug).toBe("s10");
    expect(suggestProducts(catalog(serums), { budget: "mid" }, 1)[0].slug).toBe("s20");
    expect(suggestProducts(catalog(serums), { budget: "prem" }, 1)[0].slug).toBe("s40");
    // same sales: the cheaper for "eco", the dearer for "prem"
    const even = serums.map((p) => ({ ...p, sales_count: 0 }));
    expect(suggestProducts(catalog(even), { budget: "eco" }, 1)[0].slug).toBe("s5");
    expect(suggestProducts(catalog(even), { budget: "prem" }, 1)[0].slug).toBe("s40");
  });
  it("works like a filter: a product in the budget beats a better match outside it", () => {
    const list = [
      prod("fit-prem", "serum", { price: 40, final_price: 40, skin_types: ["oily"], all_skin_types: false, concerns: ["acne"] }),
      prod("eco-plain", "serum", { price: 8, final_price: 8, all_skin_types: false }),
    ];
    expect(suggestProducts(catalog(list), { skin: "oily", concern: "acne", budget: "eco" }, 1)[0].slug).toBe("eco-plain");
    expect(suggestProducts(catalog(list), { skin: "oily", concern: "acne", budget: "prem" }, 1)[0].slug).toBe("fit-prem");
  });
  it("brand levels steer unpriced products the same way", () => {
    const list = [prod("a", "serum", { ...unpriced, brand_slug: "cheap", sales_count: 1 }), prod("b", "serum", { ...unpriced, brand_slug: "lux" })];
    const brands = [brand("cheap", "eco"), brand("lux", "prem")];
    expect(suggestProducts(catalog(list, { brands }), { budget: "prem" }, 1)[0].slug).toBe("b");
    expect(suggestProducts(catalog(list, { brands }), { budget: "eco" }, 1)[0].slug).toBe("a");
  });
});

describe("concernProducts (after the last question: every product for the concern)", () => {
  const list = [
    ...base,
    prod("acne-cl", "cleanser", { concerns: ["acne"], sales_count: 3 }),
    prod("acne-any", "", { concerns: ["acne"], sales_count: 1 }), // any type, even untyped
    prod("acne-dry", "cream", { concerns: ["acne"], skin_types: ["dry"], all_skin_types: false, sales_count: 99 }),
    prod("acne-out", "serum", { concerns: ["acne"], sales_count: 50, stock_status: "out_of_stock" }),
    prod("acne-ret", "serum", { concerns: ["acne"], ingredients: ["retinol"], pregnancy_safe: false }),
  ];
  const c = catalog(list);
  it("all products for the concern, whatever their type, never sold out", () => {
    const got = concernProducts(c, { concern: "acne" }).map((p) => p.slug);
    expect([...got].sort()).toEqual(["acne-any", "acne-cl", "acne-dry", "acne-ret", "acne-tr"]);
  });
  it("best fit first: a product for another skin type goes after the ones that suit", () => {
    const got = concernProducts(c, { concern: "acne", skin: "oily" }).map((p) => p.slug);
    expect(got.at(-1)).toBe("acne-dry");
  });
  it("pregnancy 'yes' leaves out retinoids; no concern → nothing", () => {
    const preg = catalog(list.map((p) => ({ ...p, pregnancy_safe: false })));
    expect(concernProducts(preg, { concern: "acne", pregnancy: "yes" }).map((p) => p.slug)).not.toContain("acne-ret");
    expect(concernProducts(c, {})).toEqual([]);
  });
});

describe("suggestProducts (shown under each quiz answer)", () => {
  const list = [
    prod("cl-oily", "cleanser", { skin_types: ["oily"], all_skin_types: false, concerns: ["acne"] }),
    prod("cl-dry", "cleanser", { skin_types: ["dry"], all_skin_types: false, sales_count: 50 }),
    prod("se-acne", "serum", { concerns: ["acne"], all_skin_types: false }),
    prod("mo-oily", "moisturizer", { skin_types: ["oily"], all_skin_types: false }),
    prod("mo-any", "moisturizer", { sales_count: 99 }),
    prod("eye1", "eye", { concerns: ["eye"] }),
    prod("sold", "serum", { concerns: ["acne"], stock_status: "out_of_stock", sales_count: 999 }),
    prod("mask", "mask", { concerns: ["acne"], sales_count: 999 }),
  ];
  it("three products of different types, best match first, never sold out or outside a routine", () => {
    const r = suggestProducts(catalog(list), { skin: "oily", concern: "acne" });
    expect(r.map((p) => p.slug)).toEqual(["cl-oily", "se-acne", "mo-any"]);
    expect(new Set(r.map((p) => p.type)).size).toBe(3);
  });
  it("a treatment counts as a serum and a mist as a toner, so the picks are 3 different steps", () => {
    const c = catalog([
      prod("tr", "treatment", { concerns: ["acne"], sales_count: 9 }), prod("se", "serum", { concerns: ["acne"], sales_count: 8 }),
      prod("mi", "mist", { sales_count: 7 }), prod("to", "toner", { sales_count: 6 }), prod("cl", "cleanser"),
    ]);
    expect(suggestProducts(c, { concern: "acne" }).map((p) => p.slug)).toEqual(["tr", "mi", "cl"]);
  });
  it("follows the skin type answer", () => {
    expect(suggestProducts(catalog(list), { skin: "dry" }).map((p) => p.slug)).toContain("cl-dry");
    expect(suggestProducts(catalog(list), { skin: "dry" }).map((p) => p.slug)).not.toContain("cl-oily");
  });
  it("the eye concern suggests eye products", () => {
    expect(suggestProducts(catalog(list), { concern: "eye" }).map((p) => p.slug)).toEqual(["eye1"]);
  });
});
