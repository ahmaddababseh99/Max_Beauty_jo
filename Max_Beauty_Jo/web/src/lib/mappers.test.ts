import { describe, expect, it } from "vitest";
import { mapSeo, mapSeoSettings, mapSiteChrome, mediaUrl, safeHref } from "./mappers";
import type { RawCatalog, RawGlobal, RawListProduct, RawSite } from "./strapi-types";

const BASE = "http://localhost:1337";

const site = (global: Partial<RawGlobal> | null): RawSite => ({
  global: global as RawGlobal | null,
  homepage: { sections: [], seo: null },
  quiz: null,
  consult_page: null,
  learn_page: null,
});

const catalog = (over: Partial<RawCatalog> = {}): RawCatalog => ({
  products: [],
  categories: [],
  brands: [],
  concerns: [{ slug: "acne", name: "حبوب", short_label: null, description: null, icon_svg: null }],
  skin_types: [],
  product_types: [{ slug: "serum", name: "سيروم", texture: null, how_to_use: null }],
  ingredients: [
    { slug: "retinol", name: "ريتينول", name_en: "Retinol", what_it_does: null, good_for: null, avoid_with: null, pregnancy_note: null, show_in_menu: true },
    { slug: "zinc", name: "زنك", name_en: "Zinc", what_it_does: null, good_for: null, avoid_with: null, pregnancy_note: null, show_in_menu: false },
  ],
  ingredient_conflicts: [],
  bundles: [],
  articles: [],
  pages: [],
  samples: [],
  governorates: [],
  settings: null,
  ...over,
});

const item = (label: string, kind: "link" | "skin_mega" | "categories_mega" | "brands_mega", url: string | null = null, extra = {}) => ({
  label, kind, url, highlight: false, visible: true, ...extra,
});

describe("safeHref", () => {
  it("allows site paths, http(s), mailto and tel", () => {
    expect(safeHref("/shop?type=serum")).toBe("/shop?type=serum");
    expect(safeHref("https://wa.me/962790000000")).toBe("https://wa.me/962790000000");
    expect(safeHref("tel:0790000000")).toBe("tel:0790000000");
  });
  it("drops dangerous or empty links", () => {
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("//evil.example")).toBeNull();
    expect(safeHref("data:text/html,x")).toBeNull();
    expect(safeHref("  ")).toBeNull();
    expect(safeHref(null)).toBeNull();
  });
});

describe("mediaUrl", () => {
  it("prefixes local uploads and keeps absolute URLs", () => {
    expect(mediaUrl("/uploads/logo.png", BASE)).toBe("http://localhost:1337/uploads/logo.png");
    expect(mediaUrl("https://cdn.example.com/a.png", BASE)).toBe("https://cdn.example.com/a.png");
  });
});

