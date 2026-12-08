import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { ArticleVM, ProductDetailVM, SiteChrome } from "./mappers";

// lib/seo.ts reads the environment (SITE_URL) through serverEnv(), which keeps the first value it parses:
// each test file gets its own module instances, so it is set before the first import.
const ENV = { STRAPI_URL: "http://localhost:1337", REVALIDATE_SECRET: "a-very-long-shared-secret-123", SITE_URL: "https://shop.example/some/path" };
let seo: typeof import("./seo");
let robots: typeof import("../app/robots").default;
let JsonLd: typeof import("../components/JsonLd").JsonLd;

beforeAll(async () => {
  for (const [k, v] of Object.entries(ENV)) vi.stubEnv(k, v);
  seo = await import("./seo");
  robots = (await import("../app/robots")).default;
  JsonLd = (await import("../components/JsonLd")).JsonLd;
});

const chrome = (over: Partial<SiteChrome> = {}): SiteChrome => ({
  siteName: "MaxBeautyjo",
  siteNameEn: "MaxBeautyjo",
  logo: { url: "https://cdn.example/logo.png", alt: "MaxBeautyjo", width: 1200, height: 239 },
  logoDark: null,
  favicon: null,
  appIcon: null,
  searchPlaceholder: null,
  announcements: [],
  nav: [],
  footer: { text: null, columns: [], copyright: null },
  seo: { title: "MaxBeautyjo · عناية البشرة", description: "روتين عناية بالبشرة.", image: null, canonical: null },
  ...over,
});

const product = (over: Partial<ProductDetailVM> = {}) =>
  ({
    slug: "cerave-cream",
    name: "كريم مرطب 340 غ",
    brand: "CeraVe",
    priced: true,
    price: 20,
    finalPrice: 16,
    discountPercent: 20,
    stock: "low",
    images: [{ url: "https://cdn.example/p.webp", alt: "x", width: 800, height: 800 }],
    typeName: "مرطب",
    size: "340 غ",
    ...over,
  }) as ProductDetailVM;

describe("addresses", () => {
  it("uses the origin of SITE_URL only", () => {
    expect(seo.siteUrl()).toBe("https://shop.example");
  });
  it("gives Arabic plain paths and English /en paths", () => {
    expect(seo.absoluteUrl("ar", "/")).toBe("https://shop.example/");
    expect(seo.absoluteUrl("en", "/")).toBe("https://shop.example/en");
    expect(seo.absoluteUrl("ar", "/shop")).toBe("https://shop.example/shop");
    expect(seo.absoluteUrl("en", "/products/x")).toBe("https://shop.example/en/products/x");
  });
  it("links the page to itself (canonical) and to both languages with Arabic as x-default", () => {
    expect(seo.alternatesFor("en", "/brands/cerave")).toEqual({
      canonical: "https://shop.example/en/brands/cerave",
      languages: { ar: "https://shop.example/brands/cerave", en: "https://shop.example/en/brands/cerave", "x-default": "https://shop.example/brands/cerave" },
    });
  });
});

describe("text", () => {
  it("clips descriptions at a word, at most 160 characters", () => {
    expect(seo.clip("  short   text ")).toBe("short text");
    expect(seo.clip(null)).toBeUndefined();
    expect(seo.clip("   ")).toBeUndefined();
    const long = "كلمة ".repeat(60);
    const out = seo.clip(long)!;
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.endsWith("…")).toBe(true);
    expect(out).not.toMatch(/\s…$/);
  });
  it("adds the delivery sentence to short descriptions only", () => {
    expect(seo.withShipping("ar", "اختبار بشرة سريع.", "خلال 24–48 ساعة")).toBe("اختبار بشرة سريع. توصيل داخل الأردن خلال 24–48 ساعة والدفع عند الاستلام.");
    expect(seo.withShipping("en", null, "")).toBe("Delivery across Jordan, cash on delivery.");
    const long = "x".repeat(120);
    expect(seo.withShipping("en", long, "within 2 days")).toBe(long);
  });
  it("reads plain text out of Strapi rich text", () => {
    const blocks = [
      { type: "paragraph", children: [{ type: "text", text: "Hello " }, { type: "text", text: "world." }] },
      { type: "list", children: [{ type: "list-item", children: [{ type: "text", text: "One" }] }] },
    ];
    expect(seo.blocksText(blocks)).toBe("Hello world. One");
    expect(seo.blocksText(null)).toBe("");
  });
  it("adds the brand to a product title unless the name already has it", () => {
    expect(seo.productTitle("ar", "كريم مرطب", "CeraVe")).toBe("كريم مرطب من CeraVe");
    expect(seo.productTitle("en", "Moisturising Cream", "CeraVe")).toBe("CeraVe Moisturising Cream");
    expect(seo.productTitle("en", "Cerave Moisturising Cream", "CeraVe")).toBe("Cerave Moisturising Cream");
    expect(seo.productTitle("ar", "كريم", null)).toBe("كريم");
  });
});

