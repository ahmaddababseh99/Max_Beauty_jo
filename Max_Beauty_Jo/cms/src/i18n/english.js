'use strict';

/**
 * Creates the English (en) version of every Arabic (ar) document that doesn't have one yet.
 *
 * - Text fields, components, dynamic zones and rich-text blocks are translated with src/i18n/en-dictionary.js
 *   (exact match per text; multi-line text is matched line by line). Text with no translation stays in Arabic and is
 *   reported, so it can be added to the dictionary.
 * - Product names come from data/product-names-en.json (slug → English name, taken from sifsaf.com's English pages),
 *   then the product's own name_en, then the Arabic name.
 * - Slugs stay the same in both languages, so a page has the same address in both (/ar is the Arabic prefix).
 * - Shared (non-localized) fields such as photos, prices, stock and logos are copied by Strapi from the Arabic version.
 * - Relations point to the English version of the same documents, so types are handled in dependency order.
 * - The English version is published when the Arabic one is.
 *
 * Safe to run again: documents that already have an English version are skipped, so after importing new Arabic
 * products run `npm run i18n:english` to add their English versions.
 */

const fs = require('fs');
const path = require('path');
const dictionary = require('./en-dictionary');

const FROM = 'ar';
const TO = 'en';
const ARABIC = /[؀-ۿ]/;
const SYSTEM = new Set(['id', 'documentId', 'createdAt', 'updatedAt', 'publishedAt', 'firstPublishedAt', 'createdBy', 'updatedBy', 'locale', 'localizations']);
const NAMES_FILE = path.join(__dirname, '..', '..', 'data', 'product-names-en.json');

// Targets before the documents that point to them.
const ORDER = [
  'api::skin-type.skin-type', 'api::product-type.product-type', 'api::concern.concern', 'api::governorate.governorate',
  'api::brand.brand', 'api::ingredient.ingredient', 'api::category.category', 'api::product.product',
  'api::routine-bundle.routine-bundle', 'api::article.article', 'api::page.page', 'api::homepage.homepage',
  'api::global.global', 'api::quiz.quiz', 'api::consult-page.consult-page', 'api::learn-page.learn-page',
  'api::store-setting.store-setting',
];
const CHUNK = 100;

const isLocalizedType = (ct) => ct?.pluginOptions?.i18n?.localized === true;
// relations and uids always belong to one language in Strapi 5
const isLocalizedAttr = (a) => a.pluginOptions?.i18n?.localized === true || a.type === 'relation' || a.type === 'uid';

