import { describe, expect, it } from "vitest";
import { brandShowcase, bundlePrice, categoryBestSellers, categoryDirectory, categoryNav, categorySlugs, facetCounts, hasPriceRange, narrows, PAGE_SIZE, presetPool, priceCeiling, railProducts, runShop, sortProducts } from "./catalog";
import { finalPrice, money, monthYear, percent, round2 } from "./format";
import { mapCatalog, mapProductDetail, toBrandCard, type ProductVM } from "./mappers";
import { createRateLimiter } from "./rate-limit";
import { brandHeadData } from "@/components/shop/BrandHead";
import { emptyFilters, hrefWith, parseFilters, toQuery } from "./shop-params";
import type { RawCatalog, RawListProduct, RawProduct } from "./strapi-types";
import { sanitizeSvgFragment } from "./svg";
import { matchesQuery, normalize } from "./text";

const BASE = "http://localhost:1337";

const prod = (slug: string, o: Partial<RawListProduct> = {}): RawListProduct => ({
  id: slug, slug, name: slug, name_en: slug, brand: "CeraVe", brand_slug: "cerave", type: "serum",
  concerns: [], skin_types: [], all_skin_types: false, ingredients: [], categories: [], related: [],
  price: 10, discount_percent: 0, final_price: 10, size: null, stock_status: "in_stock", expiry_date: "2028-01-01",
  pregnancy_safe: false, fragrance_free: false, for_men: false, usage_time: "both", sales_count: 0, images: [],
  bottle_shape: "bottle", body_color: "#ffffff", label_color: "#a8174a", featured: false, created_at: "2026-01-01T00:00:00Z", ...o,
});

const raw = (products: RawListProduct[], over: Partial<RawCatalog> = {}): RawCatalog => ({
  products,
  categories: [{ slug: "skin-care", name: "العناية بالبشرة", sort: 0, children: [{ slug: "face-serums", name: "سيرومات", sort: 0 }, { slug: "toners", name: "تونر", sort: 1 }] }],
  brands: [{ slug: "cerave", name: "CeraVe", origin_country: null, description: null, logo: null }, { slug: "vichy", name: "Vichy", origin_country: null, description: null, logo: null }],
  concerns: [{ slug: "acne", name: "حبوب ورؤوس سوداء", short_label: "الحبوب", description: null, icon_svg: '<circle cx="12" cy="12" r="8"/>' }],
  skin_types: [{ slug: "oily", name: "دهنية" }, { slug: "dry", name: "جافة" }],
  product_types: [{ slug: "serum", name: "سيروم", texture: "سائل خفيف", how_to_use: "3 نقاط" }, { slug: "toner", name: "تونر", texture: null, how_to_use: null }],
  ingredients: [
    { slug: "retinol", name: "ريتينول", name_en: "Retinol", what_it_does: "تجديد", good_for: null, avoid_with: "الأحماض بنفس الخطوة", pregnancy_note: null, show_in_menu: true },
    { slug: "aha", name: "أحماض AHA", name_en: "AHA", what_it_does: "تقشير", good_for: null, avoid_with: "الريتينول", pregnancy_note: null, show_in_menu: true },
  ],
  ingredient_conflicts: [["aha", "retinol"]],
  bundles: [], articles: [], pages: [], samples: [], governorates: [],
  settings: { delivery_time_text: "خلال 24–48 ساعة", coupon_excluded_message: "x", low_stock_threshold: 3, max_samples: 2, authenticity_title: "أصلي 100%", authenticity_text: null, price_note: null, brands_subtitle: null, bundle_coupon: { code: "BUNDLE12", percent: 12 }, routine_coupon: { code: "ROUTINE10", percent: 10 } },
  ...over,
});

describe("format (CLAUDE.md §6 money rules)", () => {
  it("final price = round2(price × (1 − discount/100)): 50 JD at 50% → 25", () => {
    expect(finalPrice(50, 50)).toBe(25);
    expect(finalPrice(18, 11)).toBe(16.02);
    expect(money(25, "ar")).toBe("25.00 د.أ");
    expect(money(19.8, "ar")).toBe("19.80 د.أ");
    expect(money(19.8, "en")).toBe("19.80 JD");
    expect(round2(1.005)).toBe(1.01);
  });
  it("percent and expiry formats", () => {
    expect(percent(50)).toBe("50");
    expect(percent(12.5)).toBe("12.5");
    expect(monthYear("2028-07-15")).toBe("07/2028");
    expect(monthYear(null)).toBeNull();
    expect(monthYear("bad")).toBeNull();
  });
});