describe("pageMetadata", () => {
  it("builds the title, canonical, hreflang, Open Graph and X card", () => {
    const m = seo.pageMetadata({ locale: "en", path: "/shop", chrome: chrome(), title: "Shop all", description: "All products." });
    expect(m.title).toBe("Shop all");
    expect(m.description).toBe("All products.");
    expect(m.alternates?.canonical).toBe("https://shop.example/en/shop");
    expect(m.robots).toMatchObject({ index: true, follow: true });
    expect(m.openGraph).toMatchObject({ type: "website", url: "https://shop.example/en/shop", siteName: "MaxBeautyjo", locale: "en_US", alternateLocale: ["ar_AR"] });
    // no picture of its own and none in Strapi Global: the generated card
    expect(m.openGraph?.images).toEqual([{ url: "https://shop.example/share.png", width: 1200, height: 630, alt: "MaxBeautyjo" }]);
    expect(m.twitter).toMatchObject({ card: "summary_large_image" });
  });
  it("prefers the page's own picture, then Strapi's share image", () => {
    const own = { url: "https://cdn.example/a.jpg", alt: "", width: 800, height: 600 };
    const m1 = seo.pageMetadata({ locale: "ar", path: "/learn/a", chrome: chrome(), title: "مقال", image: own, article: { publishedTime: "2026-12-01T00:00:00Z", modifiedTime: null, section: "روتين" } });
    expect(m1.openGraph?.images).toEqual([{ ...own, alt: "مقال" }]);
    expect(m1.openGraph).toMatchObject({ type: "article", publishedTime: "2026-12-01T00:00:00Z", section: "روتين" });
    const share = { url: "https://cdn.example/share.jpg", alt: "Share", width: 1200, height: 630 };
    const m2 = seo.pageMetadata({ locale: "ar", path: "/", chrome: chrome({ seo: { title: null, description: null, image: share, canonical: null } }), title: "Home", absoluteTitle: true });
    expect(m2.title).toEqual({ absolute: "Home" });
    expect(m2.openGraph?.images).toEqual([share]);
  });
});

describe("Strapi patterns (SEO settings)", () => {
  it("fills variables and drops a [ … ] part whose variable is empty", () => {
    expect(seo.fillTemplate("{name}[ من {brand}]", { name: "كريم مرطب", brand: "CeraVe" })).toBe("كريم مرطب من CeraVe");
    expect(seo.fillTemplate("{name}[ من {brand}]", { name: "كريم مرطب", brand: null })).toBe("كريم مرطب");
    expect(seo.fillTemplate("[{brand} ]{name}", { name: "Cream", brand: "" })).toBe("Cream");
    expect(seo.fillTemplate("تسوّق {name}[: {children}][، من ماركات مثل {brands}].", { name: "العناية", children: "", brands: "A، B" })).toBe("تسوّق العناية، من ماركات مثل A، B.");
  });
  it("treats unknown variables as empty and never re-reads inserted values", () => {
    expect(seo.fillTemplate("{name} {nope}.", { name: "X" })).toBe("X.");
    expect(seo.fillTemplate("{name}[ {brand}]", { name: "{brand} [x]", brand: "B" })).toBe("{brand} [x] B");
    expect(seo.fillTemplate("[ {count} منتج]", { count: 0 })).toBe("0 منتج");
  });
  it("drops optional parts, the last first, while the text is too long, so it never ends mid-sentence", () => {
    const p = "تسوّق {name}[ من {brand}][ ضمن {category}]. توصيل[ {delivery}].";
    const vars = { name: "كريم", brand: "CeraVe", category: "العناية", delivery: "خلال يومين" };
    expect(seo.fillTemplate(p, vars)).toBe("تسوّق كريم من CeraVe ضمن العناية. توصيل خلال يومين.");
    expect(seo.fillTemplate(p, vars, 40)).toBe("تسوّق كريم من CeraVe ضمن العناية. توصيل.");
    expect(seo.fillTemplate(p, vars, 30)).toBe("تسوّق كريم من CeraVe. توصيل.");
    expect(seo.fillTemplate(p, vars, 5)).toBe("تسوّق كريم. توصيل.");
    expect(seo.fromPattern(`{name}.[ ${"x".repeat(200)}]`, { name: "A" })).toBe("A.");
  });
  it("gives null for a missing or empty pattern, so the built-in wording is used", () => {
    expect(seo.fromPattern(null, { name: "x" })).toBeNull();
    expect(seo.fromPattern("[{brand}]", { brand: "" })).toBeNull();
  });
  it("uses Strapi's delivery sentence when there is one", () => {
    expect(seo.withShipping("ar", "وصف قصير.", "خلال يومين", "توصيل[ {delivery}] بالأردن.")).toBe("وصف قصير. توصيل خلال يومين بالأردن.");
  });
  it("lists the most common names first, without repeats", () => {
    expect(seo.mostCommon(["A", "B", "B", null, "C", "B", "A"], 2)).toEqual(["B", "A"]);
    expect(seo.listOf("ar", ["أ", "ب", "أ", "ج", "د"], 3)).toBe("أ، ب، ج");
    expect(seo.listOf("en", ["A", "B"])).toBe("A, B");
  });
});

