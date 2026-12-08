'use strict';

// Canonical link (SEO box → canonical_url), owner's request 2026-12-07: every page's SEO box holds the page's own
// address, filled in automatically. It is stored as a path ("/products/x", "/en/products/x"); the storefront adds
// the domain (SITE_URL), so nothing needs changing when the domain is set or changes.
// - New entries get it on create; a changed slug updates it; a value copied from the other language is corrected.
// - A value the owner typed (another page's address) is kept: that page then tells Google the other one is the
//   original, and the storefront leaves it out of the sitemap.
// - Global's SEO box is the site default, not a page, so it gets none.

const { errors } = require('@strapi/utils');
const { LOCALES, DEFAULT_LOCALE } = require('../i18n/locales');

const CODES = LOCALES.map((l) => l.code);

/** Collection types: the address before the slug. */
const COLLECTIONS = {
  'api::product.product': '/products/',
  'api::category.category': '/categories/',
  'api::brand.brand': '/brands/',
  'api::concern.concern': '/concerns/',
  'api::article.article': '/learn/',
  'api::page.page': '/pages/',
};
/** Single types: SEO box field → address. */
const SINGLES = {
  'api::homepage.homepage': { seo: '/' },
  'api::learn-page.learn-page': { seo: '/learn' },
  'api::consult-page.consult-page': { seo: '/consultation' },
  'api::quiz.quiz': { seo: '/skin-quiz' },
  'api::seo-setting.seo-setting': { shop: '/shop', offers: '/offers', brands_page: '/brands', categories_page: '/categories', routines: '/routines' },
};

/** A path on the site ("/products/x") or a full http(s) address; the same rule as the field's regex in
 *  components/shared/seo.json (Strapi checks that one only on Publish, this one on every save). */
const VALID = /^(\/(?!\/)\S*|https?:\/\/\S+)$/;
const ERROR = 'الرابط الأساسي (Canonical link) لازم يكون عنوان صفحة بيبلّش بـ / (مثل /products/…) أو رابط كامل بيبلّش بـ https://، بدون مسافات. أو خلّيه فاضي وبيتعبّى لحاله.';

const handles = (uid) => uid in COLLECTIONS || uid in SINGLES;
const fieldsOf = (uid) => (COLLECTIONS[uid] ? ['seo'] : Object.keys(SINGLES[uid] || {}));
const norm = (v) => (v == null ? '' : String(v).trim());

