'use strict';

// Patch 2026-12-07-seo: fills the SEO boxes in both languages with the text in seo-content.js.
// - A field is written only when it is empty, or still holds the old default text listed for it: whatever the owner
//   typed stays as it is.
// - A published entry is re-published only when its draft has no other unpublished change (draft and published
//   versions compared without ids and dates); otherwise the SEO is saved in the draft and the log says so.
// - The share image and the other SEO fields of a box are kept.

const C = require('./seo-content');

const LOCALES = ['ar', 'en'];
const SEO = { populate: '*' };
const VOLATILE = new Set(['id', 'createdAt', 'updatedAt', 'publishedAt', 'locale', 'localizations', 'createdBy', 'updatedBy']);
const strip = (o) => (Array.isArray(o) ? o.map(strip) : o && typeof o === 'object'
  ? Object.fromEntries(Object.entries(o).filter(([k]) => !VOLATILE.has(k)).map(([k, v]) => [k, strip(v)])) : o);
const empty = (v) => v == null || String(v).trim() === '';

/** The SEO fields to write: each only when empty or still `old`, and only when it would change. */
function changes(current, want, old = {}) {
  const cur = current || {};
  const out = {};
  if (want.title && (empty(cur.meta_title) || cur.meta_title === old.title) && cur.meta_title !== want.title) out.meta_title = want.title;
  if (want.description && (empty(cur.meta_description) || cur.meta_description === old.description) && cur.meta_description !== want.description) {
    out.meta_description = want.description;
  }
  return out;
}

/** The whole SEO box with `fields` changed: the share image, the canonical link and the other fields stay. */
const seoData = (current, fields) => ({
  meta_title: current?.meta_title ?? null,
  meta_description: current?.meta_description ?? null,
  share_image: current?.share_image?.id ?? null,
  canonical_url: current?.canonical_url ?? null,
  ...fields,
});