describe("text search", () => {
  it("ignores case, Arabic diacritics and letter variants", () => {
    expect(normalize("رِيتِينول")).toBe("ريتينول");
    expect(normalize("أحماض")).toBe("احماض");
    expect(normalize("Avène")).toBe("avene");
    expect(matchesQuery(normalize("سيروم Retinol فيتامين"), "retinol سيروم")).toBe(true);
    expect(matchesQuery(normalize("سيروم"), "سيروم كريم")).toBe(false);
  });
});

describe("sanitizeSvgFragment", () => {
  it("keeps shapes and safe attributes", () => {
    expect(sanitizeSvgFragment('<circle cx="12" cy="12" r="8.5"/><path d="M8 9.5c1-1 2.5-.8 3 .2"/>')).toBe('<circle cx="12" cy="12" r="8.5"/><path d="M8 9.5c1-1 2.5-.8 3 .2"/>');
  });
  it("drops scripts, event handlers, links and url()", () => {
    const out = sanitizeSvgFragment('<script>alert(1)</script><path d="M1 1" onload="alert(1)"/><a href="javascript:x"><circle r="2" fill="url(#x)"/></a><foreignObject><img src=x onerror=alert(1)></foreignObject>');
    expect(out).toBe('<path d="M1 1"/><circle r="2"/>');
    expect(out).not.toMatch(/script|onload|href|url|img/i);
  });
  it("handles empty input", () => expect(sanitizeSvgFragment(null)).toBe(""));
});

describe("shop URL state", () => {
  it("parses lists, flags, max, sort and page, ignoring junk", () => {
    const f = parseFilters({ concern: "acne,DRY,<script>", skin: ["oily", "oily"], men: "1", offers: "no", max: "25", sort: "price_asc", page: "3", q: "  ريتينول " });
    expect(f.concern).toEqual(["acne", "dry"]);
    expect(f.skin).toEqual(["oily"]);
    expect(f.men).toBe(true);
    expect(f.offers).toBe(false);
    expect(f.max).toBe(25);
    expect(f.sort).toBe("price_asc");
    expect(f.page).toBe(3);
    expect(f.q).toBe("ريتينول");
    expect(parseFilters({ sort: "evil", max: "-4", page: "x" })).toEqual(emptyFilters());
  });
  it("round-trips through the query string and omits defaults", () => {
    const f = { ...emptyFilters(), concern: ["acne", "dry"], fragrance_free: true, max: 30 };
    expect(toQuery(f)).toBe("concern=acne%2Cdry&max=30&fragrance_free=1");
    expect(parseFilters(Object.fromEntries(new URLSearchParams(toQuery(f))))).toEqual(f);
    expect(hrefWith("/shop", emptyFilters())).toBe("/shop");
  });
  it("keeps a brand page's section (cat) and drops a malformed one", () => {
    const f = { ...emptyFilters(), cat: "face-serums", sort: "price_asc" as const };
    expect(toQuery(f)).toBe("cat=face-serums&sort=price_asc");
    expect(parseFilters(Object.fromEntries(new URLSearchParams(toQuery(f))))).toEqual(f);
    expect(parseFilters({ cat: "../x y" }).cat).toBe("");
  });
});

