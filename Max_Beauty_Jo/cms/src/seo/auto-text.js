'use strict';

// Meta title + description written for each product, brand and category (owner's request 2026-12-07: "choose the
// best meta title and description for products and add them there"). Built from the item's own data: name, brand,
// product type, skin concerns, skin types, category; then the store facts (authentic, delivery time, cash on delivery).
// Rules: the title keeps the name first (the template adds " · MaxBeautyjo"), up to TITLE_MAX characters when it can;
// the description is 120–160 characters, ends on a whole sentence, and is never cut mid-word. Never "free" / "مجاني",
// "video", the pharmacy or "آمن للحامل"; no price or claim the data doesn't hold.

const { brandTitleAr, BRAND_AR } = require('../seed/seo-content');

const TITLE_MAX = 55; // + " · MaxBeautyjo" ≈ 69
const DESC_MAX = 160;
const DESC_MIN = 120;

const clean = (s) => (s == null ? '' : String(s).replace(/\s+/g, ' ').trim());
/** For comparing words: no Arabic diacritics / tatweel, one alef, ة = ه, lower case. */
const fold = (s) => clean(s).normalize('NFKC').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').toLowerCase();
const has = (hay, needle) => !!clean(needle) && fold(hay).includes(fold(needle));
const uniq = (a) => [...new Set(a.map(clean).filter(Boolean))];

/** The first text of `options` that fits in `max` characters, else the last one. */
const firstFit = (options, max) => {
  const list = options.map(clean).filter(Boolean);
  return list.find((o) => o.length <= max) ?? list[list.length - 1] ?? '';
};

/**
 * The richest lead sentence with the richest store sentence that fit together in DESC_MAX (the lead keeps its detail
 * first: it is what makes the text this product's own), then extra sentences while it is under DESC_MIN.
 */
function compose(leads, facts, extras) {
  const L = leads.map(clean).filter(Boolean);
  const F = facts.map(clean).filter(Boolean);
  let out = '';
  for (const lead of L) {
    const f = F.find((x) => `${lead} ${x}`.length <= DESC_MAX);
    if (f) { out = `${lead} ${f}`; break; }
    if (lead.length <= DESC_MAX) { out = out || lead; }
  }
  if (!out) out = L[L.length - 1] || '';
  for (const e of extras.map(clean).filter(Boolean)) {
    if (out.length >= DESC_MIN) break;
    if (`${out} ${e}`.length <= DESC_MAX) out = `${out} ${e}`;
  }
  return out;
}

// ───────────── Arabic ─────────────