module.exports = async function seoPatch(strapi, { HOME_POPULATE }) {
  // what is compared to tell whether a draft has unpublished changes (besides its own fields)
  const COMPARE = {
    'api::global.global': {
      seo: SEO, logo: true, logo_dark: true, favicon: true, app_icon: true, announcements: true, navigation: true,
      mega_menu: { populate: { links: true } }, mega_promo_cta: true, footer_columns: { populate: { links: true } },
    },
    'api::homepage.homepage': { seo: SEO, ...HOME_POPULATE },
    'api::quiz.quiz': { seo: SEO, questions: { populate: { options: true } } },
    'api::consult-page.consult-page': { seo: SEO, channels: true },
    'api::learn-page.learn-page': { seo: SEO },
    'api::category.category': { seo: SEO, parent: { fields: ['documentId'] } },
    'api::concern.concern': { seo: SEO },
    'api::brand.brand': { seo: SEO, logo: true },
    'api::article.article': { seo: SEO, cover: true, related_products: { fields: ['documentId'] } },
    'api::page.page': { seo: SEO, sections: { populate: '*' } },
  };
  const tally = { published: 0, draft: 0, failed: 0 };

  /** Writes one entry's SEO box (draft), then re-publishes it when that is safe. Errors are logged, never thrown:
   *  a patch must not stop Strapi from starting. */
  async function write(uid, draft, locale, want, old) {
    const fields = changes(draft.seo, want, old);
    if (!Object.keys(fields).length) return false;
    const docs = strapi.documents(uid);
    let publish = false;
    try {
      const populate = COMPARE[uid] || { seo: SEO };
      const published = await docs.findOne({ documentId: draft.documentId, locale, status: 'published', populate });
      if (published) {
        const full = await docs.findOne({ documentId: draft.documentId, locale, status: 'draft', populate });
        publish = JSON.stringify(strip(full)) === JSON.stringify(strip(published));
        if (!publish) strapi.log.warn(`[patch] seo: ${uid} ${draft.documentId} (${locale}) has unpublished changes, so its SEO was saved in the draft: publish it in the admin`);
      }
    } catch (e) {
      // could not compare: the safe choice is the draft only
      strapi.log.warn(`[patch] seo: ${uid} ${draft.documentId} (${locale}): ${e.message}; SEO saved in the draft`);
      publish = false;
    }
    try {
      await docs.update({ documentId: draft.documentId, locale, data: { seo: seoData(draft.seo, fields) } });
      if (publish) await docs.publish({ documentId: draft.documentId, locale });
    } catch (e) {
      strapi.log.error(`[patch] seo: ${uid} ${draft.documentId} (${locale}) not written: ${e.message}`);
      tally.failed++;
      return false;
    }
    tally[publish ? 'published' : 'draft']++;
    return true;
  }

  const single = async (uid, locale, want, old) => {
    const draft = await strapi.documents(uid).findFirst({ locale, status: 'draft', populate: { seo: SEO } });
    return draft ? write(uid, draft, locale, want, old) : false;
  };
  const bySlug = async (uid, locale, slug, want) => {
    const draft = await strapi.documents(uid).findFirst({ locale, status: 'draft', filters: { slug }, populate: { seo: SEO } });
    return draft ? write(uid, draft, locale, want) : false;
  };

  let changed = false;
  for (const locale of LOCALES) {
    changed = (await single('api::global.global', locale, C.SITE[locale], C.SITE[locale].old)) || changed;
    changed = (await single('api::homepage.homepage', locale, C.HOME[locale], C.HOME[locale].old)) || changed;
    for (const [uid, text] of Object.entries(C.PAGES)) changed = (await single(uid, locale, text[locale])) || changed;
    for (const [slug, text] of Object.entries(C.CATEGORIES)) changed = (await bySlug('api::category.category', locale, slug, text[locale])) || changed;
    for (const [slug, text] of Object.entries(C.CONCERNS)) changed = (await bySlug('api::concern.concern', locale, slug, text[locale])) || changed;
    for (const [slug, text] of Object.entries(C.ARTICLES)) changed = (await bySlug('api::article.article', locale, slug, text[locale])) || changed;
    for (const [slug, text] of Object.entries(C.CONTENT_PAGES)) changed = (await bySlug('api::page.page', locale, slug, text[locale])) || changed;
    try {
      changed = (await settings(strapi, locale)) || changed;
    } catch (e) {
      strapi.log.error(`[patch] seo: SEO settings (${locale}) not written: ${e.message}`);
    }
  }
  // brands: Arabic titles with the name in Arabic letters too (English uses the brand pattern)
  for (const [slug, ar] of Object.entries(C.BRAND_AR)) {
    const draft = await strapi.documents('api::brand.brand').findFirst({ locale: 'ar', status: 'draft', filters: { slug }, populate: { seo: SEO } });
    if (draft) changed = (await write('api::brand.brand', draft, 'ar', { title: C.brandTitleAr(draft.name, ar) })) || changed;
  }

  // labels and help texts of the new fields (labels only: the owner's list columns stay)
  await require('./admin-layout')(strapi, ['api::seo-setting.seo-setting', 'api::brand.brand', 'api::category.category', 'api::product.product', 'shared.seo']);
  strapi.log.info(`[patch] seo: ${tally.published} entries re-published, ${tally.draft} saved as drafts, ${tally.failed} failed`);
  return changed;
};

/** SEO settings (no draft & publish): the store pages' SEO and the patterns, each where still empty. */
async function settings(strapi, locale) {
  const uid = 'api::seo-setting.seo-setting';
  const docs = strapi.documents(uid);
  const PAGE_KEYS = ['shop', 'offers', 'brands_page', 'routines'];
  const TEXT_KEYS = ['product_title', 'product_description', 'category_title', 'category_description', 'brand_title', 'brand_description', 'shipping_sentence'];
  const want = C.SETTINGS[locale];
  const doc = await docs.findFirst({ locale, populate: Object.fromEntries(PAGE_KEYS.map((k) => [k, SEO])) });
  const data = {};
  for (const k of PAGE_KEYS) {
    const fields = changes(doc?.[k], want[k]);
    if (Object.keys(fields).length) data[k] = seoData(doc?.[k], fields);
  }
  for (const k of TEXT_KEYS) if (empty(doc?.[k])) data[k] = want[k];
  if (!Object.keys(data).length) return false;
  if (doc) {
    await docs.update({ documentId: doc.documentId, locale, data });
  } else {
    // the first language creates the document; the other one adds its version to it
    const other = await docs.findFirst({ locale: LOCALES.find((l) => l !== locale) });
    if (other) await docs.update({ documentId: other.documentId, locale, data });
    else await docs.create({ locale, data });
  }
  return true;
}
