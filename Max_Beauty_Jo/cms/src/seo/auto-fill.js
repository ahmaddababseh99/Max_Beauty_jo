'use strict';

// Writes the meta title + description (auto-text.js) into the SEO box of every product, brand and category, in both
// languages (owner's request 2026-12-07). Only empty fields are filled: a text the owner typed is never replaced.
// - fillAll: every existing entry, draft and published rows, straight into the SEO box tables in one transaction
//   (nothing is re-published and no "updated" date moves). Used by patch 2026-12-07-seo-meta-text.
// - register: on every save of a product / brand / category, its empty fields are filled; a text that was still the
//   automatic one follows the item (a renamed product gets a new title). The published version only gets empty
//   fields filled: changes reach it when the owner presses Publish.

const { metaFor } = require('./auto-text');
const { LOCALES, DEFAULT_LOCALE } = require('../i18n/locales');

const CODES = LOCALES.map((l) => l.code);
const P = 'api::product.product';
const B = 'api::brand.brand';
const C = 'api::category.category';
const PAGE = 500;

const PRODUCT_POPULATE = {
  brand: { fields: ['name', 'slug'] },
  product_type: { fields: ['name'] },
  concerns: { fields: ['name', 'short_label'] },
  skin_types: { fields: ['name'] },
  categories: { fields: ['name', 'slug', 'show_in_menu'], populate: { parent: { fields: ['name'] } } },
  seo: true,
};
const POPULATE = { [P]: PRODUCT_POPULATE, [B]: { seo: true }, [C]: { parent: { fields: ['name'] }, seo: true } };
/** Categories outside the menu (an internal bucket such as "منتجات خارج فئات تسوق الان") have no page: they are
 *  never named in a text and get none. */
const listed = (c) => !!c && c.show_in_menu !== false;
/** Fields whose change can change the text (or the SEO box itself). */
const TRIGGERS = {
  [P]: ['name', 'brand', 'product_type', 'concerns', 'skin_types', 'all_skin_types', 'categories', 'seo'],
  [B]: ['name', 'seo'],
  [C]: ['name', 'parent', 'seo'],
};

const clean = (s) => (s == null ? '' : String(s).trim());

/** Store name (Global) and delivery time (Store settings) of a language. */
async function context(strapi, locale) {
  const g = await strapi.documents('api::global.global').findFirst({ locale, status: 'published', fields: ['site_name'] });
  const s = await strapi.documents('api::store-setting.store-setting').findFirst({ locale, status: 'published', fields: ['delivery_time_text'] });
  return { site: clean(g?.site_name) || 'MaxBeautyjo', delivery: clean(s?.delivery_time_text) };
}

async function all(strapi, uid, opts) {
  const out = [];
  for (let start = 0; ; start += PAGE) {
    const rows = await strapi.documents(uid).findMany({ sort: ['id:asc'], ...opts, start, limit: PAGE });
    out.push(...rows);
    if (rows.length < PAGE) return out;
  }
}