/** "/shop" in a language: Arabic (the main one) keeps it, English adds "/en" ("/" → "/en"). */
function localized(locale, path) {
  if (!locale || locale === DEFAULT_LOCALE) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

/** The address a SEO box should hold, or null (no such box, or a collection entry without a slug). */
function autoPath(uid, field, locale, slug) {
  if (COLLECTIONS[uid]) return field === 'seo' && norm(slug) ? localized(locale, `${COLLECTIONS[uid]}${norm(slug)}`) : null;
  const p = SINGLES[uid]?.[field];
  return p ? localized(locale, p) : null;
}

/** Empty, or an automatic address of this entry (in any language, for any of `slugs`): it follows the page. */
function isAuto(uid, field, value, slugs) {
  const v = norm(value);
  if (!v) return true;
  return CODES.some((l) => slugs.some((s) => autoPath(uid, field, l, s) === v));
}

/** A SEO box to write back whole: its texts, the share image as a file id, and the canonical link. */
const box = (current, canonical) => ({
  meta_title: current?.meta_title ?? null,
  meta_description: current?.meta_description ?? null,
  share_image: current?.share_image?.id ?? current?.share_image ?? null,
  canonical_url: canonical,
});

/**
 * The data of a create / update with the canonical links filled in (a copy), or null when nothing changes.
 * `old`: the entry before this save (its draft, with slug and SEO boxes), null on create or a new language.
 */
function withCanonical(uid, locale, action, data, old) {
  if (!handles(uid) || !data || typeof data !== 'object') return null;
  const slug = COLLECTIONS[uid] ? ('slug' in data ? data.slug : old?.slug) : null;
  const slugs = COLLECTIONS[uid] ? [slug, old?.slug].filter((s) => norm(s)) : [null];
  const slugChanged = !!COLLECTIONS[uid] && 'slug' in data && !!old && norm(data.slug) !== norm(old.slug);
  let out = null;
  for (const f of fieldsOf(uid)) {
    const want = autoPath(uid, f, locale, slug);
    if (!want) continue;
    let next;
    if (f in data) {
      // the admin sends the whole form: an empty / missing box gets one, an automatic address follows the page
      const given = data[f];
      if (!given || typeof given !== 'object') next = { canonical_url: want };
      else if (isAuto(uid, f, given.canonical_url, slugs) && norm(given.canonical_url) !== want) next = { ...given, canonical_url: want };
    } else if (action === 'create' || !old) {
      next = { canonical_url: want };
    } else if (slugChanged) {
      // a script changed the slug without sending the SEO box: write the box back with the new address
      const cur = old[f];
      if (!cur) next = { canonical_url: want };
      else if (isAuto(uid, f, cur.canonical_url, slugs) && norm(cur.canonical_url) !== want) next = box(cur, want);
    }
    if (next) (out ||= { ...data })[f] = next;
  }
  return out;
}

/** Fills the canonical link on every save in the admin, scripts and patches (Strapi document middleware). */
function register(strapi) {
  strapi.documents.use(async (ctx, next) => {
    const { uid, action, params } = ctx;
    if (!handles(uid) || !['create', 'update'].includes(action) || !params?.data || typeof params.data !== 'object') return next();
    const locale = params.locale == null ? DEFAULT_LOCALE : params.locale;
    if (!CODES.includes(locale)) return next(); // "*" or a list: not a single page's address
    const fields = fieldsOf(uid);
    if (action === 'update' && !('slug' in params.data) && !fields.some((f) => f in params.data)) return next();

    let old = null;
    if (action === 'update' && params.documentId) {
      const dp = !!strapi.contentTypes[uid]?.options?.draftAndPublish;
      old = await strapi.documents(uid).findOne({
        documentId: params.documentId,
        locale,
        ...(dp ? { status: 'draft' } : {}),
        populate: Object.fromEntries(fields.map((f) => [f, { populate: '*' }])),
      });
    }
    const data = withCanonical(uid, locale, action, params.data, old);
    if (data) ctx.params.data = data;
    ctx.params.data = checked(uid, ctx.params.data);
    return next();
  });
  // Global's SEO box is the site default: no automatic link, but a typed one must still be valid
  strapi.documents.use(async (ctx, next) => {
    if (ctx.uid === 'api::global.global' && ['create', 'update'].includes(ctx.action) && ctx.params?.data) {
      ctx.params.data = checked(ctx.uid, ctx.params.data, ['seo']);
    }
    return next();
  });
}

/** The data with each SEO box's link trimmed; a link that is not a path or an http(s) address is refused. */
function checked(uid, data, fields = fieldsOf(uid)) {
  let out = data;
  for (const f of fields) {
    const b = data?.[f];
    if (!b || typeof b !== 'object' || b.canonical_url == null) continue;
    const v = norm(b.canonical_url);
    if (v && !VALID.test(v)) throw new errors.ValidationError(ERROR, { field: `${f}.canonical_url` });
    if (v !== b.canonical_url) {
      if (out === data) out = { ...data };
      out[f] = { ...b, canonical_url: v || null };
    }
  }
  return out;
}

/**
 * Fills the canonical link of every existing entry, draft and published rows, both languages: a box without one
 * gets the page's address; an entry without a SEO box gets one. Written straight to the tables in one transaction,
 * so nothing is re-published (other unpublished changes stay in the drafts) and no entry's "updated" date moves.
 */
async function fillAll(strapi) {
  const seoMeta = strapi.db.metadata.get('shared.seo');
  const col = seoMeta.attributes.canonical_url?.columnName || 'canonical_url';
  const tally = { created: 0, filled: 0 };
  await strapi.db.connection.transaction(async (trx) => {
    const current = new Map((await trx(seoMeta.tableName).select('id', col)).map((r) => [r.id, r[col]]));
    for (const uid of [...Object.keys(COLLECTIONS), ...Object.keys(SINGLES)]) {
      const meta = strapi.db.metadata.get(uid);
      if (!meta) continue;
      const colOf = (a) => meta.attributes[a]?.columnName || a;
      const rows = await trx(meta.tableName).select({
        id: 'id', locale: colOf('locale'), ...(COLLECTIONS[uid] ? { slug: colOf('slug') } : {}),
      });
      for (const f of fieldsOf(uid)) {
        const jt = meta.attributes[f]?.joinTable;
        if (!jt) continue;
        const entityCol = jt.joinColumn.name;
        const cmpCol = jt.inverseJoinColumn.name;
        const [, , fieldCol, typeCol] = jt.pivotColumns;
        const links = await trx(jt.name).select({ entity: entityCol, cmp: cmpCol }).where(fieldCol, f);
        const boxOf = new Map(links.map((l) => [l.entity, l.cmp]));
        for (const r of rows) {
          const want = autoPath(uid, f, r.locale, r.slug);
          if (!want) continue;
          const cmp = boxOf.get(r.id);
          if (cmp != null) {
            if (norm(current.get(cmp))) continue;
            await trx(seoMeta.tableName).where('id', cmp).update({ [col]: want });
            tally.filled++;
          } else {
            const [ins] = await trx(seoMeta.tableName).insert({ [col]: want }).returning('id');
            const id = ins && typeof ins === 'object' ? ins.id : ins;
            await trx(jt.name).insert({ [entityCol]: r.id, [cmpCol]: id, [fieldCol]: f, [typeCol]: 'shared.seo' });
            tally.created++;
          }
        }
      }
    }
  });
  return tally;
}

module.exports = { COLLECTIONS, SINGLES, VALID, localized, autoPath, isAuto, withCanonical, checked, register, fillAll };
