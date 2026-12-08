'use strict';

const LIMIT = 2000;
const PAGE = 500;
const round = (n) => Math.round(n * 100) / 100;
// Only what the storefront uses. Strapi's resized copies (`formats`) are left out: Next.js sizes the photos itself, and
// they were over half of the catalogue response (4,243 products), which slowed every page.
const media = (m) => (m ? { url: m.url, alt: m.alternativeText || '', width: m.width, height: m.height } : null);
const slugs = (arr) => (arr || []).map((x) => x.slug);
const clean = (o) => {
  if (Array.isArray(o)) return o.map(clean);
  if (o && typeof o === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(o)) {
      if (['id', 'createdAt', 'updatedAt', 'publishedAt', 'locale', 'localizations'].includes(k)) continue;
      out[k] = clean(v);
    }
    return out;
  }
  return o;
};

// Dynamic-zone sections (homepage and pages): what each block needs.
const SECTIONS_POPULATE = {
  on: {
    'page.rich-text': { populate: '*' },
    'home.hero': { populate: { primary_cta: true, secondary_cta: true, trust_points: true, image: true, hero_products: { fields: ['slug'] } } },
    'home.concern-grid': { populate: { link: true, concerns: { fields: ['slug'] } } },
    'home.product-rail': { populate: { link: true, products: { fields: ['slug'] } } },
    'home.features': { populate: { items: true } },
    'home.bundles': { populate: { link: true, bundles: { fields: ['slug'] } } },
    'home.brands-strip': { populate: { link: true, brands: { fields: ['slug'] } } },
    'home.articles': { populate: { link: true, articles: { fields: ['slug'] } } },
    'home.newsletter': { populate: '*' },
  },
};
// relations become slug lists; media becomes { url, alt, width, height }
const mapSections = (sections) => (sections || []).map((s) => {
  const out = clean(s);
  for (const rel of ['hero_products', 'concerns', 'products', 'bundles', 'brands', 'articles']) if (s[rel]) out[rel] = slugs(s[rel]);
  if (s.image) out.image = media(s.image);
  return out;
});

// What the storefront needs for a product. The stock number itself is never sent: only its status.
const PRODUCT_POPULATE = {
  brand: { fields: ['name', 'slug'] }, product_type: { fields: ['slug'] }, concerns: { fields: ['slug'] },
  skin_types: { fields: ['slug'] }, ingredients: { fields: ['slug'] }, categories: { fields: ['slug'] },
  related_products: { fields: ['slug'] }, images: true, texture_image: true, seo: { populate: '*' },
};
const stockStatus = (qty, threshold) => (qty <= 0 ? 'out_of_stock' : qty <= threshold ? 'low_stock' : 'in_stock');
const toProduct = (p, threshold) => {
  const discount = Number(p.discount_percent || 0);
  // price is optional (imported products may not have one yet): null means "no price", never 0
  const hasPrice = p.price !== null && p.price !== undefined && p.price !== '' && Number(p.price) > 0;
  const price = hasPrice ? Number(p.price) : null;
  return {
    id: p.documentId, slug: p.slug, name: p.name, name_en: p.name_en,
    brand: p.brand ? p.brand.name : null, brand_slug: p.brand ? p.brand.slug : null,
    type: p.product_type ? p.product_type.slug : null,
    concerns: slugs(p.concerns), skin_types: slugs(p.skin_types), all_skin_types: p.all_skin_types, ingredients: slugs(p.ingredients),
    categories: slugs(p.categories), related: slugs(p.related_products),
    price, discount_percent: discount, final_price: hasPrice ? round(price * (1 - discount / 100)) : null, size: p.size,
    // "Show in offers" (owner 2026-12-08): off = never listed on /offers; empty counts as on
    show_in_offers: p.show_in_offers !== false,
    stock_status: stockStatus(Number(p.quantity ?? 0), threshold),
    expiry_date: p.expiry_date,
    pregnancy_safe: p.pregnancy_safe, fragrance_free: p.fragrance_free, for_men: p.for_men, usage_time: p.usage_time,
    sales_count: p.sales_count, short_description: p.short_description, description: p.description, how_to_use: p.how_to_use,
    images: (p.images || []).map(media), texture_image: media(p.texture_image),
    bottle_shape: p.bottle_shape, body_color: p.body_color, label_color: p.label_color, featured: p.featured,
    seo: clean(p.seo),
    // SEO → canonical link (filled in automatically, src/seo/canonical.js): the sitemap leaves out a product whose
    // link points to another page
    canonical: (p.seo && p.seo.canonical_url) || null,
    created_at: p.createdAt,
    // the sitemap's <lastmod>
    updated_at: p.updatedAt,
  };
};

