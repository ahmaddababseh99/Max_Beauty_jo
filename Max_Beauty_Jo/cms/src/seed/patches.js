'use strict';

// Content patches for databases that were seeded before a content-model change.
// Each patch runs once (tracked in the core store) and is safe on a fresh seed, where it changes nothing.
// Content is in two locales (ar, en) since 2026-12-04-english: a new patch must say which one it reads and writes.

const GLOBAL = 'api::global.global';
const GLOBAL_POPULATE = { mega_menu: { populate: { links: true } } };
const stripIds = (o) => (Array.isArray(o) ? o.map(stripIds) : o && typeof o === 'object'
  ? Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'id').map(([k, v]) => [k, stripIds(v)])) : o);

const HOME = 'api::homepage.homepage';
const HOME_REL = ['hero_products', 'concerns', 'products', 'bundles', 'brands', 'articles'];
const HOME_POPULATE = { sections: { on: {
  'home.hero': { populate: { primary_cta: true, secondary_cta: true, trust_points: true, image: true, hero_products: { fields: ['documentId'] } } },
  'home.concern-grid': { populate: { link: true, concerns: { fields: ['documentId'] } } },
  'home.product-rail': { populate: { link: true, products: { fields: ['documentId'] } } },
  'home.features': { populate: { items: true } },
  'home.bundles': { populate: { link: true, bundles: { fields: ['documentId'] } } },
  'home.brands-strip': { populate: { link: true, brands: { fields: ['documentId'] } } },
  'home.articles': { populate: { link: true, articles: { fields: ['documentId'] } } },
  'home.newsletter': { populate: '*' },
} } };

/**
 * Changes the first homepage section of `component` in one language (`locale`; undefined = the default one, as the
 * patches before 2026-12-04-english did). `change(section)` returns the fields to set, or null to leave it alone.
 * The dynamic zone is written back whole (relations as documentIds, media as file ids, no component ids) and the
 * homepage is re-published when it was published. Returns whether anything changed.
 */
async function editHomeSection(strapi, locale, component, change) {
  const docs = strapi.documents(HOME);
  const where = locale ? { locale } : {};
  const draft = await docs.findFirst({ ...where, status: 'draft', populate: HOME_POPULATE });
  const target = draft && (draft.sections || []).find((x) => x.__component === component);
  const fields = target && (await change(target));
  if (!fields) return false;
  const sections = draft.sections.map((x) => {
    const out = {};
    for (const [k, v] of Object.entries(x)) {
      if (k === 'id') continue;
      if (HOME_REL.includes(k)) out[k] = (v || []).map((r) => r.documentId);
      else if (k === 'image') out[k] = v ? v.id : null;
      else out[k] = stripIds(v);
    }
    return x === target ? Object.assign(out, fields) : out;
  });
  const published = await docs.findFirst({ ...where, status: 'published', fields: ['updatedAt'] });
  await docs.update({ documentId: draft.documentId, ...where, data: { sections } });
  if (published) await docs.publish({ documentId: draft.documentId, ...where });
  return true;
}