describe("Strapi canonical link and titles with the store name", () => {
  it("turns the stored path into a full address, keeps full addresses and ignores anything else", () => {
    expect(seo.canonicalUrl("/products/x")).toBe("https://shop.example/products/x");
    expect(seo.canonicalUrl(" /en/products/x/ ")).toBe("https://shop.example/en/products/x");
    expect(seo.canonicalUrl("/")).toBe("https://shop.example/");
    expect(seo.canonicalUrl("https://other.example/a")).toBe("https://other.example/a");
    for (const bad of [null, "", "products/x", "//evil.example/x", "javascript:alert(1)", "/a b"]) expect(seo.canonicalUrl(bad)).toBeNull();
  });
  it("uses the page's own address with its language pair when the link is the page itself (the automatic value)", () => {
    for (const [locale, canonical] of [["ar", "/products/x"], ["en", "/en/products/x"], ["ar", null]] as const) {
      const m = seo.pageMetadata({ locale, path: "/products/x", chrome: chrome(), title: "X", canonical });
      expect(m.alternates?.canonical).toBe(locale === "en" ? "https://shop.example/en/products/x" : "https://shop.example/products/x");
      expect(m.alternates?.languages).toMatchObject({ ar: "https://shop.example/products/x", en: "https://shop.example/en/products/x" });
    }
    expect(seo.pageMetadata({ locale: "en", path: "/", chrome: chrome(), title: "Home", canonical: "/en" }).alternates?.canonical).toBe("https://shop.example/en");
  });
  it("points to another page when the owner typed its address: no language pair, og:url follows, still indexable", () => {
    const m = seo.pageMetadata({ locale: "ar", path: "/products/x-copy", chrome: chrome(), title: "X", canonical: "/products/x" });
    expect(m.alternates).toEqual({ canonical: "https://shop.example/products/x" });
    expect((m.openGraph as { url?: string }).url).toBe("https://shop.example/products/x");
    expect(m.robots).toMatchObject({ index: true, follow: true });
  });
  it("does not add the store's name to a title that already has it", () => {
    expect(seo.pageMetadata({ locale: "ar", path: "/", chrome: chrome(), title: "MaxBeautyjo · متجر" }).title).toEqual({ absolute: "MaxBeautyjo · متجر" });
    expect(seo.pageMetadata({ locale: "ar", path: "/shop", chrome: chrome(), title: "كل المنتجات" }).title).toBe("كل المنتجات");
  });
});