/** "لـ" before a word: "ال…" becomes "لل…" (للجفاف), otherwise "لـ". */
const lam = (w) => (w.startsWith('ال') ? `لل${w.slice(2)}` : `لـ${w}`);
const listAr = (items) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join('، ')} و${items[items.length - 1]}`);

function skinAr(p) {
  const s = uniq((p.skinTypes || []).map((x) => x.name));
  if (p.allSkin || s.length >= 5) return 'كل أنواع البشرة';
  if (s.length === 4) return 'أغلب أنواع البشرة';
  if (!s.length) return '';
  return `البشرة ${s.map((x) => (x.startsWith('ال') ? x : `ال${x}`)).join(' و')}`;
}

function productAr(p, ctx) {
  const name = clean(p.name);
  const brand = clean(p.brand?.name);
  const by = brand && !has(name, brand) ? ` من ${brand}` : '';
  const cat = clean(p.category?.name);
  // the product type, unless the name already says it ("سيروم …: سيروم …")
  const type = has(name, p.type?.name) ? '' : clean(p.type?.name);
  const concerns = uniq((p.concerns || []).map((c) => c.short_label || c.name)).slice(0, 2);
  const skin = skinAr(p);
  const forC = (list) => (list.length ? ` ${lam(list[0])}${list[1] ? `، و${list[1]}` : ''}` : '');

  const title = firstFit([`${name}${by} في الأردن`, `${name}${by}`, `${name} في الأردن`, name], TITLE_MAX);

  const leads = [];
  if (type) {
    const tail = concerns.length || !cat || has(cat, type) ? '' : ` ضمن ${cat}`;
    leads.push(
      `${name}${by}: ${type}${forC(concerns)}${tail}${skin ? `، بيناسب ${skin}` : ''}.`,
      `${name}${by}: ${type}${forC(concerns.slice(0, 1))}${tail}${skin ? `، بيناسب ${skin}` : ''}.`,
      `${name}${by}: ${type}${forC(concerns.slice(0, 1))}${tail}.`,
      `${name}${by}: ${type}${forC(concerns.slice(0, 1))}.`,
      `${name}: ${type}${forC(concerns.slice(0, 1))}.`,
    );
  } else if (concerns.length) {
    leads.push(
      `${name}${by}${cat ? ` ضمن ${cat}` : ''}، بيستهدف ${listAr(concerns)}${skin ? ` وبيناسب ${skin}` : ''}.`,
      `${name}${by}${cat ? ` ضمن ${cat}` : ''}، بيستهدف ${concerns[0]}.`,
      `${name}${by}، بيستهدف ${concerns[0]}.`,
    );
  }
  leads.push(
    `تسوّق ${name}${by} أونلاين من ${ctx.site}${cat ? ` ضمن ${cat}` : ''}.`,
    `تسوّق ${name}${by} أونلاين من ${ctx.site}.`,
    `${name}${by}.`,
    `${name}.`,
  );
  const d = ctx.delivery ? ` ${ctx.delivery}` : '';
  const facts = [
    `منتج أصلي بتوصيل لكل محافظات الأردن${d} والدفع عند الاستلام.`,
    `منتج أصلي، توصيل داخل الأردن${d} والدفع عند الاستلام.`,
    `توصيل داخل الأردن${d} والدفع عند الاستلام.`,
    'توصيل داخل الأردن والدفع عند الاستلام.',
  ];
  const extras = [brand ? `تسوّق كل منتجات ${brand} من ${ctx.site}.` : '', `اطلبه أونلاين من ${ctx.site}.`];
  return { title, description: compose(leads, facts, extras) };
}

function brandAr(b, ctx) {
  const name = clean(b.name);
  const ar = BRAND_AR[b.slug];
  const title = firstFit([ar ? brandTitleAr(name, ar) : '', `منتجات ${name} الأصلية في الأردن`, `منتجات ${name} في الأردن`, name], TITLE_MAX);
  const cats = uniq(b.topCategories || []).slice(0, 3);
  const d = ctx.delivery ? ` ${ctx.delivery}` : '';
  // with the name in Arabic letters too when known ("سيرافي CeraVe"): people search both ways
  const leads = [];
  for (const n of ar ? [`${ar} ${name}`, name] : [name]) {
    leads.push(
      cats.length ? `تسوّق منتجات ${n} الأصلية أونلاين من ${ctx.site}: ${listAr(cats)}.` : '',
      cats.length > 1 ? `تسوّق منتجات ${n} الأصلية أونلاين من ${ctx.site}: ${listAr(cats.slice(0, 2))}.` : '',
    );
  }
  leads.push(`تسوّق منتجات ${ar ? `${ar} ${name}` : name} الأصلية أونلاين من ${ctx.site}.`, `تسوّق منتجات ${name} الأصلية أونلاين من ${ctx.site}.`);
  const facts = [`توصيل لكل محافظات الأردن${d} والدفع عند الاستلام.`, `توصيل داخل الأردن${d} والدفع عند الاستلام.`, 'توصيل داخل الأردن والدفع عند الاستلام.'];
  return { title, description: compose(leads, facts, [`كل منتج أصلي ومع تاريخ الصلاحية واضح قبل ما تطلب.`]) };
}

function categoryAr(c, ctx) {
  const name = clean(c.name);
  const parent = clean(c.parent?.name);
  // two sub-categories with the same name (under different parents) get the parent in the title
  const title = firstFit(c.sameName && parent ? [`${name} - ${parent}`, name] : [`${name} أونلاين في الأردن`, `${name} في الأردن`, name], TITLE_MAX);
  const brands = uniq(c.topBrands || []).slice(0, 3);
  const kids = uniq(c.children || []).slice(0, 4);
  const where = parent ? ` ضمن ${parent}` : (kids.length ? `: ${listAr(kids)}` : '');
  const d = ctx.delivery ? ` ${ctx.delivery}` : '';
  const leads = [
    ...[3, 2, 1].filter((n) => n <= brands.length).map((n) => `تسوّق ${name} أونلاين من ${ctx.site}${where}، من ماركات أصلية مثل ${listAr(brands.slice(0, n))}.`),
    `تسوّق ${name} أونلاين من ${ctx.site}${where}.`,
    `تسوّق ${name} أونلاين من ${ctx.site}.`,
  ];
  const facts = [`توصيل لكل محافظات الأردن${d} والدفع عند الاستلام.`, `توصيل داخل الأردن${d} والدفع عند الاستلام.`, 'توصيل داخل الأردن والدفع عند الاستلام.'];
  return { title, description: compose(leads, facts, ['منتجات أصلية مع تاريخ الصلاحية واضح قبل ما تطلب.']) };
}

// ───────────── English ─────────────

const lower = (s) => clean(s).toLowerCase();
/** A category name inside an English sentence: lower case ("from our baby skin care range"). */
const inSentence = (s) => lower(s);
const article = (w) => (/^[aeiou]/i.test(w) ? `an ${w}` : `a ${w}`);
const listEn = (items) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

function skinEn(p) {
  const s = uniq((p.skinTypes || []).map((x) => lower(x.name)));
  if (p.allSkin || s.length >= 5) return 'all skin types';
  if (s.length === 4) return 'most skin types';
  if (!s.length) return '';
  return `${listEn(s)} skin`;
}

function productEn(p, ctx) {
  const name = clean(p.name);
  const brand = clean(p.brand?.name);
  const missing = brand && !has(name, brand);
  const by = missing ? ` by ${brand}` : '';
  const full = missing ? `${brand} ${name}` : name;
  const cat = inSentence(p.category?.name);
  const type = has(name, p.type?.name) ? '' : lower(p.type?.name);
  const concerns = uniq((p.concerns || []).map((c) => lower(c.short_label || c.name))).slice(0, 2);
  const skin = skinEn(p);

  const title = firstFit([`${full} in Jordan`, full, name], TITLE_MAX);

  const leads = [];
  if (type) {
    // "a sunscreen from our sunscreens range" says nothing new: the range only when it differs from the type
    const range = cat && !has(cat, type) ? ` from our ${cat} range` : '';
    const what = concerns.length ? ` for ${listEn(concerns)}` : range;
    const what1 = concerns.length ? ` for ${concerns[0]}` : range;
    leads.push(
      `${name}${by}: ${article(type)}${what}${skin ? `, suited to ${skin}` : ''}.`,
      `${name}${by}: ${article(type)}${what1}${skin ? `, suited to ${skin}` : ''}.`,
      `${name}${by}: ${article(type)}${what1}.`,
      `${name}: ${article(type)}${what1}.`,
    );
  } else if (concerns.length) {
    leads.push(
      `${name}${by}${cat ? ` from our ${cat} range` : ''}, targeting ${listEn(concerns)}${skin ? `, suited to ${skin}` : ''}.`,
      `${name}${by}${cat ? ` from our ${cat} range` : ''}, targeting ${concerns[0]}.`,
      `${name}${by}, targeting ${concerns[0]}.`,
    );
  }
  leads.push(
    `Shop ${name}${by} online at ${ctx.site}${cat ? `, in ${cat}` : ''}.`,
    `Shop ${name}${by} online at ${ctx.site}.`,
    `${name}${by}.`,
    `${name}.`,
  );
  const d = ctx.delivery ? ` ${ctx.delivery}` : '';
  const facts = [
    `Authentic product, delivered across Jordan${d} with cash on delivery.`,
    `Authentic product, delivery across Jordan${d}, cash on delivery.`,
    `Delivery across Jordan${d}, cash on delivery.`,
    'Delivery across Jordan, cash on delivery.',
  ];
  const extras = [brand ? `Shop all ${brand} products at ${ctx.site}.` : '', `Order online at ${ctx.site}.`];
  return { title, description: compose(leads, facts, extras) };
}

function brandEn(b, ctx) {
  const name = clean(b.name);
  const title = firstFit([`Authentic ${name} products in Jordan`, `${name} products in Jordan`, name], TITLE_MAX);
  const cats = uniq((b.topCategories || []).map(inSentence)).slice(0, 3);
  const d = ctx.delivery ? ` ${ctx.delivery}` : '';
  const leads = [
    cats.length ? `Shop authentic ${name} products online at ${ctx.site}: ${listEn(cats)}.` : '',
    cats.length > 1 ? `Shop authentic ${name} products online at ${ctx.site}: ${listEn(cats.slice(0, 2))}.` : '',
    `Shop authentic ${name} products online at ${ctx.site}.`,
  ];
  const facts = [`Delivered across Jordan${d}, cash on delivery.`, 'Delivery across Jordan, cash on delivery.'];
  return { title, description: compose(leads, facts, ['Every product is authentic, with its expiry date shown before you order.']) };
}

function categoryEn(c, ctx) {
  const name = clean(c.name);
  const parent = clean(c.parent?.name);
  const title = firstFit(c.sameName && parent ? [`${name} - ${parent}`, name] : [`${name} online in Jordan`, `${name} in Jordan`, name], TITLE_MAX);
  const brands = uniq(c.topBrands || []).slice(0, 3);
  const kids = uniq((c.children || []).map(inSentence)).slice(0, 4);
  const low = inSentence(name);
  const where = parent ? `, part of ${inSentence(parent)}` : (kids.length ? `: ${listEn(kids)}` : '');
  const d = ctx.delivery ? ` ${ctx.delivery}` : '';
  const leads = [
    ...[3, 2, 1].filter((n) => n <= brands.length).map((n) => `Shop ${low} online at ${ctx.site}${where}, from authentic brands like ${listEn(brands.slice(0, n))}.`),
    `Shop ${low} online at ${ctx.site}${where}.`,
    `Shop ${low} online at ${ctx.site}.`,
  ];
  const facts = [`Delivered across Jordan${d}, cash on delivery.`, 'Delivery across Jordan, cash on delivery.'];
  return { title, description: compose(leads, facts, ['Authentic products with the expiry date shown before you order.']) };
}

const BUILDERS = {
  'api::product.product': { ar: productAr, en: productEn },
  'api::brand.brand': { ar: brandAr, en: brandEn },
  'api::category.category': { ar: categoryAr, en: categoryEn },
};

/**
 * { title, description } for an item in a language. `item` is the plain view built in auto-fill.js:
 * product { name, brand, type, concerns, skinTypes, allSkin, category: { name, parent } },
 * brand { slug, name, topCategories }, category { name, parent, children, topBrands }.
 * `ctx`: { site, delivery } from Global and Store settings.
 */
function metaFor(uid, locale, item, ctx) {
  const b = BUILDERS[uid];
  if (!b) return null;
  return (locale === 'en' ? b.en : b.ar)(item, ctx);
}

module.exports = { metaFor, TITLE_MAX, DESC_MAX, DESC_MIN, UIDS: Object.keys(BUILDERS) };