describe("mapSiteChrome", () => {
  it("keeps announcements in admin order, drops empty ones and unknown icons", () => {
    const c = mapSiteChrome(site({
      site_name: "نَضرة",
      announcements: [
        { text: "توصيل كل يوم", icon: "truck" },
        { text: "   ", icon: "shield" },
        { text: "منتجات أصلية", icon: null },
        { text: "x", icon: "rocket" as never },
      ],
    }), catalog(), BASE);
    expect(c.announcements).toEqual([
      { text: "توصيل كل يوم", icon: "truck" },
      { text: "منتجات أصلية", icon: null },
      { text: "x", icon: null },
    ]);
    expect(c.siteName).toBe("نَضرة");
  });

  it("maps the logo, the dark logo and the icons from Strapi, with the site name as the logos' alt text", () => {
    const m = (url: string, w: number, h: number) => ({ url, alt: "", width: w, height: h });
    const c = mapSiteChrome(site({
      site_name: "MaxBeautyjo",
      logo: m("/uploads/logo.png", 1200, 239),
      logo_dark: m("/uploads/logo-dark.png", 1200, 239),
      favicon: m("/uploads/icon-192.png", 192, 192),
      app_icon: m("https://cdn.example.com/apple-icon.png", 180, 180),
    }), catalog(), BASE);
    expect(c.logo).toEqual({ url: "http://localhost:1337/uploads/logo.png", alt: "MaxBeautyjo", width: 1200, height: 239 });
    expect(c.logoDark?.url).toBe("http://localhost:1337/uploads/logo-dark.png");
    expect(c.favicon).toEqual({ url: "http://localhost:1337/uploads/icon-192.png", alt: "MaxBeautyjo", width: 192, height: 192 });
    expect(c.appIcon?.url).toBe("https://cdn.example.com/apple-icon.png");
  });

  it("has no dark logo or icons when Strapi has none", () => {
    const c = mapSiteChrome(site({ logo: null }), catalog(), BASE);
    expect([c.logo, c.logoDark, c.favicon, c.appIcon]).toEqual([null, null, null, null]);
  });

  it("keeps the navigation order, label, highlight and visibility from Strapi", () => {
    const c = mapSiteChrome(site({
      navigation: [
        item("العروض", "link", "/offers"),
        item("اختبار البشرة", "link", "/skin-quiz", { highlight: true }),
        item("مخفي", "link", "/hidden", { visible: false }),
        item("خطر", "link", "javascript:alert(1)"),
        item("بدون رابط", "link", null),
      ],
    }), catalog(), BASE);
    expect(c.nav).toEqual([
      { kind: "link", label: "العروض", href: "/offers", highlight: false },
      { kind: "link", label: "اختبار البشرة", href: "/skin-quiz", highlight: true },
    ]);
  });

  it("builds تسوّق لبشرتك from the collections, then the extra columns and the promo", () => {
    const c = mapSiteChrome(site({
      navigation: [item("تسوّق لبشرتك", "skin_mega")],
      mega_concerns_title: "حسب المشكلة",
      mega_types_title: "حسب المنتج",
      mega_ingredients_title: "حسب المكوّن",
      mega_menu: [{ title: "احتياجات خاصة", links: [{ label: "العروض", url: "/offers" }] }],
      mega_promo_title: "مش عارف من وين تبدأ؟",
      mega_promo_text: null,
      mega_promo_cta: { label: "ابدأ", url: "/skin-quiz" },
    }), catalog(), BASE);
    const mega = c.nav[0];
    expect(mega.kind).toBe("skin_mega");
    if (mega.kind !== "skin_mega") return;
    expect(mega.columns.map((x) => x.title)).toEqual(["حسب المشكلة", "حسب المنتج", "حسب المكوّن", "احتياجات خاصة"]);
    expect(mega.columns[0].links).toEqual([{ label: "حبوب", href: "/concerns/acne", highlight: false }]);
    expect(mega.columns[1].links[0].href).toBe("/shop?type=serum");
    expect(mega.columns[2].links.map((l) => l.href)).toEqual(["/shop?ingredient=retinol"]); // show_in_menu only
    expect(mega.promo).toEqual({ title: "مش عارف من وين تبدأ؟", text: null, cta: { label: "ابدأ", href: "/skin-quiz", highlight: false } });
  });

  it("builds تسوّق from the categories tree in Strapi's order, with product counts, and hides it when there are no categories", () => {
    const tree = [{
      slug: "skin-care", name: "العناية بالبشرة", sort: 0,
      children: [{ slug: "toners", name: "تونر", sort: 0 }, { slug: "masks", name: "ماسكات", sort: 1 }],
    }];
    // a product in a parent and its child counts once for the parent; one outside the tree counts nowhere
    const products = [["toners"], ["skin-care", "toners"], ["hair"]].map((categories) => ({ categories }) as unknown as RawListProduct);
    const nav = [item("تسوّق", "categories_mega")];
    const c = mapSiteChrome(site({ navigation: nav }), catalog({ categories: tree, products }), BASE);
    expect(c.nav).toEqual([{
      kind: "categories_mega", label: "تسوّق",
      columns: [{
        title: "العناية بالبشرة", href: "/categories/skin-care", count: 2,
        links: [
          { label: "تونر", href: "/categories/toners", highlight: false, count: 2 },
          { label: "ماسكات", href: "/categories/masks", highlight: false, count: 0 },
        ],
      }],
    }]);
    expect(mapSiteChrome(site({ navigation: nav }), catalog(), BASE).nav).toEqual([]);
  });

  it("builds الماركات from the brands shown in the menu, in their sort order, with the item url as see-all", () => {
    const b = (slug: string, name: string, show: boolean, sort: number) => ({ slug, name, origin_country: null, description: null, logo: null, show_in_menu: show, sort });
    const brands = [b("qv", "QV", true, 2), b("isdin", "Isdin", true, 1), b("other", "Other", false, 0)];
    const c = mapSiteChrome(site({ navigation: [item("الماركات", "brands_mega", "/brands")] }), catalog({ brands }), BASE);
    expect(c.nav).toEqual([{
      kind: "brands_mega", label: "الماركات", allHref: "/brands", total: 3,
      brands: [
        { label: "Isdin", href: "/brands/isdin", highlight: false, logo: null },
        { label: "QV", href: "/brands/qv", highlight: false, logo: null },
      ],
    }]);
  });

  it("gives each menu brand its logo and counts every brand in total", () => {
    const logo = { url: "/uploads/qv.png", alt: "", width: 400, height: 200 };
    const brands = [
      { slug: "qv", name: "QV", origin_country: null, description: null, logo, show_in_menu: true, sort: 0 },
      { slug: "other", name: "Other", origin_country: null, description: null, logo: null, show_in_menu: false, sort: 1 },
    ];
    const c = mapSiteChrome(site({ navigation: [item("الماركات", "brands_mega", "/brands")] }), catalog({ brands }), BASE);
    expect(c.nav).toEqual([{
      kind: "brands_mega", label: "الماركات", allHref: "/brands", total: 2,
      brands: [{ label: "QV", href: "/brands/qv", highlight: false, logo: { url: `${BASE}/uploads/qv.png`, alt: "QV", width: 400, height: 200 } }],
    }]);
  });

  it("falls back to a plain link when no brand is picked for the menu, and to /brands for an unsafe url", () => {
    const brands = [{ slug: "qv", name: "QV", origin_country: null, description: null, logo: null, show_in_menu: false, sort: 0 }];
    expect(mapSiteChrome(site({ navigation: [item("الماركات", "brands_mega", "javascript:alert(1)")] }), catalog({ brands }), BASE).nav)
      .toEqual([{ kind: "link", label: "الماركات", href: "/brands", highlight: false }]);
  });

  it("adds the policies column from pages shown in the footer", () => {
    const c = mapSiteChrome(site({
      footer_columns: [{ title: "مساعدة", links: [{ label: "تتبّع طلبي", url: "/track-order" }] }],
      footer_policies_title: "السياسات",
    }), catalog({
      pages: [
        { slug: "returns", title: "الاسترجاع", body: null, show_in_footer: true },
        { slug: "hidden", title: "مخفية", body: null, show_in_footer: false },
      ],
    }), BASE);
    expect(c.footer.columns).toEqual([
      { title: "مساعدة", links: [{ label: "تتبّع طلبي", href: "/track-order", highlight: false }] },
      { title: "السياسات", links: [{ label: "الاسترجاع", href: "/pages/returns", highlight: false }] },
    ]);
  });

  it("survives an unpublished Global", () => {
    const c = mapSiteChrome(site(null), catalog(), BASE);
    expect(c.announcements).toEqual([]);
    expect(c.nav).toEqual([]);
    expect(c.seo).toEqual({ title: null, description: null, image: null, canonical: null });
  });
});