describe("structured data", () => {
  it("describes a priced product with its offer", () => {
    const ld = seo.productLd("ar", product(), "MaxBeautyjo", "وصف")!;
    expect(ld).toMatchObject({
      "@type": "Product",
      name: "كريم مرطب 340 غ",
      url: "https://shop.example/products/cerave-cream",
      image: ["https://cdn.example/p.webp"],
      brand: { "@type": "Brand", name: "CeraVe" },
      offers: { "@type": "Offer", priceCurrency: "JOD", price: "16.00", availability: "https://schema.org/LimitedAvailability", seller: { name: "MaxBeautyjo" } },
    });
    expect(seo.productLd("ar", product({ stock: "out" }), "S", undefined)).toMatchObject({ offers: { availability: "https://schema.org/OutOfStock" } });
  });
  it("leaves out products without a price (never an invented offer)", () => {
    expect(seo.productLd("ar", product({ priced: false, price: 0, finalPrice: 0 }), "S", undefined)).toBeNull();
  });
  it("numbers the breadcrumb and leaves the current page without a link", () => {
    const ld = seo.breadcrumbLd("en", [{ label: "Home", href: "/" }, { label: "Brands", href: "/brands" }, { label: "CeraVe" }]);
    expect(ld.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: "https://shop.example/en" },
      { "@type": "ListItem", position: 2, name: "Brands", item: "https://shop.example/en/brands" },
      { "@type": "ListItem", position: 3, name: "CeraVe" },
    ]);
  });
  it("describes the store and its search once, without a duplicate alternate name", () => {
    const [org, site] = seo.storeLd("ar", chrome());
    expect(org).toMatchObject({ "@type": "OnlineStore", name: "MaxBeautyjo", url: "https://shop.example/", logo: { url: "https://cdn.example/logo.png" } });
    expect(org).not.toHaveProperty("alternateName");
    expect(org).not.toHaveProperty("sameAs");
    const [withSocial] = seo.storeLd("ar", chrome(), ["https://instagram.com/maxbeautyjo"]);
    expect(withSocial).toMatchObject({ sameAs: ["https://instagram.com/maxbeautyjo"] });
    expect(site).toMatchObject({ "@type": "WebSite", potentialAction: { target: { urlTemplate: "https://shop.example/shop?q={search_term_string}" } } });
  });
  it("dates an article and names the store as its publisher", () => {
    const a = { slug: "routine", title: "Routine order", tag: "Basics", cover: null, seo: { title: null, description: null, image: null }, publishedAt: "2026-12-01T10:00:00Z", updatedAt: null } as unknown as ArticleVM;
    expect(seo.articleLd("en", a, chrome(), "How to layer.")).toMatchObject({
      "@type": "Article",
      headline: "Routine order",
      datePublished: "2026-12-01T10:00:00Z",
      dateModified: "2026-12-01T10:00:00Z",
      inLanguage: "en",
      publisher: { name: "MaxBeautyjo" },
    });
  });
  it("never dates the last change before the publication", () => {
    expect(seo.modifiedAt({ publishedAt: "2026-12-04T19:26:29.944Z", updatedAt: "2026-12-04T19:26:29.939Z" })).toBe("2026-12-04T19:26:29.944Z");
    expect(seo.modifiedAt({ publishedAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-05T00:00:00Z" })).toBe("2026-12-05T00:00:00Z");
    expect(seo.modifiedAt({ publishedAt: null, updatedAt: null })).toBeNull();
  });
  it("escapes < so Strapi text can't end the script tag", () => {
    const html = renderToStaticMarkup(createElement(JsonLd, { data: { name: "</script><script>alert(1)</script>" } }));
    expect(html).not.toContain("</script><script>");
    expect(html).toContain("\\u003c/script>");
    expect(renderToStaticMarkup(createElement(JsonLd, { data: null }))).toBe("");
  });
});

describe("robots.txt", () => {
  it("keeps crawlers off the API and filtered listings in both languages, and points to the sitemap", () => {
    const r = robots();
    const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rule.disallow).toEqual(expect.arrayContaining(["/api/", "/shop?", "/categories/*?", "/en/shop?", "/en/brands/*?"]));
    // noindex pages stay crawlable, so crawlers can read their noindex
    expect(rule.disallow).not.toEqual(expect.arrayContaining(["/checkout"]));
    expect(r.sitemap).toBe("https://shop.example/sitemap.xml");
  });
});

describe("SITE_URL", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });
  it("is required in production", async () => {
    vi.resetModules();
    vi.stubEnv("STRAPI_URL", ENV.STRAPI_URL);
    vi.stubEnv("REVALIDATE_SECRET", ENV.REVALIDATE_SECRET);
    vi.stubEnv("SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    const fresh = await import("./seo");
    expect(() => fresh.siteUrl()).toThrow(/SITE_URL is required/);
  });
  it("must be an http(s) address", async () => {
    vi.resetModules();
    vi.stubEnv("STRAPI_URL", ENV.STRAPI_URL);
    vi.stubEnv("REVALIDATE_SECRET", ENV.REVALIDATE_SECRET);
    vi.stubEnv("SITE_URL", "javascript:alert(1)");
    const fresh = await import("./seo");
    expect(() => fresh.siteUrl()).toThrow(/SITE_URL/);
  });
});