describe("brand pages (/brands/[slug])", () => {
  const concerns = [
    { slug: "acne", name: "حبوب ورؤوس سوداء", short_label: "الحبوب", description: null, icon_svg: '<circle cx="12" cy="12" r="8"/>' },
    { slug: "dry", name: "جفاف وقشور", short_label: "الجفاف", description: null, icon_svg: '<path d="M12 3v18"/>' },
  ];
  const cat = mapCatalog(raw([
    prod("a", { categories: ["face-serums"], concerns: ["dry", "acne"], sales_count: 5 }),
    prod("b", { categories: ["face-serums", "outside-menu"], concerns: ["acne"], sales_count: 9 }),
    prod("c", { categories: ["toners"], type: "toner", sales_count: 1 }),
    prod("d", { categories: ["outside-menu"], sales_count: 2 }),
    prod("v", { categories: ["toners"], brand: "Vichy", brand_slug: "vichy", concerns: ["acne"], sales_count: 50 }),
  ], { concerns }), BASE);
  const brand = cat.brands.find((b) => b.slug === "cerave")!;
  const vichy = cat.brands.find((b) => b.slug === "vichy")!;

  it("lists the brand's sections from the category tree, most products first, counted over the brand only", () => {
    const d = brandHeadData(cat, brand, emptyFilters(), "/brands/cerave");
    expect(d.total).toBe(4);
    expect(d.sections.map((x) => [x.slug, x.count])).toEqual([["face-serums", 2], ["toners", 1]]);
    expect(d.current).toBeNull();
    expect(d.allHref).toBe("/brands/cerave");
    expect(d.sections[0].href).toBe("/brands/cerave?cat=face-serums");
  });
  it("marks the section in the URL, ignores one the brand has no products in, and keeps only the sort", () => {
    const on = brandHeadData(cat, brand, { ...emptyFilters(), cat: "toners", sort: "price_asc", concern: ["acne"], page: 2 }, "/brands/cerave");
    expect(on.current).toBe("toners");
    expect(on.sections.find((x) => x.slug === "toners")!.current).toBe(true);
    expect(on.sections[0].href).toBe("/brands/cerave?cat=face-serums&sort=price_asc");
    expect(on.allHref).toBe("/brands/cerave?sort=price_asc");
    expect(brandHeadData(cat, brand, { ...emptyFilters(), cat: "outside-menu" }, "/brands/cerave").current).toBeNull();
  });
  it("what the brand treats: its concerns, most products first, filled in proportion, each leading to its results", () => {
    const d = brandHeadData(cat, brand, emptyFilters(), "/brands/cerave");
    expect(d.needs!.kind).toBe("concern");
    expect(d.needs!.items.map((x) => [x.slug, x.count, x.share])).toEqual([["acne", 2, 100], ["dry", 1, 50]]);
    expect(d.needs!.items[0].icon).toContain("circle");
    expect(d.needs!.items[0].href).toBe("/brands/cerave?concern=acne#brand-results");
    expect(d.needs!.items[0].current).toBe(false);
    // the concern in the URL is marked and leads back to all (keeping the sort)
    const on = brandHeadData(cat, brand, { ...emptyFilters(), concern: ["acne"], sort: "price_asc" }, "/brands/cerave");
    expect(on.needs!.items[0].current).toBe(true);
    expect(on.needs!.items[0].href).toBe("/brands/cerave?sort=price_asc#brand-results");
    expect(on.needs!.items[1].href).toBe("/brands/cerave?concern=dry&sort=price_asc#brand-results");
  });
  it("falls back to product types, and shows nothing with fewer than 2 of either", () => {
    const typed = mapCatalog(raw([prod("x", { type: "serum" }), prod("y", { type: "toner" }), prod("z", { concerns: ["acne"] })], { concerns }), BASE);
    const d = brandHeadData(typed, brand, emptyFilters(), "/brands/cerave");
    expect(d.needs!.kind).toBe("type");
    expect(d.needs!.items.map((x) => [x.slug, x.count, x.icon])).toEqual([["serum", 2, null], ["toner", 1, null]]);
    expect(d.needs!.items[1].href).toBe("/brands/cerave?type=toner#brand-results");
    expect(brandHeadData(cat, vichy, emptyFilters(), "/brands/vichy").needs).toBeNull();
    // 2 typed products out of 10 don't speak for the brand: no panel
    const few = mapCatalog(raw([prod("x", { type: "serum" }), prod("y", { type: "toner" }), ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => prod(`u${i}`, { type: null }))]), BASE);
    expect(brandHeadData(few, brand, emptyFilters(), "/brands/cerave").needs).toBeNull();
  });
  it("an empty brand has no sections and no needs", () => {
    expect(brandHeadData(cat, vichy, emptyFilters(), "/brands/vichy").total).toBe(1);
    const none = brandHeadData(mapCatalog(raw([]), BASE), brand, emptyFilters(), "/brands/cerave");
    expect([none.total, none.sections.length, none.needs]).toEqual([0, 0, null]);
  });
  it("the brand card carries type · size and the first concern the product treats", () => {
    const a = cat.products.find((p) => p.slug === "a")!;
    expect(toBrandCard(a, cat)).toMatchObject({ meta: "سيروم", need: "الجفاف" });
    expect(toBrandCard(cat.products.find((p) => p.slug === "c")!, cat).need).toBeNull();
  });
});