const PATCHES = [
  {
    id: '2026-12-03-mega-menu-headings',
    // "تسوّق لبشرتك": concern / product-type / ingredient columns are now built from those collections,
    // so their hand-written copies leave mega_menu, and their headings get their own fields.
    // Also adds the footer policies heading.
    async run(strapi) {
      const docs = strapi.documents(GLOBAL);
      const draft = await docs.findFirst({ status: 'draft', populate: GLOBAL_POPULATE });
      if (!draft) return false;
      const published = await docs.findFirst({ status: 'published', fields: ['updatedAt'] });

      const auto = new Set(['حسب المشكلة', 'حسب المنتج', 'حسب المكوّن']);
      const data = {};
      if (!draft.mega_concerns_title) data.mega_concerns_title = 'حسب المشكلة';
      if (!draft.mega_types_title) data.mega_types_title = 'حسب المنتج';
      if (!draft.mega_ingredients_title) data.mega_ingredients_title = 'حسب المكوّن';
      if (!draft.footer_policies_title) data.footer_policies_title = 'السياسات';
      const cols = draft.mega_menu || [];
      if (cols.some((c) => auto.has(c.title))) data.mega_menu = stripIds(cols.filter((c) => !auto.has(c.title)));
      if (!Object.keys(data).length) return false;

      await docs.update({ documentId: draft.documentId, data });
      if (published) await docs.publish({ documentId: draft.documentId });
      return true;
    },
  },
  {
    id: '2026-12-03-ingredient-display-order',
    // Ingredients were seeded with sort = creation order (retinol last). Use the demo's display order,
    // but only if the owner hasn't changed any sort value since the seed.
    async run(strapi) {
      const { INGREDIENT_ORDER } = require('./data');
      const docs = strapi.documents('api::ingredient.ingredient');
      const rows = await docs.findMany({ status: 'draft', fields: ['slug', 'sort'], limit: 1000 });
      const creationOrder = ['niacinamide', 'vitc', 'hyaluronic', 'aha', 'bha', 'ceramides', 'azelaic', 'panthenol', 'zinc', 'thiamidol', 'retinol'];
      const untouched = rows.length && rows.every((r) => r.sort === creationOrder.indexOf(r.slug));
      if (!untouched) return false;
      const published = new Set((await docs.findMany({ status: 'published', fields: ['documentId'], limit: 1000 })).map((r) => r.documentId));
      for (const r of rows) {
        const sort = INGREDIENT_ORDER.indexOf(r.slug);
        if (sort === r.sort || sort < 0) continue;
        await docs.update({ documentId: r.documentId, data: { sort } });
        if (published.has(r.documentId)) await docs.publish({ documentId: r.documentId });
      }
      return true;
    },
  },
  {
    id: '2026-12-03-store-claims',
    // Authenticity fact, price note and brands subtitle moved from hard-coded demo text to Store settings.
    async run(strapi) {
      const docs = strapi.documents('api::store-setting.store-setting');
      const s = await docs.findFirst();
      if (!s) return false;
      const { storeSettings: d } = require('./data');
      const data = {};
      for (const k of ['authenticity_title', 'authenticity_text', 'price_note', 'brands_subtitle']) if (!s[k]) data[k] = d[k];
      if (!Object.keys(data).length) return false;
      await docs.update({ documentId: s.documentId, data });
      return true;
    },
  },
  {
    id: '2026-12-03-description-without-ingredient-lines',
    // Seeded descriptions repeated "<ingredient>: <what it does>" lines that the product page already lists
    // from the ingredients relation. Remove them, but only where the description is still exactly as seeded.
    async run(strapi) {
      const docs = strapi.documents('api::product.product');
      const rows = await docs.findMany({ status: 'draft', fields: ['description'], populate: { ingredients: { fields: ['name', 'what_it_does'] } }, limit: 10000 });
      const published = new Set((await docs.findMany({ status: 'published', fields: ['documentId'], limit: 10000 })).map((r) => r.documentId));
      const textOf = (b) => (b.children || []).map((c) => c.text || '').join('');
      let changed = 0;
      for (const r of rows) {
        const d = r.description || [];
        const generated = (r.ingredients || []).map((i) => `${i.name}: ${i.what_it_does}`);
        if (!generated.length || d.length !== generated.length + 1) continue;
        const tail = d.slice(1).map(textOf);
        if (!generated.every((g) => tail.includes(g))) continue;
        await docs.update({ documentId: r.documentId, data: { description: [d[0]] } });
        if (published.has(r.documentId)) await docs.publish({ documentId: r.documentId });
        changed++;
      }
      return changed > 0;
    },
  },
  {
    id: '2026-12-04-bundle-coupon-code',
    // the coupon that "أضف الباقة" applies moved from code to Store settings
    async run(strapi) {
      const docs = strapi.documents('api::store-setting.store-setting');
      const s = await docs.findFirst();
      if (!s || s.bundle_coupon_code) return false;
      await docs.update({ documentId: s.documentId, data: { bundle_coupon_code: 'BUNDLE12' } });
      return true;
    },
  },
  {
    id: '2026-12-04-routine-coupon-code',
    // the coupon that "أضف الروتين للسلة" applies (skin quiz) moved from code to Store settings
    async run(strapi) {
      const docs = strapi.documents('api::store-setting.store-setting');
      const s = await docs.findFirst();
      if (!s || s.routine_coupon_code) return false;
      await docs.update({ documentId: s.documentId, data: { routine_coupon_code: 'ROUTINE10' } });
      return true;
    },
  },
  {
    id: '2026-12-04-all-categories-label',
    // header restyled after beautyboxjo.com (owner's request): the categories menu becomes the
    // "☰ جميع الفئات" button at the start of the menu row. Renamed only while it still has the seeded label.
    async run(strapi) {
      const docs = strapi.documents(GLOBAL);
      const draft = await docs.findFirst({ status: 'draft', populate: { navigation: true } });
      if (!draft) return false;
      const nav = draft.navigation || [];
      if (!nav.some((n) => n.kind === 'categories_mega' && n.label === 'تسوّق')) return false;
      const published = await docs.findFirst({ status: 'published', fields: ['updatedAt'] });
      const navigation = stripIds(nav).map((n) => (n.kind === 'categories_mega' && n.label === 'تسوّق' ? { ...n, label: 'جميع الفئات' } : n));
      await docs.update({ documentId: draft.documentId, data: { navigation } });
      if (published) await docs.publish({ documentId: draft.documentId });
      return true;
    },
  },
  {
    id: '2026-12-04-brands-mega-menu',
    // "الماركات" opens a menu of the brands marked "show in menu" (owner's request, after sifsaf.com);
    // its url stays the "see all brands" link. Only the seeded plain link to /brands is converted.
    async run(strapi) {
      const docs = strapi.documents(GLOBAL);
      const draft = await docs.findFirst({ status: 'draft', populate: { navigation: true } });
      if (!draft) return false;
      const nav = draft.navigation || [];
      const isBrandsLink = (n) => n.kind === 'link' && (n.url || '').replace(/\/+$/, '') === '/brands';
      if (nav.some((n) => n.kind === 'brands_mega') || !nav.some(isBrandsLink)) return false;
      const published = await docs.findFirst({ status: 'published', fields: ['updatedAt'] });
      let done = false;
      const navigation = stripIds(nav).map((n) => (!done && isBrandsLink(n) && (done = true) ? { ...n, kind: 'brands_mega' } : n));
      await docs.update({ documentId: draft.documentId, data: { navigation } });
      if (published) await docs.publish({ documentId: draft.documentId });
      return true;
    },
  },
  {
    id: '2026-12-04-home-brands-showcase',
    // Homepage "ماركات بتثق فيها" becomes a brand showcase (owner's request): 20 well-known brands in Jordan,
    // first one featured. Only filled while the section still has no brands picked and those brands exist.
    async run(strapi) {
      const FAMOUS = ['la-roche-posay', 'vichy', 'cerave', 'bioderma', 'eucerin', 'avene', 'uriage', 'isdin', 'svr', 'cetaphil',
        'sebamed', 'filorga', 'garnier', 'loreal', 'nivea', 'beesline', 'mustela', 'chicco', 'philips-avent', 'jamieson'];
      const SUBTITLE = 'أشهر الماركات بصيدليات الأردن، من وكلائها الرسميين. اختار القسم وشوف ماركاته.';
      return editHomeSection(strapi, undefined, 'home.brands-strip', async (strip) => {
        if ((strip.brands || []).length) return null;
        const found = await strapi.documents('api::brand.brand').findMany({ status: 'draft', filters: { slug: { $in: FAMOUS } }, fields: ['slug'], limit: 100 });
        const bySlug = new Map(found.map((b) => [b.slug, b.documentId]));
        const brands = FAMOUS.map((s) => bySlug.get(s)).filter(Boolean);
        if (brands.length < 8) return null;
        return { brands, subtitle: strip.subtitle || SUBTITLE, show_tabs: true };
      });
    },
  },
  {
    id: '2026-12-04-concern-descriptions',
    // a one-line description under each concern card on the homepage; only fills concerns that have none
    async run(strapi) {
      const { CONCERN_DESCRIPTIONS } = require('./data');
      const docs = strapi.documents('api::concern.concern');
      const rows = await docs.findMany({ status: 'draft', fields: ['slug', 'description'], limit: 1000 });
      const published = new Set((await docs.findMany({ status: 'published', fields: ['documentId'], limit: 1000 })).map((r) => r.documentId));
      let changed = false;
      for (const r of rows) {
        const text = CONCERN_DESCRIPTIONS[r.slug];
        if (!text || (r.description && String(r.description).trim())) continue;
        await docs.update({ documentId: r.documentId, data: { description: text } });
        if (published.has(r.documentId)) await docs.publish({ documentId: r.documentId });
        changed = true;
      }
      return changed;
    },
  },
  {
    id: '2026-12-04-admin-lists-status-columns',
    // order_status / request_status replaced "status" (see database/migrations): show them in the admin lists
    async run(strapi) {
      await require('./admin-layout')(strapi);
      return true;
    },
  },
  {
    id: '2026-12-04-english',
    // The owner asked for a second language, English. The patches above ran while Arabic was the only locale.
    // This one gives every Arabic document an English version (src/i18n/english.js); Arabic stays the default
    // (see the next patch). Patches added after this one must pass `locale` ('ar' / 'en' / '*').
    async run(strapi) {
      const { ensureLocales } = require('../i18n/locales');
      await ensureLocales(strapi);
      const report = await require('../i18n/english')(strapi)();
      if (report.missing.size) {
        strapi.log.warn(`[patch] english: ${report.missing.size} text(s) have no translation yet and stay in Arabic (add them to src/i18n/en-dictionary.js):`);
        for (const text of [...report.missing.keys()].slice(0, 30)) strapi.log.warn(`  ${JSON.stringify(text)}`);
      }
      return Object.values(report.types).some((s) => s.created > 0);
    },
  },
  {
    id: '2026-12-04-arabic-default',
    // The first run of the English patch made English the default; the owner then asked for Arabic as Strapi's default.
    async run(strapi) {
      const { DEFAULT_LOCALE, getDefaultLocale, setDefaultLocale } = require('../i18n/locales');
      if ((await getDefaultLocale(strapi)) === DEFAULT_LOCALE) return false;
      await setDefaultLocale(strapi, DEFAULT_LOCALE);
      return true;
    },
  },
  {
    id: '2026-12-05-hero-products',
    // The new homepage hero (owner's pick 2026-12-05, "حملة") shows the hero's products as photo cards, but the seeded
    // demo products it pointed to were deleted. While a language's hero has no products, give it a cleanser, a serum
    // and a sunscreen (serum first: it takes the large card). The owner changes them in Homepage → Hero.
    async run(strapi) {
      const { LOCALES } = require('../i18n/locales');
      const PICKS = ['la-roche-posay-hyalu-b5-serum-30ml', 'bioderma-sensibio-h2o-micellar-solution-250ml', 'isdin-fotoprotector-fusion-water-spf50-50ml'];
      let changed = false;
      for (const { code: locale } of LOCALES) {
        const edited = await editHomeSection(strapi, locale, 'home.hero', async (hero) => {
          if ((hero.hero_products || []).length) return null;
          const found = await strapi.documents('api::product.product').findMany({ locale, status: 'draft', filters: { slug: { $in: PICKS } }, fields: ['slug'], limit: 10 });
          const bySlug = new Map(found.map((p) => [p.slug, p.documentId]));
          const hero_products = PICKS.map((slug) => bySlug.get(slug)).filter(Boolean);
          return hero_products.length ? { hero_products } : null;
        });
        changed = edited || changed;
      }
      return changed;
    },
  },
  {
    id: '2026-12-05-shop-now-menu',
    // Menu row after sifsaf.com (owner's request 2026-12-05): "تسوّق لبشرتك" leaves the menu (hidden, so it can be
    // switched back on in Global → navigation), and the categories menu is back to its first look under the label
    // "تسوّق الآن" / "Shop now". Renamed only while it still has the label this project gave it.
    async run(strapi) {
      const { LOCALES } = require('../i18n/locales');
      const RENAME = { ar: ['جميع الفئات', 'تسوّق الآن'], en: ['All categories', 'Shop now'] };
      const docs = strapi.documents(GLOBAL);
      let changed = false;
      for (const { code: locale } of LOCALES) {
        const draft = await docs.findFirst({ locale, status: 'draft', populate: { navigation: true } });
        if (!draft) continue;
        const [from, to] = RENAME[locale] || [];
        let edited = false;
        const navigation = stripIds(draft.navigation || []).map((n) => {
          if (n.kind === 'skin_mega' && n.visible !== false) return (edited = true) && { ...n, visible: false };
          if (n.kind === 'categories_mega' && from && n.label === from) return (edited = true) && { ...n, label: to };
          return n;
        });
        if (!edited) continue;
        const published = await docs.findFirst({ locale, status: 'published', fields: ['updatedAt'] });
        await docs.update({ documentId: draft.documentId, locale, data: { navigation } });
        if (published) await docs.publish({ documentId: draft.documentId, locale });
        changed = true;
      }
      return changed;
    },
  },
  {
    id: '2026-12-05-maxbeautyjo-brand',
    // The store is MaxBeautyjo (owner's pick 2026-12-05, files in ../brand/maxbeautyjo). Uploads the logos and icons
    // (PNG: SVG uploads are blocked) into the media folder "شعار المتجر" and puts them in Global's empty fields; they are
    // shared by both languages. Then the old store name "نَضرة" / "Nadra" becomes "MaxBeautyjo" where it names the store
    // (site name, copyright, page titles, "ليش تطلب من …؟"). Coupon codes such as NADRA10 are left alone.
    async run(strapi) {
      const fs = require('fs');
      const path = require('path');
      const { LOCALES, DEFAULT_LOCALE } = require('../i18n/locales');
      const NAME = 'MaxBeautyjo';
      const rename = (v) => (typeof v === 'string' ? v.replace(/نَضرة|نضرة|\bNadra\b|\bNADRA\b/g, NAME) : v);
      const seoData = (seo, title) => seo && { meta_title: title, meta_description: seo.meta_description, share_image: seo.share_image ? seo.share_image.id : null };
      const docs = strapi.documents(GLOBAL);
      let changed = false;

      // 1. logo, dark logo, favicon and app icon (only into empty fields, only when the files are here)
      const dir = path.resolve(strapi.dirs.app.root, '..', 'brand', 'maxbeautyjo');
      const FILES = { logo: 'logo.png', logo_dark: 'logo-dark.png', favicon: 'favicon/icon-192.png', app_icon: 'favicon/apple-icon.png' };
      const MEDIA = Object.fromEntries(Object.keys(FILES).map((k) => [k, true]));
      const main = await docs.findFirst({ locale: DEFAULT_LOCALE, status: 'draft', populate: MEDIA });
      const media = {};
      if (main && fs.existsSync(dir)) {
        const FOLDER = 'شعار المتجر';
        let folder = await strapi.db.query('plugin::upload.folder').findOne({ where: { name: FOLDER, parent: null } });
        if (!folder) folder = await strapi.plugin('upload').service('folder').create({ name: FOLDER, parent: null });
        for (const [field, rel] of Object.entries(FILES)) {
          const filepath = path.join(dir, rel);
          if (main[field] || !fs.existsSync(filepath)) continue;
          const name = `maxbeautyjo-${path.basename(rel)}`;
          const [file] = await strapi.plugin('upload').service('upload').upload({
            data: { fileInfo: { name, alternativeText: NAME, caption: NAME, folder: folder.id } },
            files: { filepath, originalFilename: name, mimetype: 'image/png', size: fs.statSync(filepath).size },
          });
          media[field] = file.id;
        }
      }

      // 2. the store's name, per language (the media fields go with the main language: Strapi shares them)
      for (const { code: locale } of LOCALES) {
        const g = await docs.findFirst({ locale, status: 'draft', populate: { seo: { populate: '*' } } });
        if (!g) continue;
        const data = locale === DEFAULT_LOCALE ? { ...media } : {};
        for (const f of ['site_name', 'site_name_en', 'copyright']) if (rename(g[f]) !== g[f]) data[f] = rename(g[f]);
        if (g.seo && rename(g.seo.meta_title) !== g.seo.meta_title) data.seo = seoData(g.seo, rename(g.seo.meta_title));
        if (Object.keys(data).length) {
          const published = await docs.findFirst({ locale, status: 'published', fields: ['updatedAt'] });
          await docs.update({ documentId: g.documentId, locale, data });
          if (published) await docs.publish({ documentId: g.documentId, locale });
          changed = true;
        }

        // homepage: "ليش تطلب من نَضرة؟" and the page title
        const feat = await editHomeSection(strapi, locale, 'home.features', (x) => (rename(x.title) !== x.title ? { title: rename(x.title) } : null));
        const home = strapi.documents(HOME);
        const h = await home.findFirst({ locale, status: 'draft', populate: { seo: { populate: '*' } } });
        if (h && h.seo && rename(h.seo.meta_title) !== h.seo.meta_title) {
          const published = await home.findFirst({ locale, status: 'published', fields: ['updatedAt'] });
          await home.update({ documentId: h.documentId, locale, data: { seo: seoData(h.seo, rename(h.seo.meta_title)) } });
          if (published) await home.publish({ documentId: h.documentId, locale });
          changed = true;
        }
        changed = feat || changed;
      }
      await require('./admin-layout')(strapi);
      return changed;
    },
  },
  {
    id: '2026-12-05-no-free-wording',
    // Owner's request 2026-12-05: nothing in the store is free, so the site never says "مجاني" / "free". Rewords the
    // consultation links (menu, footer), the hero trust point, the homepage description, the demo page's points and a
    // routine's text, in both languages (the phrases are per language). The words are changed in the stored rows,
    // draft and published alike, so no unpublished draft goes live with them; then the storefront is told to refresh.
    // Product names are left as they are (owner's choice), and so is anything already reworded.
    // The English "why order from us" points follow the Arabic ones the owner edited: the "Two samples with every
    // order" point goes (samples were removed, requirement 13) and the delivery point gets the Arabic's new wording.
    async run(strapi) {
      const WORDS = [
        ['استشارة مجانية مع مختص', 'استشارة مع مختص'],
        ['اختبار بشرة مجاني', 'اختبار بشرة سريع'],
        ['استشارة مجانية', 'استشارة بشرة'],
        ['Free consultation with a specialist', 'Consultation with a specialist'],
        ['A free skin quiz', 'A quick skin quiz'],
        ['Free consultation', 'Skin consultation'],
        ['mostly fragrance-free', 'mostly without fragrance'],
      ];
      const reword = (v) => (typeof v === 'string' ? WORDS.reduce((s, [from, to]) => s.split(from).join(to), v) : v);
      const WHERE = {
        'nav.menu-item': ['label'],
        'shared.link': ['label'],
        'shared.icon-item': ['title', 'text'],
        'shared.seo': ['meta_description'],
        'api::routine-bundle.routine-bundle': ['description'],
      };
      let changed = false;
      for (const [uid, fields] of Object.entries(WHERE)) {
        const q = strapi.db.query(uid);
        const $or = fields.flatMap((f) => WORDS.map(([from]) => ({ [f]: { $contains: from } })));
        for (const row of await q.findMany({ where: { $or }, select: ['id', ...fields] })) {
          const data = {};
          for (const f of fields) if (reword(row[f]) !== row[f]) data[f] = reword(row[f]);
          if (!Object.keys(data).length) continue;
          await q.update({ where: { id: row.id }, data });
          changed = true;
        }
      }
      // the rows were changed directly, so send the storefront the events a Publish would (site data, then catalog)
      if (changed) {
        strapi.eventHub.emit('entry.update', { model: 'global', uid: GLOBAL, entry: {} });
        strapi.eventHub.emit('entry.update', { model: 'page', uid: 'api::page.page', entry: {} });
      }

      const SAMPLES = /samples? with every order/i;
      const feat = await editHomeSection(strapi, 'en', 'home.features', (x) => {
        const items = x.items || [];
        const next = items.filter((i) => !SAMPLES.test(i.title || '')).map((i) => (i.title === 'Delivery every day'
          ? { ...i, title: 'Delivery service', text: 'Fast delivery to every governorate.' } : i));
        const same = next.length === items.length && next.every((i, k) => i === items[k]);
        return same ? null : { items: stripIds(next) };
      });
      return feat || changed;
    },
  },
  {
    id: '2026-12-05-no-video',
    // Owner's request 2026-12-05: the store doesn't offer video calls, so the consultation page loses its
    // "مكالمة فيديو 10 دقائق" / "A 10-minute video call" point, in both languages (the form's "video" option went
    // from the code and the consultation-request schema). Products are not touched.
    async run(strapi) {
      const { LOCALES } = require('../i18n/locales');
      const VIDEO = /فيديو|video/i;
      const docs = strapi.documents('api::consult-page.consult-page');
      let changed = false;
      for (const { code: locale } of LOCALES) {
        const draft = await docs.findFirst({ locale, status: 'draft', populate: { channels: true } });
        const items = (draft && draft.channels) || [];
        const keep = items.filter((i) => !VIDEO.test(`${i.title || ''} ${i.text || ''}`));
        if (keep.length === items.length) continue;
        const published = await docs.findFirst({ locale, status: 'published', fields: ['updatedAt'] });
        await docs.update({ documentId: draft.documentId, locale, data: { channels: stripIds(keep) } });
        if (published) await docs.publish({ documentId: draft.documentId, locale });
        changed = true;
      }
      return changed;
    },
  },
  {
    id: '2026-12-06-budget-limits-and-brand-tiers',
    // Owner's request 2026-12-06: the skin quiz's budget answer filters by price. Store settings get the limits
    // (اقتصادي up to 12 JD, متوسط 12–25, فاخر above 25), and brands a price level (eco / mid / prem) used while a
    // product has no price, from src/seed/brand-price-tiers.js. Empty fields only; both are non-localized, set in
    // every language so each published version has them.
    async run(strapi) {
      const { LOCALES } = require('../i18n/locales');
      const { BRAND_PRICE_TIERS } = require('./brand-price-tiers');
      let changed = false;

      const settings = strapi.documents('api::store-setting.store-setting');
      for (const { code: locale } of LOCALES) {
        // (Store settings have no draft / publish: an update is live at once)
        const row = await settings.findFirst({ locale, fields: ['budget_eco_max', 'budget_mid_max'] });
        if (!row) continue;
        const data = {};
        if (row.budget_eco_max == null) data.budget_eco_max = 12;
        if (row.budget_mid_max == null) data.budget_mid_max = 25;
        if (!Object.keys(data).length) continue;
        await settings.update({ documentId: row.documentId, locale, data });
        changed = true;
      }

      const brands = strapi.documents('api::brand.brand');
      for (const { code: locale } of LOCALES) {
        const list = await brands.findMany({ locale, status: 'draft', fields: ['slug', 'price_tier'], limit: 1000 });
        const live = new Map((await brands.findMany({ locale, status: 'published', fields: ['price_tier'], limit: 1000 })).map((b) => [b.documentId, b.price_tier]));
        for (const b of list) {
          const tier = BRAND_PRICE_TIERS[b.slug];
          if (!tier) continue;
          // the admin's choice wins
          if (!b.price_tier) await brands.update({ documentId: b.documentId, locale, data: { price_tier: tier } });
          const wanted = b.price_tier || tier;
          if (live.has(b.documentId) && live.get(b.documentId) !== wanted) await brands.publish({ documentId: b.documentId, locale });
          changed = changed || !b.price_tier || (live.has(b.documentId) && live.get(b.documentId) !== wanted);
        }
      }
      return changed;
    },
  },
  {
    id: '2026-12-07-seo',
    // Owner's request 2026-12-07: the best SEO, all of it in Strapi. New SEO boxes (brands, concerns, quiz, learn and
    // consultation pages) and the "SEO settings" single type came with the schema; this fills them in both languages
    // (seo-content.js), only where empty (or still the old default title / description), and labels the fields.
    async run(strapi) {
      return require('./seo-patch')(strapi, { HOME_POPULATE });
    },
  },
  {
    id: '2026-12-07-seo-canonical',
    // Owner's request 2026-12-07: "Hide from Google" left the SEO box (schema), and a canonical link came in, filled in
    // automatically. New saves get it from the middleware in src/seo/canonical.js; this fills every existing entry
    // (draft and published rows, both languages, a SEO box created where there was none) without re-publishing
    // anything, then labels the field. Errors are logged, never thrown: Strapi must still start.
    async run(strapi) {
      try {
        const { created, filled } = await require('../seo/canonical').fillAll(strapi);
        strapi.log.info(`[patch] canonical links: ${created} SEO boxes created, ${filled} filled`);
        await require('./admin-layout')(strapi, ['shared.seo']);
        return created + filled > 0;
      } catch (e) {
        strapi.log.error(`[patch] canonical links not filled: ${e.message}. Restore .tmp/data.db.backup-before-canonical if needed; new saves still fill them.`);
        return false;
      }
    },
  },
  {
    id: '2026-12-07-seo-meta-text',
    // Owner's request 2026-12-07: "choose the best meta title and description for products and add them there". Every
    // product, brand and sub-category gets its own meta title + description in its SEO box, both languages, written
    // from its data (src/seo/auto-text.js); only empty fields, draft and published rows, nothing re-published. New
    // saves keep them filled (src/seo/auto-fill.js). Errors are logged, never thrown.
    async run(strapi) {
      try {
        const { boxes, titles, descriptions } = await require('../seo/auto-fill').fillAll(strapi);
        strapi.log.info(`[patch] meta text: ${boxes} SEO boxes, ${titles} titles, ${descriptions} descriptions written`);
        await require('./admin-layout')(strapi, ['api::product.product', 'api::brand.brand', 'api::category.category', 'api::seo-setting.seo-setting']);
        return boxes > 0;
      } catch (e) {
        strapi.log.error(`[patch] meta text not written: ${e.message}. Restore .tmp/data.db.backup-before-meta-text if needed; new saves still fill it.`);
        return false;
      }
    },
  },
  {
    id: '2026-12-08-home-rail-skincare-picks',
    // Owner 2026-12-08 ("yes fix them", after a homepage review): "الأكثر طلباً هالأسبوع" opened with toothbrushes and
    // milk-storage bags. No product has sales yet (sales_count is 0 everywhere), so "best sellers" was only photo-first,
    // then the import order. While the rail is still on its seeded setting (source best_sellers, no products picked), it
    // becomes "manual" with eight skincare products: one per well-known brand of the homepage brand showcase, each in
    // the skin-care categories, with a photo, a price and in stock, a different product type each where possible, none
    // of the hero's three. Both languages. The owner changes them in Homepage → Product rail (Source / Products); the
    // category tabs beside "الكل" still follow the best sellers. Backup: .tmp/data.db.backup-before-home-rail-picks.
    async run(strapi) {
      const { LOCALES } = require('../i18n/locales');
      const PICKS = [
        'cerave-moisturizing-cream-dry-skin-hyaluronic-acid-50ml',
        'la-roche-posay-anthelios-ultra-light-fluid-spf50-50ml',
        'vichy-liftactiv-supreme-15-pure-vitamin-c-brightening-serum-20ml',
        'cetaphil-gentle-skin-cleanser-face-wash-236ml',
        'avene-eau-thermale-spring-water-150ml',
        'eucerin-hyaluron-filler-eye-cream-15-ml',
        'uriage-hyseac-purifying-toner-250ml',
        'bioderma-cicabio-soothing-reparing-cream-40ml',
      ];
      let changed = false;
      for (const { code: locale } of LOCALES) {
        const edited = await editHomeSection(strapi, locale, 'home.product-rail', async (rail) => {
          if (rail.source !== 'best_sellers' || (rail.products || []).length) return null;
          const found = await strapi.documents('api::product.product').findMany({ locale, status: 'draft', filters: { slug: { $in: PICKS } }, fields: ['slug'], limit: 50 });
          const bySlug = new Map(found.map((p) => [p.slug, p.documentId]));
          const products = PICKS.map((slug) => bySlug.get(slug)).filter(Boolean);
          return products.length >= 4 ? { source: 'manual', products } : null;
        });
        changed = edited || changed;
      }
      return changed;
    },
  },
  {
    id: '2026-12-08-why-us-delivery-text',
    // Owner 2026-12-08 ("fix the last two points too", after a homepage review): the delivery point of "ليش تطلب من …؟"
    // said only "خدمة التوصيل / خدمة توصيل سريعة لكل المحافظات", which tells the customer nothing. It now states the
    // facts (§6: 24–48 hours, 7 days a week including Friday, cash on delivery; never "free"). Changed only while the
    // point still has that exact text, both languages. Backup: .tmp/data.db.backup-before-why-us-delivery.
    async run(strapi) {
      const { LOCALES } = require('../i18n/locales');
      const TEXT = {
        ar: {
          from: ['خدمة التوصيل', 'خدمة توصيل سريعة لكل المحافظات'],
          to: { title: 'توصيل لكل المحافظات', text: 'بيوصلك خلال 24–48 ساعة، 7 أيام بالأسبوع حتى الجمعة، وبتدفع عند الاستلام.' },
        },
        en: {
          from: ['Delivery service', 'Fast delivery to every governorate.'],
          to: { title: 'Delivery to every governorate', text: 'Arrives within 24–48 hours, 7 days a week including Friday, and you pay on delivery.' },
        },
      };
      let changed = false;
      for (const { code: locale } of LOCALES) {
        const words = TEXT[locale];
        if (!words) continue;
        const edited = await editHomeSection(strapi, locale, 'home.features', async (band) => {
          let hit = false;
          const items = stripIds(band.items || []).map((it) => {
            const same = (it.title || '').trim() === words.from[0] && (it.text || '').trim() === words.from[1];
            if (!same) return it;
            hit = true;
            return { ...it, ...words.to };
          });
          return hit ? { items } : null;
        });
        changed = edited || changed;
      }
      return changed;
    },
  },
  {
    id: '2026-12-08-show-in-offers',
    // Owner 2026-12-08 (after an "Offers" collection type, removed the same day at their request): "add fields there
    // true and false, if this field true display in offers, if false don't display there". "Show in offers" is a switch
    // on every product (one value for both languages), on by default, so /offers keeps the same 1,530 discounted
    // products until the owner turns some off. This turns it on in every existing row (draft and published, both
    // languages; nothing re-published, no "updated" date moves), puts it beside Discount (%) in the edit view and in
    // the list, and labels it. Backup: .tmp/data.db.backup-before-show-in-offers.
    async run(strapi) {
      const F = 'show_in_offers';
      const filled = await strapi.db.connection('products').whereNull(F).update({ [F]: true });
      try {
        const svc = strapi.plugin('content-manager').service('content-types');
        const ct = strapi.contentTypes['api::product.product'];
        const conf = await svc.findConfiguration(ct);
        if (!conf.layouts.list.includes(F)) {
          const i = conf.layouts.list.indexOf('discount_percent');
          conf.layouts.list.splice(i < 0 ? conf.layouts.list.length : i + 1, 0, F);
        }
        const rows = conf.layouts.edit.map((r) => r.filter((c) => c.name !== F)).filter((r) => r.length);
        const at = rows.findIndex((r) => r.some((c) => c.name === 'discount_percent'));
        const cell = { name: F, size: 4 };
        if (at < 0) rows.push([cell]);
        else if (rows[at].reduce((n, c) => n + c.size, 0) + cell.size <= 12) rows[at].push(cell);
        else rows.splice(at + 1, 0, [cell]);
        conf.layouts.edit = rows;
        await svc.updateConfiguration(ct, { settings: conf.settings, metadatas: conf.metadatas, layouts: conf.layouts });
      } catch (e) {
        strapi.log.warn(`[patch] ${F}: admin layout not changed: ${e.message}`);
      }
      await require('./admin-layout')(strapi, ['api::product.product']);
      strapi.log.info(`[patch] ${F}: switched on in ${filled} product rows`);
      return filled > 0;
    },
  },
  {
    id: '2026-12-08-categories-page-seo',
    // Owner 2026-12-08: "/categories: display all categories here, make a perfect layout". The new page's SEO box
    // (SEO settings → categories_page) gets its title and description in both languages, only while still empty; the
    // canonical link (/categories) is filled in by src/seo/canonical.js on that save. Then the field is labelled.
    // Backup: .tmp/data.db.backup-before-categories-page.
    async run(strapi) {
      const { SETTINGS } = require('./seo-content');
      const { LOCALES } = require('../i18n/locales');
      const docs = strapi.documents('api::seo-setting.seo-setting');
      let changed = false;
      for (const { code: locale } of LOCALES) {
        const want = SETTINGS[locale] && SETTINGS[locale].categories_page;
        const doc = want && (await docs.findFirst({ locale, populate: { categories_page: { populate: '*' } } }));
        if (!doc) continue;
        const box = doc.categories_page;
        if (box && (box.meta_title || box.meta_description)) continue;
        await docs.update({ documentId: doc.documentId, locale, data: { categories_page: { meta_title: want.title, meta_description: want.description } } });
        changed = true;
      }
      await require('./admin-layout')(strapi, ['api::seo-setting.seo-setting']);
      return changed;
    },
  },
  {
    id: '2026-12-08-categories-page-seo-en-length',
    // The patch above wrote a 164-character English description (Google shows about 160); the shorter text replaces it,
    // only while the box still has that first text.
    async run(strapi) {
      const OLD = 'Browse every MaxBeautyjo category in one place: skin, hair and body care, mother & baby, supplements and medical supplies, each with products from authentic brands.';
      const docs = strapi.documents('api::seo-setting.seo-setting');
      const doc = await docs.findFirst({ locale: 'en', populate: { categories_page: { populate: '*' } } });
      const box = doc && doc.categories_page;
      if (!box || box.meta_description !== OLD) return false;
      const { SETTINGS } = require('./seo-content');
      await docs.update({
        documentId: doc.documentId, locale: 'en',
        data: { categories_page: { meta_title: box.meta_title, meta_description: SETTINGS.en.categories_page.description, canonical_url: box.canonical_url, share_image: box.share_image ? box.share_image.id : null } },
      });
      return true;
    },
  },
  {
    id: '2026-12-08-home-rail-best-offers',
    // Owner 2026-12-08 ("in homepage fetch the best offers for this part, fetch best 8 offers there, replace current
    // products"): the homepage rail with the category tabs shows the best 8 offers instead of the 8 hand-picked products.
    // Source → on_sale (the storefront orders it like /offers' "مختاراتنا": face care first, brands taking turns, only
    // products whose "Show in offers" is on, never sold out; each category tab shows its own best offers). The
    // heading "الأكثر طلباً هالأسبوع" would no longer be true, so it becomes "أفضل العروض", only while it is still the
    // seeded text. The picked products stay in the relation (switching Source back to manual brings them back).
    // Both languages. Backup: .tmp/data.db.backup-before-home-rail-offers.
    async run(strapi) {
      const { LOCALES } = require('../i18n/locales');
      const TEXT = {
        ar: { from: 'الأكثر طلباً هالأسبوع', title: 'أفضل العروض', subtitle: 'أسعار مخفّضة على منتجات أصلية من ماركات بتثق فيها.' },
        en: { from: 'Most ordered this week', title: 'Best offers', subtitle: 'Reduced prices on authentic products from brands you trust.' },
      };
      let changed = false;
      for (const { code: locale } of LOCALES) {
        const text = TEXT[locale];
        const edited = await editHomeSection(strapi, locale, 'home.product-rail', async (rail) => {
          if (rail.source === 'on_sale') return null;
          const fields = { source: 'on_sale', limit: 8 };
          if (text && rail.title === text.from) Object.assign(fields, { title: text.title, subtitle: text.subtitle });
          return fields;
        });
        changed = edited || changed;
      }
      return changed;
    },
  },
  {
    id: '2026-12-08-remove-returns-page',
    // Owner 2026-12-08 ("delete this page from every place: /pages/returns"): the content page "الاسترجاع والاستبدال" /
    // "Returns & exchanges" is deleted in both languages, draft and published, with its SEO box. Nothing else linked to
    // it: the footer's "السياسات" column lists the pages marked "show in footer", so it leaves the footer, and the
    // sitemap drops it. The seed (data.js, seo-content.js) no longer creates it. Backup:
    // .tmp/data.db.backup-before-remove-returns-page.
    async run(strapi) {
      const PAGE = 'api::page.page';
      const rows = await strapi.db.query(PAGE).findMany({ where: { slug: 'returns' }, select: ['documentId'] });
      const docs = [...new Set(rows.map((r) => r.documentId))];
      for (const documentId of docs) await strapi.documents(PAGE).delete({ documentId, locale: '*' });
      return docs.length > 0;
    },
  },
];

module.exports = async function runPatches(strapi) {
  const store = strapi.store({ type: 'plugin', name: 'nadra', key: 'patches' });
  const done = new Set((await store.get()) || []);
  for (const p of PATCHES) {
    if (done.has(p.id)) continue;
    const changed = await p.run(strapi);
    done.add(p.id);
    await store.set({ value: [...done] });
    strapi.log.info(`[patch] ${p.id}: ${changed ? 'applied' : 'nothing to change'}`);
  }
};