/** Arabic → English lookup that remembers what it couldn't translate. */
function translator() {
  const missing = new Map();
  const find = (s) => (Object.prototype.hasOwnProperty.call(dictionary, s) ? dictionary[s] : undefined);
  const line = (l) => {
    if (!ARABIC.test(l)) return l;
    const m = l.match(/^(\s*(?:#{1,6}\s+|[-*+]\s+|\d+\.\s+|>\s+)?)([\s\S]*?)(\s*)$/);
    const hit = find(m[2]);
    return hit === undefined ? null : m[1] + hit + m[3];
  };
  const t = (s) => {
    if (typeof s !== 'string' || !ARABIC.test(s)) return s;
    const hit = find(s) ?? find(s.trim());
    if (hit !== undefined) return hit;
    if (s.includes('\n')) {
      const lines = s.split('\n').map(line);
      if (lines.every((x) => x !== null)) return lines.join('\n');
    }
    missing.set(s, (missing.get(s) || 0) + 1);
    return s;
  };
  return { t, missing };
}

const translateBlocks = (node, t) => {
  if (Array.isArray(node)) return node.map((n) => translateBlocks(n, t));
  if (!node || typeof node !== 'object') return node;
  const out = {};
  for (const [k, v] of Object.entries(node)) {
    if (k === 'id') continue;
    out[k] = k === 'text' && node.type === 'text' ? t(v) : translateBlocks(v, t);
  }
  return out;
};

module.exports = function english(strapi) {
  const docs = (uid) => strapi.documents(uid);
  const comp = (uid) => strapi.components[uid].attributes;

  /** What to load so every localized value (and every relation inside it) can be rebuilt. */
  const populateFor = (attrs, top) => {
    const out = {};
    for (const [k, a] of Object.entries(attrs)) {
      if (top && !isLocalizedAttr(a)) continue;
      if (a.type === 'relation' && !a.mappedBy) out[k] = { fields: ['documentId'] };
      else if (a.type === 'media') out[k] = { fields: ['id'] };
      else if (a.type === 'component') {
        const inner = populateFor(comp(a.component), false);
        out[k] = Object.keys(inner).length ? { populate: inner } : true;
      } else if (a.type === 'dynamiczone') {
        out[k] = { on: Object.fromEntries(a.components.map((c) => {
          const inner = populateFor(comp(c), false);
          return [c, Object.keys(inner).length ? { populate: inner } : true];
        })) };
      }
    }
    return out;
  };

  /** The English data for one document or component (top: only localized fields; Strapi copies the rest). */
  const convert = (attrs, src, t, { top = false, skip = null } = {}) => {
    const out = {};
    for (const [k, a] of Object.entries(attrs)) {
      if (SYSTEM.has(k) || skip?.has(k) || (top && !isLocalizedAttr(a))) continue;
      const v = src[k];
      if (v === undefined) continue;
      switch (a.type) {
        case 'relation':
          if (a.mappedBy) break;
          out[k] = Array.isArray(v) ? v.map((r) => r.documentId) : v ? v.documentId : null;
          break;
        case 'media':
          out[k] = Array.isArray(v) ? v.map((m) => m.id) : v ? v.id : null;
          break;
        case 'component': {
          const inner = comp(a.component);
          out[k] = a.repeatable ? (v || []).map((c) => convert(inner, c, t)) : v ? convert(inner, v, t) : null;
          break;
        }
        case 'dynamiczone':
          out[k] = (v || []).map((c) => ({ __component: c.__component, ...convert(comp(c.__component), c, t) }));
          break;
        case 'string':
        case 'text':
        case 'richtext':
          out[k] = t(v);
          break;
        case 'blocks':
          out[k] = translateBlocks(v, t);
          break;
        default:
          out[k] = v;
      }
    }
    return out;
  };

  const loadNames = () => {
    try {
      return JSON.parse(fs.readFileSync(NAMES_FILE, 'utf8'));
    } catch {
      return {};
    }
  };

  /**
   * Adds the missing English versions. Returns a report: per type how many were created and published, how many
   * product names fell back to Arabic, and the Arabic text that has no translation yet.
   */
  return async function addEnglish({ log = (m) => strapi.log.info(`[english] ${m}`) } = {}) {
    const locales = strapi.plugin('i18n').service('locales');
    if (!(await locales.findByCode(FROM)) || !(await locales.findByCode(TO))) throw new Error('[english] the ar and en locales must exist');
    const names = loadNames();
    const { t, missing } = translator();
    const report = { types: {}, productNamesInArabic: 0, missing };

    const localizedTypes = Object.values(strapi.contentTypes).filter((ct) => ct.uid.startsWith('api::') && isLocalizedType(ct));
    const unknown = localizedTypes.map((ct) => ct.uid).filter((uid) => !ORDER.includes(uid));
    const order = [...ORDER.filter((uid) => strapi.contentTypes[uid] && isLocalizedType(strapi.contentTypes[uid])), ...unknown];

    for (const uid of order) {
      const ct = strapi.contentTypes[uid];
      const dp = ct.options?.draftAndPublish !== false;
      // relations to the same type wait until every English document of that type exists
      const self = new Set(Object.entries(ct.attributes).filter(([, a]) => a.type === 'relation' && !a.mappedBy && a.target === uid).map(([k]) => k));
      const isProduct = uid === 'api::product.product';
      // product names come from the names file, not the dictionary
      const skip = isProduct ? new Set([...self, 'name']) : self;

      const haveEn = new Set((await docs(uid).findMany({ locale: TO, status: 'draft', fields: ['documentId'], limit: 100000 })).map((d) => d.documentId));
      const published = dp ? new Set((await docs(uid).findMany({ locale: FROM, status: 'published', fields: ['documentId'], limit: 100000 })).map((d) => d.documentId)) : null;
      const ids = (await docs(uid).findMany({ locale: FROM, status: 'draft', fields: ['documentId'], limit: 100000, sort: 'id' }))
        .map((d) => d.documentId).filter((id) => !haveEn.has(id));
      const stat = { created: 0, published: 0 };
      report.types[uid.split('.').pop()] = stat;
      if (!ids.length) continue;

      const populate = populateFor(ct.attributes, true);
      const later = []; // [documentId, data for the self relations]
      for (let i = 0; i < ids.length; i += CHUNK) {
        const batch = await docs(uid).findMany({ locale: FROM, status: 'draft', filters: { documentId: { $in: ids.slice(i, i + CHUNK) } }, populate, limit: CHUNK });
        await strapi.db.transaction(async () => {
          for (const src of batch) {
            const data = convert(ct.attributes, src, t, { top: true, skip });
            if (isProduct) {
              data.name = names[src.slug] || src.name_en || src.name;
              if (!names[src.slug] && !src.name_en) report.productNamesInArabic++;
            }
            await docs(uid).update({ documentId: src.documentId, locale: TO, data });
            stat.created++;
            if (self.size) {
              const pick = Object.fromEntries([...self].filter((k) => src[k] !== undefined)
                .map((k) => [k, Array.isArray(src[k]) ? src[k].map((r) => r.documentId) : src[k] ? src[k].documentId : null]));
              if (Object.values(pick).some((v) => (Array.isArray(v) ? v.length : v))) later.push([src.documentId, pick]);
            }
          }
        });
      }
      for (const [documentId, data] of later) await docs(uid).update({ documentId, locale: TO, data });

      if (dp) {
        const toPublish = ids.filter((id) => published.has(id));
        for (let i = 0; i < toPublish.length; i += CHUNK) {
          await strapi.db.transaction(async () => {
            for (const documentId of toPublish.slice(i, i + CHUNK)) {
              await docs(uid).publish({ documentId, locale: TO });
              stat.published++;
            }
          });
        }
        // publish again the ones linking to their own type, now that every target has a published English version
        for (const [documentId] of later) if (published.has(documentId)) await docs(uid).publish({ documentId, locale: TO });
      }
      log(`${uid}: ${stat.created} created${dp ? `, ${stat.published} published` : ''}`);
    }

    if (report.productNamesInArabic) log(`${report.productNamesInArabic} product(s) have no English name yet and keep the Arabic one`);
    if (missing.size) log(`${missing.size} text(s) have no English translation yet and stay in Arabic: add them to src/i18n/en-dictionary.js`);
    return report;
  };
};

module.exports.FROM = FROM;
module.exports.TO = TO;