describe("runShop", () => {
  const cat = mapCatalog(raw([
    prod("a", { concerns: ["acne"], skin_types: ["oily"], final_price: 9, price: 9, sales_count: 5, categories: ["face-serums"] }),
    prod("b", { discount_percent: 50, price: 50, final_price: 25, sales_count: 9, ingredients: ["retinol"], brand: "Vichy", brand_slug: "vichy", type: "toner", categories: ["toners"] }),
    prod("c", { all_skin_types: true, fragrance_free: true, for_men: true, final_price: 14, price: 14, sales_count: 1 }),
  ]), BASE);

  it("filters by every URL dimension", () => {
    const f = emptyFilters();
    expect(runShop(cat, { ...f, concern: ["acne"] }).items.map((p) => p.slug)).toEqual(["a"]);
    expect(runShop(cat, { ...f, skin: ["oily"] }).items.map((p) => p.slug).sort()).toEqual(["a", "c"]); // all skin types match too
    expect(runShop(cat, { ...f, type: ["toner"] }).items.map((p) => p.slug)).toEqual(["b"]);
    expect(runShop(cat, { ...f, ingredient: ["retinol"] }).items.map((p) => p.slug)).toEqual(["b"]);
    expect(runShop(cat, { ...f, brand: ["vichy"] }).items.map((p) => p.slug)).toEqual(["b"]);
    expect(runShop(cat, { ...f, max: 10 }).items.map((p) => p.slug)).toEqual(["a"]);
    expect(runShop(cat, { ...f, fragrance_free: true }).items.map((p) => p.slug)).toEqual(["c"]);
    expect(runShop(cat, { ...f, men: true }).items.map((p) => p.slug)).toEqual(["c"]);
    expect(runShop(cat, { ...f, q: "ريتينول" }).items.map((p) => p.slug)).toEqual(["b"]); // via ingredient name
  });
  it("offers = products with their own discount", () => {
    expect(runShop(cat, emptyFilters(), { offers: true }).items.map((p) => p.slug)).toEqual(["b"]);
  });
  describe("/offers default order: face care first, brands taking turns", () => {
    const img = { url: "/uploads/x.webp", alternativeText: "", width: 10, height: 10, alt: "" };
    const sale = (slug: string, o: Partial<RawListProduct>) => prod(slug, { discount_percent: 20, price: 10, final_price: 8, images: [img], ...o });
    const vichy = { brand: "Vichy", brand_slug: "vichy" };
    const products = [
      sale("baby", { ...vichy, categories: [], sales_count: 50 }), // most sold, but not skin care
      sale("lip", { categories: ["skin-care"] }), // skin care, not core face care
      sale("serum-a", { categories: ["face-serums"] }),
      sale("toner-a", { categories: ["toners"] }),
      sale("serum-v", { ...vichy, categories: ["face-serums"] }),
      sale("no-photo", { ...vichy, categories: ["face-serums"], images: [] }),
    ];
    const order = (c: ReturnType<typeof mapCatalog>, f = emptyFilters()) => runShop(c, f, { offers: true }).items.map((p) => p.slug);

    it("core face care, then other skin care, then the rest; brands in their Strapi order take turns", () => {
      expect(order(mapCatalog(raw(products), BASE))).toEqual(["serum-a", "serum-v", "toner-a", "no-photo", "lip", "baby"]);
    });
    it("reordering the brands in Strapi changes who leads", () => {
      const c = mapCatalog(raw(products, { brands: [...raw([]).brands].reverse() }), BASE);
      expect(order(c).slice(0, 3)).toEqual(["serum-v", "serum-a", "toner-a"]);
    });
    it("the price and discount sorts and the other pages keep their own order", () => {
      const c = mapCatalog(raw(products), BASE);
      expect(order(c, { ...emptyFilters(), sort: "price_asc" })).toEqual(sortProducts(presetPool(c, { offers: true }), "price_asc").map((p) => p.slug));
      expect(runShop(c, emptyFilters()).items[0].slug).toBe("baby"); // /shop: most sold first
    });
  });
  it('"Show in offers" off keeps a discounted product off /offers only', () => {
    const sale = { discount_percent: 20, price: 10, final_price: 8 };
    const c = mapCatalog(raw([
      prod("on", { ...sale, show_in_offers: true, sales_count: 3 }),
      prod("off", { ...sale, show_in_offers: false, sales_count: 9 }),
      prod("unset", { ...sale, sales_count: 1 }), // an older API without the field: shown
      prod("full-price", { show_in_offers: true }), // switched on but no discount: not an offer
    ]), BASE);
    const slugs = (r: { slug: string }[]) => r.map((p) => p.slug);
    expect(slugs(runShop(c, emptyFilters(), { offers: true }).items)).toEqual(["on", "unset"]);
    expect(slugs(presetPool(c, { offers: true }))).toEqual(["on", "unset"]);
    expect(facetCounts(c, presetPool(c, { offers: true })).total).toBe(2);
    // the discount itself stays: /shop's "offers" filter and the price still show it
    expect(slugs(runShop(c, { ...emptyFilters(), offers: true }).items)).toEqual(["off", "on", "unset"]);
    expect(c.products.find((p) => p.slug === "off")?.finalPrice).toBe(8);
  });
  it("a parent category includes its children's products", () => {
    expect([...categorySlugs(cat, "skin-care")].sort()).toEqual(["face-serums", "skin-care", "toners"]);
    expect(runShop(cat, emptyFilters(), { category: "skin-care" }).items.map((p) => p.slug).sort()).toEqual(["a", "b"]);
    expect(runShop(cat, emptyFilters(), { category: "toners" }).items.map((p) => p.slug)).toEqual(["b"]);
  });
  it("sorts by popularity (sales) and price", () => {
    expect(runShop(cat, emptyFilters()).items.map((p) => p.slug)).toEqual(["b", "a", "c"]);
    expect(sortProducts(cat.products, "price_asc").map((p) => p.slug)).toEqual(["a", "c", "b"]);
    expect(sortProducts(cat.products, "price_desc").map((p) => p.slug)).toEqual(["b", "c", "a"]);
  });
  it("on equal sales, products with a photo come first", () => {
    const img = { url: "/uploads/x.webp", alternativeText: "", width: 10, height: 10, alt: "" };
    const c = mapCatalog(raw([prod("plain"), prod("photo", { images: [img] })]), BASE);
    expect(sortProducts(c.products, "popular").map((p) => p.slug)).toEqual(["photo", "plain"]);
  });
  it("products without a price: shown, but last in price sorts and outside a max-price filter", () => {
    const c = mapCatalog(raw([prod("np", { price: null, final_price: null }), prod("cheap", { price: 5, final_price: 5 })]), BASE);
    const np = c.products.find((p) => p.slug === "np")!;
    expect([np.priced, np.price, np.finalPrice, np.discountPercent]).toEqual([false, 0, 0, 0]);
    expect(sortProducts(c.products, "price_asc").map((p) => p.slug)).toEqual(["cheap", "np"]);
    expect(sortProducts(c.products, "price_desc").map((p) => p.slug)).toEqual(["cheap", "np"]);
    expect(runShop(c, { ...emptyFilters(), max: 100 }).items.map((p) => p.slug)).toEqual(["cheap"]);
    expect(runShop(c, emptyFilters()).total).toBe(2);
  });
  it("paginates and clamps the page", () => {
    const many = mapCatalog(raw(Array.from({ length: PAGE_SIZE + 3 }, (_, i) => prod(`p${i}`))), BASE);
    const p2 = runShop(many, { ...emptyFilters(), page: 2 });
    expect([p2.total, p2.pages, p2.page, p2.items.length]).toEqual([PAGE_SIZE + 3, 2, 2, 3]);
    expect(runShop(many, { ...emptyFilters(), page: 99 }).page).toBe(2);
  });
  it("counts facets over the whole catalogue", () => {
    const c = facetCounts(cat);
    expect(c.skin.oily).toBe(2);
    expect(c.brand.cerave).toBe(2);
  });
});