describe("mapSeo", () => {
  it("reads Strapi's SEO box: text, share image (absolute) and Hide from Google", () => {
    expect(mapSeo({ meta_title: " عنوان ", meta_description: "", share_image: { url: "/uploads/s.jpg", alternativeText: "صورة", width: 1200, height: 630 }, canonical_url: " /products/x " }, BASE)).toEqual({
      title: "عنوان", description: null, image: { url: "http://localhost:1337/uploads/s.jpg", alt: "صورة", width: 1200, height: 630 }, canonical: "/products/x",
    });
  });
  it("falls back to the item's own text for the description only", () => {
    expect(mapSeo(null, BASE, "مقتطف")).toEqual({ title: null, description: "مقتطف", image: null, canonical: null });
  });
});

describe("mapSeoSettings", () => {
  it("maps the store pages, the patterns and only absolute http(s) social links", () => {
    const s = mapSeoSettings({
      ...site(null),
      seo_settings: {
        shop: { meta_title: "تسوّق", meta_description: null },
        product_title: "{name}[ من {brand}]",
        category_title: "  ",
        social_links: [
          { label: "Instagram", url: "https://instagram.com/maxbeautyjo" },
          { label: "bad", url: "javascript:alert(1)" },
          { label: "relative", url: "/about" },
        ],
      },
    }, BASE);
    expect(s.pages.shop).toMatchObject({ title: "تسوّق", description: null, canonical: null });
    expect(s.pages.offers).toEqual({ title: null, description: null, image: null, canonical: null });
    expect(s.patterns.productTitle).toBe("{name}[ من {brand}]");
    expect(s.patterns.categoryTitle).toBeNull();
    expect(s.socialLinks).toEqual(["https://instagram.com/maxbeautyjo"]);
  });
  it("survives a site without SEO settings", () => {
    const s = mapSeoSettings(site(null), BASE);
    expect(s.patterns.productDescription).toBeNull();
    expect(s.socialLinks).toEqual([]);
  });
});