/** The names that occur most often, most first. */
function top(names, max = 3) {
  const n = new Map();
  for (const x of names) if (clean(x)) n.set(clean(x), (n.get(clean(x)) || 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([k]) => k);
}
/** A product's main category: its first sub-category (with its parent), else its first category. */
const mainCategory = (p) => { const cs = (p.categories || []).filter(listed); return cs.find((c) => c.parent) || cs[0] || null; };
/** The categories a product shows in for a brand's text: its sub-categories, else its categories. */
const shownIn = (p) => { const cs = (p.categories || []).filter(listed); const kids = cs.filter((c) => c.parent); return kids.length ? kids : cs; };

const productView = (p) => {
  const cat = mainCategory(p);
  return {
    name: p.name, brand: p.brand, type: p.product_type, concerns: p.concerns, skinTypes: p.skin_types,
    allSkin: !!p.all_skin_types, category: cat ? { name: cat.name, parent: cat.parent } : null,
  };
};
const brandView = (b, products) => ({ slug: b.slug, name: b.name, topCategories: top(products.flatMap((p) => shownIn(p).map((c) => c.name))) });
const categoryView = (c, products, children, sameName = false) => ({
  name: c.name, parent: c.parent, sameName, children: children.filter(listed).map((k) => k.name), topBrands: top(products.map((p) => p.brand?.name)),
});

/** The fields of a SEO box to write: each only when empty, or (draft) still the automatic text `follow`. */
function changes(seo, meta, follow) {
  const out = {};
  if (!seo || !meta) return out;
  for (const [field, key] of [['meta_title', 'title'], ['meta_description', 'description']]) {
    const want = clean(meta[key]);
    const cur = clean(seo[field]);
    if (!want || cur === want) continue;
    if (!cur || (follow && cur === clean(follow[key]))) out[field] = want;
  }
  return out;
}

/**
 * Fills every product, brand and category. `dryRun`: plan only, nothing written. Returns the counts and the planned
 * texts ({ uid, locale, status, slug, title, description }) for review.
 */
async function fillAll(strapi, { dryRun = false } = {}) {
  const writes = new Map(); // SEO box id → fields
  const planned = [];
  const tally = { boxes: 0, titles: 0, descriptions: 0, withoutBox: 0 };
  for (const locale of CODES) {
    const ctx = await context(strapi, locale);
    for (const status of ['draft', 'published']) {
      const products = await all(strapi, P, { locale, status, populate: PRODUCT_POPULATE });
      const brands = await all(strapi, B, { locale, status, populate: POPULATE[B] });
      const cats = await all(strapi, C, { locale, status, populate: POPULATE[C] });
      const byBrand = new Map();
      const byCat = new Map();
      const push = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
      for (const p of products) {
        if (p.brand) push(byBrand, p.brand.documentId, p);
        const seen = new Set();
        for (const c of p.categories || []) {
          for (const id of [c.documentId, c.parent?.documentId]) if (id && !seen.has(id)) { seen.add(id); push(byCat, id, p); }
        }
      }
      const kids = new Map();
      for (const c of cats) if (c.parent) push(kids, c.parent.documentId, c);
      const names = new Map();
      for (const c of cats.filter(listed)) names.set(c.name, (names.get(c.name) || 0) + 1);

      const plan = (uid, row, view) => {
        const meta = metaFor(uid, locale, view, ctx);
        planned.push({ uid, locale, status, slug: row.slug, title: meta.title, description: meta.description });
        if (!row.seo?.id) { tally.withoutBox++; return; }
        const data = changes(row.seo, meta, null);
        if (!Object.keys(data).length) return;
        writes.set(row.seo.id, data);
        tally.boxes++;
        if (data.meta_title) tally.titles++;
        if (data.meta_description) tally.descriptions++;
      };
      for (const p of products) plan(P, p, productView(p));
      for (const b of brands) plan(B, b, brandView(b, byBrand.get(b.documentId) || []));
      for (const c of cats.filter(listed)) plan(C, c, categoryView(c, byCat.get(c.documentId) || [], c.parent ? [] : kids.get(c.documentId) || [], names.get(c.name) > 1));
    }
  }
  if (!dryRun && writes.size) {
    const table = strapi.db.metadata.get('shared.seo').tableName;
    await strapi.db.connection.transaction(async (trx) => {
      for (const [id, data] of writes) await trx(table).where('id', id).update(data);
    });
  }
  return { ...tally, planned };
}

/** One entry with its text: { row, meta } (null when it has no such version). */
async function one(strapi, uid, documentId, locale, status) {
  const row = await strapi.documents(uid).findOne({ documentId, locale, status, populate: POPULATE[uid] });
  if (!row) return null;
  const ctx = await context(strapi, locale);
  let view;
  if (uid === P) view = productView(row);
  else if (uid === B) {
    const products = await strapi.documents(P).findMany({ locale, status, filters: { brand: { documentId } }, fields: ['id'], populate: { categories: PRODUCT_POPULATE.categories } });
    view = brandView(row, products);
  } else {
    const products = await strapi.documents(P).findMany({
      locale, status, fields: ['id'], populate: { brand: { fields: ['name'] } },
      filters: { $or: [{ categories: { documentId } }, { categories: { parent: { documentId } } }] },
    });
    if (!listed(row)) return { row, meta: null };
    const children = row.parent ? [] : await strapi.documents(C).findMany({ locale, status, fields: ['name', 'show_in_menu'], filters: { parent: { documentId } } });
    const same = await strapi.documents(C).count({ locale, status, filters: { name: row.name, show_in_menu: true } });
    view = categoryView(row, products, children, same > 1);
  }
  return { row, meta: metaFor(uid, locale, view, ctx) };
}

/** Fills the text on every save of a product, brand or category (Strapi document middleware). */
function register(strapi) {
  strapi.documents.use(async (ctx, next) => {
    const { uid, action, params } = ctx;
    if (!TRIGGERS[uid] || !['create', 'update'].includes(action) || !params?.data || typeof params.data !== 'object') return next();
    const locale = params.locale == null ? DEFAULT_LOCALE : params.locale;
    if (!CODES.includes(locale)) return next();
    if (action === 'update' && !TRIGGERS[uid].some((f) => f in params.data)) return next();

    let before = null;
    try {
      if (action === 'update' && params.documentId) before = await one(strapi, uid, params.documentId, locale, 'draft');
    } catch (e) {
      strapi.log.warn(`[seo] meta text (before save) ${uid}: ${e.message}`);
    }
    const result = await next();
    const documentId = params.documentId || result?.documentId;
    if (!documentId) return result;
    try {
      for (const status of ['draft', 'published']) {
        const cur = await one(strapi, uid, documentId, locale, status);
        const data = changes(cur?.row?.seo, cur?.meta, status === 'draft' ? before?.meta : null);
        if (!Object.keys(data).length) continue;
        await strapi.db.query('shared.seo').update({ where: { id: cur.row.seo.id }, data });
        // the admin shows the saved entry from this result: let it show the text too
        if (status === 'draft' && result?.seo && typeof result.seo === 'object') Object.assign(result.seo, data);
      }
    } catch (e) {
      strapi.log.warn(`[seo] meta text ${uid} ${documentId} (${locale}): ${e.message}`);
    }
    return result;
  });
}

module.exports = { fillAll, register, changes, TRIGGERS };