describe("category pages: scoped filters, sub-category pills, more from the parent", () => {
  const cats = { categories: [{ slug: "mother-baby", name: "الأم والطفل", sort: 0, children: [
    { slug: "baby-food", name: "غذاء", sort: 0 }, { slug: "baby-supplies", name: "مستلزمات", sort: 1 }, { slug: "baby-devices", name: "أجهزة", sort: 2 },
  ] }, { slug: "skin-care", name: "البشرة", sort: 1, children: [{ slug: "face-serums", name: "سيرومات", sort: 0 }] }, { slug: "solo", name: "وحيد", sort: 2, children: [] }],
    brands: ["abbott", "chicco", "avent", "cerave"].map((slug) => ({ slug, name: slug, origin_country: null, description: null, logo: null })) };
  const cat = mapCatalog(raw([
    prod("food", { categories: ["baby-food"], brand: "Abbott", brand_slug: "abbott", type: null, price: null, final_price: null, sales_count: 1 }),
    prod("s1", { categories: ["baby-supplies"], brand_slug: "chicco", type: null, price: null, final_price: null, sales_count: 9 }),
    prod("s2", { categories: ["baby-supplies"], brand_slug: "avent", type: null, discount_percent: 10, price: 10, final_price: 9, sales_count: 5 }),
    prod("s3", { categories: ["baby-supplies"], brand_slug: "avent", type: null, price: null, final_price: null, sales_count: 7, stock_status: "out_of_stock" }),
    prod("own", { categories: ["mother-baby"], brand_slug: "chicco", type: null, price: null, final_price: null, sales_count: 3 }),
    prod("serum", { categories: ["face-serums"], concerns: ["acne"], skin_types: ["oily"], fragrance_free: true, sales_count: 99 }),
  ], cats), BASE);

  it("the pool is the route's own products (category with its children)", () => {
    expect(presetPool(cat, { category: "baby-supplies" }).map((p) => p.slug).sort()).toEqual(["s1", "s2", "s3"]);
    expect(presetPool(cat, { category: "mother-baby" })).toHaveLength(5);
    expect(presetPool(cat)).toHaveLength(6);
  });
  it("counts filters inside the pool only: no skin filters on a baby category", () => {
    const c = facetCounts(cat, presetPool(cat, { category: "baby-supplies" }));
    expect(c.total).toBe(3);
    expect([c.skin.oily, c.concern.acne, c.flags.fragrance_free]).toEqual([0, 0, 0]);
    expect([c.brand.avent, c.brand.chicco, c.flags.offers]).toEqual([2, 1, 1]);
    expect(facetCounts(cat).skin.oily).toBe(1); // /shop still counts the whole catalogue
  });
  it("offers an option only when it narrows the list", () => {
    expect([narrows(0, 3), narrows(1, 3), narrows(3, 3), narrows(1, 1)]).toEqual([false, true, false, false]);
  });
  it("shows a price slider only with two different known prices", () => {
    expect(hasPriceRange(presetPool(cat, { category: "baby-supplies" }))).toBe(false);
    expect(hasPriceRange(cat.products)).toBe(true);
    expect(priceCeiling(cat.products)).toBe(10);
  });
  it("pills: a child shows 'all' for its parent + siblings with products, itself current", () => {
    const n = categoryNav(cat, "baby-food");
    expect(n.parent?.slug).toBe("mother-baby");
    expect(n.items.map((i) => [i.slug, i.count, i.current, i.all])).toEqual([
      ["mother-baby", 5, false, true], ["baby-food", 1, true, false], ["baby-supplies", 3, false, false],
    ]); // baby-devices has no products → left out
  });
  it("pills: a parent is the current 'all'; a top level without children has none", () => {
    const n = categoryNav(cat, "mother-baby");
    expect(n.parent).toBeNull();
    expect(n.items.filter((i) => i.current).map((i) => i.slug)).toEqual(["mother-baby"]);
    expect(categoryNav(cat, "solo").items).toEqual([]);
    expect(categoryNav(cat, "nope").items).toEqual([]);
  });
  it("more from the parent: best sellers first, never sold out, without the ones already shown", () => {
    expect(categoryBestSellers(cat, "mother-baby", new Set(["food"]), 10).map((p) => p.slug)).toEqual(["s1", "s2", "own"]);
    expect(categoryBestSellers(cat, "mother-baby", new Set(), 2).map((p) => p.slug)).toEqual(["s1", "s2"]);
  });
});