// Listing shape: everything a card, filter or sort needs, without the heavy page-only fields.
// The full product (description, how to use, SEO, texture image) comes from GET /storefront/products/:slug.
const LIST_POPULATE = { ...PRODUCT_POPULATE, seo: { fields: ['canonical_url'] } };
delete LIST_POPULATE.texture_image;
const toListProduct = (p, threshold) => {
  const { description, how_to_use, short_description, seo, texture_image, ...rest } = toProduct(p, threshold);
  return rest;
};

// ?locale=ar (default, Strapi's default locale) or ?locale=en: which language's content to return. Anything else is a 400.
const { DEFAULT_LOCALE } = require('../../../i18n/locales');
const LOCALES = ['en', 'ar'];
const NOT_FOUND = { en: 'Product not found', ar: 'المنتج غير موجود' };
const localeOf = (ctx) => {
  const l = ctx.query.locale;
  if (l === undefined || l === '') return DEFAULT_LOCALE;
  if (typeof l === 'string' && LOCALES.includes(l)) return l;
  ctx.badRequest('locale must be "en" or "ar"', { field: 'locale' });
  return null;
};

module.exports = ({ strapi }) => {
  // every read takes the locale: pass it in opts ({ locale })
  const pub = (uid, opts = {}) => strapi.documents(uid).findMany({ status: 'published', limit: LIMIT, sort: ['sort:asc'], ...opts });
  // every published row, read in pages, so large catalogues are never cut off
  const pubAll = async (uid, opts = {}) => {
    const out = [];
    for (let start = 0; ; start += PAGE) {
      const rows = await strapi.documents(uid).findMany({ status: 'published', sort: ['sort:asc'], ...opts, start, limit: PAGE });
      out.push(...rows);
      if (rows.length < PAGE) return out;
    }
  };
  const one = (uid, populate, locale) => strapi.documents(uid).findFirst({ status: 'published', populate, locale });
  const threshold = async (locale) => {
    const s = await strapi.documents('api::store-setting.store-setting').findFirst({ locale });
    return Number(s && s.low_stock_threshold != null ? s.low_stock_threshold : 3);
  };

  return {
    async site(ctx) {
      const locale = localeOf(ctx);
      if (!locale) return;
      const linkCols = { populate: { links: true } };
      const [global, homepage, quiz, consult, learn, seoSettings] = await Promise.all([
        one('api::global.global', {
          logo: true, logo_dark: true, favicon: true, app_icon: true, announcements: true, navigation: true, mega_menu: linkCols, mega_promo_cta: true,
          footer_columns: linkCols, seo: { populate: '*' },
        }, locale),
        one('api::homepage.homepage', {
          seo: { populate: '*' },
          sections: SECTIONS_POPULATE,
        }, locale),
        one('api::quiz.quiz', { questions: { populate: { options: true } }, seo: { populate: '*' } }, locale),
        one('api::consult-page.consult-page', { channels: true, seo: { populate: '*' } }, locale),
        one('api::learn-page.learn-page', { seo: { populate: '*' } }, locale),
        // no draft & publish: a Save applies straight away
        strapi.documents('api::seo-setting.seo-setting').findFirst({
          locale, populate: { shop: { populate: '*' }, offers: { populate: '*' }, brands_page: { populate: '*' }, categories_page: { populate: '*' }, routines: { populate: '*' }, social_links: true },
        }),
      ]);

      const sections = mapSections(homepage && homepage.sections);

      ctx.set('Cache-Control', 'no-cache');
      ctx.body = {
        data: {
          // navigation: the header menu in order. kind = link | skin_mega (built from concerns / product types / ingredients) | categories_mega (built from categories)
          // logo: for light backgrounds (header); logo_dark: dark mode and the plum footer; favicon: the browser tab;
          // app_icon: the phone home-screen icon (square, not transparent)
          global: global ? {
            ...clean(global), navigation: (global.navigation || []).filter((n) => n.visible !== false).map(clean),
            logo: media(global.logo), logo_dark: media(global.logo_dark), favicon: media(global.favicon), app_icon: media(global.app_icon),
          } : null,
          homepage: { sections, seo: homepage ? clean(homepage.seo) : null },
          quiz: quiz ? clean(quiz) : null,
          consult_page: consult ? clean(consult) : null,
          learn_page: learn ? clean(learn) : null,
          // the shop / offers / brands / routines pages' SEO, the patterns of the automatic titles and descriptions,
          // and the store's social profiles (structured data)
          seo_settings: seoSettings ? clean(seoSettings) : null,
        },
      };
    },

    async catalog(ctx) {
      const locale = localeOf(ctx);
      if (!locale) return;
      const t = await threshold(locale);
      const [products, categories, brands, concerns, skinTypes, productTypes, ingredients, bundles, articles, pages, samples, governorates, settings] = await Promise.all([
        pubAll('api::product.product', { locale, sort: ['sort:asc', 'sales_count:desc', 'id:asc'], populate: LIST_POPULATE }),
        pub('api::category.category', { locale, filters: { show_in_menu: true }, populate: { parent: { fields: ['slug'] }, seo: { populate: '*' } } }),
        pub('api::brand.brand', { locale, populate: { logo: true, seo: { populate: '*' } } }),
        pub('api::concern.concern', { locale, populate: { seo: { populate: '*' } } }),
        pub('api::skin-type.skin-type', { locale }),
        pub('api::product-type.product-type', { locale }),
        pub('api::ingredient.ingredient', { locale, populate: { conflicts_with: { fields: ['slug'] }, conflicted_by: { fields: ['slug'] } } }),
        pub('api::routine-bundle.routine-bundle', { locale, populate: { products: { fields: ['slug'] }, image: true } }),
        pub('api::article.article', { locale, populate: { cover: true, related_products: { fields: ['slug'] }, seo: { populate: '*' } } }),
        pub('api::page.page', { locale, populate: { seo: { populate: '*' }, sections: SECTIONS_POPULATE } }),
        strapi.documents('api::sample.sample').findMany({ filters: { active: true }, sort: ['sort:asc'], limit: LIMIT }),
        strapi.documents('api::governorate.governorate').findMany({ locale, filters: { active: true }, sort: ['sort:asc'], limit: LIMIT }),
        strapi.documents('api::store-setting.store-setting').findFirst({ locale }),
      ]);
      // the bundle / routine coupons (code + percent) so their prices show exactly what checkout will charge; other coupons stay private
      const publicCoupon = async (code) => (code ? strapi.documents('api::coupon.coupon').findFirst({ filters: { code: { $eqi: code }, active: true } }) : null);
      const [bundleCoupon, routineCoupon] = await Promise.all([publicCoupon(settings && settings.bundle_coupon_code), publicCoupon(settings && settings.routine_coupon_code)]);

      const conflicts = new Set();
      for (const i of ingredients) for (const c of [...(i.conflicts_with || []), ...(i.conflicted_by || [])]) conflicts.add([i.slug, c.slug].sort().join('|'));

      // categories as a tree: top level = menu columns, children = links under each column
      const tops = categories.filter((c) => !c.parent);
      const tree = tops.map((c) => ({
        slug: c.slug, name: c.name, sort: c.sort, seo: clean(c.seo),
        children: categories.filter((k) => k.parent && k.parent.slug === c.slug).sort((a, b) => a.sort - b.sort).map((k) => ({ slug: k.slug, name: k.name, sort: k.sort, seo: clean(k.seo) })),
      }));

      ctx.set('Cache-Control', 'no-cache');
      ctx.body = {
        data: {
          products: products.map((p) => toListProduct(p, t)),
          categories: tree,
          brands: brands.map((b) => ({ slug: b.slug, name: b.name, origin_country: b.origin_country, description: b.description, logo: media(b.logo), show_in_menu: !!b.show_in_menu, sort: b.sort ?? 0, price_tier: b.price_tier || null, seo: clean(b.seo) })),
          concerns: concerns.map((c) => ({ slug: c.slug, name: c.name, short_label: c.short_label, description: c.description, icon_svg: c.icon_svg, seo: clean(c.seo) })),
          skin_types: skinTypes.map((s) => ({ slug: s.slug, name: s.name })),
          product_types: productTypes.map((x) => ({ slug: x.slug, name: x.name, texture: x.texture, how_to_use: x.how_to_use })),
          ingredients: ingredients.map((i) => ({ slug: i.slug, name: i.name, name_en: i.name_en, what_it_does: i.what_it_does, good_for: i.good_for, avoid_with: i.avoid_with, pregnancy_note: i.pregnancy_note, show_in_menu: i.show_in_menu })),
          ingredient_conflicts: [...conflicts].map((k) => k.split('|')),
          bundles: bundles.map((b) => ({ slug: b.slug, title: b.title, description: b.description, products: slugs(b.products), discount_percent: Number(b.discount_percent || 0), image: media(b.image) })),
          articles: articles.map((a) => ({ slug: a.slug, title: a.title, tag: a.tag, read_minutes: a.read_minutes, excerpt: a.excerpt, icon_svg: a.icon_svg, cover: media(a.cover), body: a.body, related_products: slugs(a.related_products), seo: clean(a.seo), published_at: a.publishedAt, updated_at: a.updatedAt })),
          pages: pages.map((p) => ({ slug: p.slug, title: p.title, body: p.body, sections: mapSections(p.sections), show_in_footer: p.show_in_footer, seo: clean(p.seo), updated_at: p.updatedAt })),
          samples: samples.map((s) => s.name),
          // the checkout governorate list: picking one adds its fee to the total straight away
          governorates: governorates.map((g) => ({ id: g.documentId, name: g.name, delivery_fee: Number(g.delivery_fee) })),
          // delivery_time_text: the fixed delivery time shown for every product (24–48h)
          // coupon_excluded_message: shown when the cart has products with their own discount
          settings: settings ? {
            delivery_time_text: settings.delivery_time_text, coupon_excluded_message: settings.coupon_excluded_message,
            low_stock_threshold: settings.low_stock_threshold, max_samples: settings.max_samples,
            authenticity_title: settings.authenticity_title, authenticity_text: settings.authenticity_text,
            price_note: settings.price_note, brands_subtitle: settings.brands_subtitle,
            budget_eco_max: settings.budget_eco_max == null ? null : Number(settings.budget_eco_max),
            budget_mid_max: settings.budget_mid_max == null ? null : Number(settings.budget_mid_max),
            bundle_coupon: bundleCoupon ? { code: bundleCoupon.code, percent: Number(bundleCoupon.percent) } : null,
            routine_coupon: routineCoupon ? { code: routineCoupon.code, percent: Number(routineCoupon.percent) } : null,
          } : null,
        },
      };
    },

    // GET /api/storefront/products/:slug
    // One published product with its page-only fields (description blocks, how to use, SEO, texture image).
    async product(ctx) {
      const locale = localeOf(ctx);
      if (!locale) return;
      const t = await threshold(locale);
      const p = await strapi.documents('api::product.product').findFirst({
        status: 'published', locale, filters: { slug: ctx.params.slug }, populate: PRODUCT_POPULATE,
      });
      if (!p) return ctx.notFound(NOT_FOUND[locale]);
      ctx.set('Cache-Control', 'no-cache');
      ctx.body = { data: toProduct(p, t) };
    },

    // GET /api/storefront/products/:slug/related
    // Exactly the products picked in "related_products" on that product, in the admin. Nothing is added automatically:
    // if none are picked, the list is empty and the storefront hides the section.
    async related(ctx) {
      const locale = localeOf(ctx);
      if (!locale) return;
      const t = await threshold(locale);
      const p = await strapi.documents('api::product.product').findFirst({
        status: 'published', locale, filters: { slug: ctx.params.slug },
        populate: { related_products: { populate: PRODUCT_POPULATE } },
      });
      if (!p) return ctx.notFound(NOT_FOUND[locale]);
      ctx.set('Cache-Control', 'no-cache');
      ctx.body = { data: (p.related_products || []).map((x) => toProduct(x, t)) };
    },
  };
};