describe("mapCatalog / product view models", () => {
  it("maps stock status to card states without any quantity", () => {
    const cat = mapCatalog(raw([prod("low", { stock_status: "low_stock" }), prod("out", { stock_status: "out_of_stock" })]), BASE);
    expect(cat.products.map((p) => p.stock)).toEqual(["low", "out"]);
    expect(JSON.stringify(cat)).not.toMatch(/quantity/);
  });
  it("keeps a 50% discount: 25.00 final, 50.00 original", () => {
    const [p] = mapCatalog(raw([prod("x", { price: 50, discount_percent: 50, final_price: 25 })]), BASE).products;
    expect([p.finalPrice, p.price, p.discountPercent]).toEqual([25, 50, 50]);
  });
  it("product detail: conflicts, how-to-use fallback from the product type, expiry", () => {
    const cat = mapCatalog(raw([prod("r", { ingredients: ["retinol"] })]), BASE);
    const detail = mapProductDetail({ ...prod("r", { ingredients: ["retinol"] }), short_description: null, description: [], how_to_use: null, texture_image: null, seo: null } as RawProduct, cat, BASE);
    expect(detail.conflicts).toEqual([{ mine: "ريتينول", other: "أحماض AHA", advice: "الأحماض بنفس الخطوة" }]);
    expect(detail.howToUse).toBe("3 نقاط");
    expect(detail.expiry).toBe("01/2028");
    expect(detail.typeName).toBe("سيروم");
  });
});

describe("rails and bundles", () => {
  const cat = mapCatalog(raw([
    prod("a", { sales_count: 1, created_at: "2026-03-01" }),
    prod("b", { sales_count: 9, discount_percent: 10, price: 20, final_price: 18, created_at: "2026-01-01" }),
    prod("c", { sales_count: 5, featured: true, created_at: "2026-02-01" }),
  ]), BASE);
  it("picks products by rail source", () => {
    const slugs = (ps: ProductVM[]) => ps.map((p) => p.slug);
    expect(slugs(railProducts(cat, "best_sellers", [], 8))).toEqual(["b", "c", "a"]);
    expect(slugs(railProducts(cat, "on_sale", [], 8))).toEqual(["b"]);
    expect(slugs(railProducts(cat, "new_arrivals", [], 2))).toEqual(["a", "c"]);
    expect(slugs(railProducts(cat, "manual", ["c", "missing", "a"], 8))).toEqual(["c", "a"]);
    expect(slugs(railProducts(cat, "top_rated", [], 1))).toEqual(["c"]);
  });
  it("on_sale = the best offers: listed on /offers, not sold out, face care first, brands taking turns (homepage, owner 2026-12-08)", () => {
    const pic = [{ url: "/uploads/p.jpg", alt: "", width: 400, height: 400 }];
    const sale = { discount_percent: 10, price: 20, final_price: 18, images: pic };
    const c = mapCatalog(raw([
      prod("x1", { ...sale, categories: ["face-serums"], brand_slug: "cerave", sales_count: 1 }),
      prod("x2", { ...sale, categories: ["face-serums"], brand_slug: "cerave", sales_count: 5 }),
      prod("x3", { ...sale, categories: ["toners"], brand_slug: "vichy" }),
      prod("x4", { ...sale, categories: [], brand_slug: "vichy", sales_count: 99 }),
      prod("hidden", { ...sale, categories: ["face-serums"], show_in_offers: false }),
      prod("gone", { ...sale, categories: ["face-serums"], stock_status: "out_of_stock" }),
      prod("full", { categories: ["face-serums"], images: pic }),
    ]), BASE);
    const slugs = (ps: ProductVM[]) => ps.map((p) => p.slug);
    expect(slugs(railProducts(c, "on_sale", [], 8))).toEqual(["x2", "x3", "x1", "x4"]);
    expect(slugs(railProducts(c, "on_sale", [], 2))).toEqual(["x2", "x3"]);
  });
  it("bundle discount skips products that have their own discount (like coupons)", () => {
    const by = new Map(cat.products.map((p) => [p.slug, p]));
    // a: 10 → 12% = 1.20 off; b: already discounted (18) → no bundle discount
    const r = bundlePrice({ slug: "x", title: "x", description: null, products: ["a", "b"], discountPercent: 0, image: null }, by, 12);
    expect([r.total, r.price]).toEqual([28, 26.8]);
  });
});

describe("rate limiter", () => {
  it("allows `limit` hits per window per key", () => {
    const rl = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect([rl.hit("ip", 0), rl.hit("ip", 1), rl.hit("ip", 2)]).toEqual([true, true, false]);
    expect(rl.hit("other", 2)).toBe(true);
    expect(rl.hit("ip", 1001)).toBe(true);
  });
});

describe("clientIp (rate limiting)", async () => {
  const { clientIp } = await import("./rate-limit");
  it("ignores addresses the client wrote itself and uses the one the trusted proxy added", () => {
    const h = new Headers({ "x-forwarded-for": "6.6.6.6, 203.0.113.9" }); // spoofed first, proxy-added last
    expect(clientIp(h, 1)).toBe("203.0.113.9");
    expect(clientIp(h, 2)).toBe("6.6.6.6");
    expect(clientIp(new Headers(), 1)).toBe("unknown");
    expect(clientIp(h, 0)).toBe("direct");
  });
});

describe("brandShowcase", () => {
  const cat = (brands: RawCatalog["brands"], products: RawListProduct[]) => mapCatalog(raw(products, { brands }), BASE);
  const b = (slug: string, o: Partial<RawCatalog["brands"][number]> = {}) => ({ slug, name: slug.toUpperCase(), origin_country: null, description: null, logo: null, ...o });

  it("keeps the picked order, counts products and maps sub-categories to their top-level tab", () => {
    const c = cat([b("cerave"), b("vichy"), b("eucerin")], [
      prod("a", { brand_slug: "vichy", categories: ["face-serums"] }),
      prod("b", { brand_slug: "vichy", categories: ["toners"] }),
      prod("c", { brand_slug: "cerave", categories: [] }),
    ]);
    const r = brandShowcase(c, ["vichy", "missing", "cerave", "vichy"]);
    expect(r.brands.map((x) => [x.slug, x.count, x.cats])).toEqual([["vichy", 2, ["skin-care"]], ["cerave", 1, []]]);
    expect(r.tabs).toEqual([{ slug: "skin-care", name: "العناية بالبشرة" }]);
  });

  it("falls back to the menu brands, then to the brands with most products, and caps the list", () => {
    const products = [prod("a", { brand_slug: "eucerin" }), prod("b", { brand_slug: "eucerin" }), prod("c", { brand_slug: "vichy" })];
    expect(brandShowcase(cat([b("cerave"), b("vichy", { show_in_menu: true })], products), []).brands.map((x) => x.slug)).toEqual(["vichy"]);
    expect(brandShowcase(cat([b("cerave"), b("vichy"), b("eucerin")], products), [], 2).brands.map((x) => x.slug)).toEqual(["eucerin", "vichy"]);
  });
});

describe("offers (/offers)", () => {
  const cat = mapCatalog(
    raw([
      prod("a", { brand_slug: "vichy", price: 20, discount_percent: 10, final_price: 18 }),
      prod("b", { brand_slug: "cerave", price: 50, discount_percent: 25, final_price: 37.5 }),
      prod("c", { brand_slug: "vichy", price: 10, discount_percent: 25, final_price: 7.5 }),
      prod("d", { brand_slug: "cerave", price: 30 }),
      prod("e", { brand_slug: "vichy", price: null as unknown as number, discount_percent: 40, final_price: null as unknown as number }),
    ]),
    "http://x",
  );
  const deals = presetPool(cat, { offers: true });

  it("only lists priced products with a discount", () => {
    // e has a discount but no price yet, so it isn't an offer
    expect(deals.map((p) => p.slug).sort()).toEqual(["a", "b", "c"]);
  });

  it("sorts by the biggest discount, then the biggest saving", () => {
    expect(sortProducts(deals, "discount").map((p) => p.slug)).toEqual(["b", "c", "a"]); // b and c both 25%: b saves more
    expect(parseFilters({ sort: "discount" }).sort).toBe("discount");
  });
});

describe("categories directory (/categories)", () => {
  const pic = [{ url: "/uploads/p.jpg", alt: "", width: 400, height: 400 }];
  const c = mapCatalog(
    raw(
      [
        prod("s1", { categories: ["face-serums"], brand_slug: "cerave", sales_count: 5, images: pic }),
        prod("s2", { categories: ["face-serums"], brand_slug: "cerave", sales_count: 9, images: pic }),
        prod("s3", { categories: ["face-serums"], brand_slug: "vichy", sales_count: 1, images: pic }),
        prod("t1", { categories: ["toners"], brand_slug: "cerave", sales_count: 3, images: pic }),
        prod("t2", { categories: ["toners"], brand_slug: "vichy", sales_count: 2, images: pic }),
        prod("out", { categories: ["face-serums"], brand_slug: "eucerin", sales_count: 99, images: pic, stock_status: "out_of_stock" }),
        prod("bare", { categories: ["face-serums"], brand_slug: "eucerin", sales_count: 50 }),
        prod("own", { categories: ["skin-care"], brand_slug: "cerave", images: pic }),
      ],
      {
        categories: [
          { slug: "skin-care", name: "العناية بالبشرة", sort: 0, children: [{ slug: "face-serums", name: "سيرومات", sort: 0 }, { slug: "masks", name: "ماسكات", sort: 1 }, { slug: "toners", name: "تونر", sort: 2 }] },
          { slug: "hair-care", name: "العناية بالشعر", sort: 1, children: [] },
        ],
      },
    ),
    BASE,
  );
  const [skin, hair] = categoryDirectory(c);

  it("lists every department in the Strapi order with its counts, and only sub-categories that have products", () => {
    expect(categoryDirectory(c).map((d) => d.slug)).toEqual(["skin-care", "hair-care"]);
    expect(skin.count).toBe(8);
    expect(skin.brands).toBe(3);
    expect(skin.children).toEqual([{ slug: "face-serums", name: "سيرومات", count: 5 }, { slug: "toners", name: "تونر", count: 2 }]);
    expect(hair).toMatchObject({ count: 0, brands: 0, children: [], photos: [] });
  });

  it("pictures a department with one best seller from each of its biggest sub-categories, each from another brand, with a photo and in stock", () => {
    // face serums: s2 (CeraVe, most sold with a photo and in stock); toners: t2 (t1 is CeraVe again); then the next best seller
    expect(skin.photos.map((p) => p.slug)).toEqual(["s2", "t2", "s1"]);
    expect(categoryDirectory(c, 2)[0].photos.map((p) => p.slug)).toEqual(["s2", "t2"]);
  });
});
