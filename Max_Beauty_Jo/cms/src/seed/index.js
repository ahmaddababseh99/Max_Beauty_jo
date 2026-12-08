'use strict';

const D = require('./data');
const adminLayout = require('./admin-layout');

const PUBLIC_READ = ['category', 'brand', 'concern', 'skin-type', 'product-type', 'ingredient', 'product', 'review', 'routine-bundle', 'article', 'page', 'sample', 'governorate'];
const PUBLIC_SINGLE = ['global', 'homepage', 'quiz', 'consult-page', 'learn-page'];
const PUBLIC_CREATE = ['consultation-request', 'newsletter-subscriber'];

async function grant(strapi, roleType, actions) {
  const role = await strapi.db.query('plugin::users-permissions.role').findOne({ where: { type: roleType } });
  if (!role) return;
  const existing = await strapi.db.query('plugin::users-permissions.permission').findMany({ where: { role: role.id } });
  const have = new Set(existing.map((p) => p.action));
  for (const action of actions) {
    if (!have.has(action)) await strapi.db.query('plugin::users-permissions.permission').create({ data: { action, role: role.id } });
  }
}

async function setPermissions(strapi) {
  const actions = [
    ...PUBLIC_READ.flatMap((n) => [`api::${n}.${n}.find`, `api::${n}.${n}.findOne`]),
    ...PUBLIC_SINGLE.map((n) => `api::${n}.${n}.find`),
    ...PUBLIC_CREATE.map((n) => `api::${n}.${n}.create`),
  ];
  await grant(strapi, 'public', actions);
  await grant(strapi, 'authenticated', actions);
}

async function seed(strapi) {
  const log = (m) => strapi.log.info(`[seed] ${m}`);
  const create = (uid, data, published = true) => strapi.documents(uid).create(published ? { data, status: 'published' } : { data });
  const map = async (uid, rows, fn = (r) => r, published = true) => {
    const out = {};
    for (const r of rows) {
      const doc = await create(uid, fn(r), published);
      out[r.slug || r.name || r.code] = doc.documentId;
    }
    return out;
  };

  const concerns = await map('api::concern.concern', D.concerns);
  const skin = await map('api::skin-type.skin-type', D.skinTypes);
  const types = await map('api::product-type.product-type', D.productTypes);
  const ings = {};
  for (const i of D.ingredients) {
    const { conflicts, ...data } = i;
    const doc = await create('api::ingredient.ingredient', { ...data, conflicts_with: conflicts.map((c) => ings[c]) });
    ings[i.slug] = doc.documentId;
  }
  const brands = await map('api::brand.brand', D.brands);
  const cats = {};
  for (const c of D.categories) {
    const top = await create('api::category.category', { name: c.name, slug: c.slug, sort: c.sort, show_in_menu: true });
    cats[c.slug] = top.documentId;
    for (const k of c.children) {
      const doc = await create('api::category.category', { name: k.name, slug: k.slug, sort: k.sort, show_in_menu: true, parent: top.documentId });
      cats[k.slug] = doc.documentId;
    }
  }
  log('taxonomies done');

  const products = await map('api::product.product', D.products, (p) => {
    const { brand, type, concerns: cs, skin_types: st, ingredients: ig, related, categories, ...rest } = p;
    const pt = D.productTypes.find((t) => t.slug === type);
    const sk = rest.all_skin_types ? 'لكل أنواع البشرة' : `للبشرة ${st.map((s) => D.skinTypes.find((x) => x.slug === s).name).join(' و')}`;
    const summary = `${pt.name} من ${D.brands.find((b) => b.slug === brand).name} بيستهدف ${cs.map((c) => D.concerns.find((x) => x.slug === c).short_label).join(' و')}، ومناسب ${sk}.`;
    // the product page lists the ingredients from the relation, so the description is the summary only
    return {
      ...rest,
      description: [summary].map((t) => ({ type: 'paragraph', children: [{ type: 'text', text: t }] })),
      categories: categories.map((c) => cats[c]).filter(Boolean),
      short_description: `${pt.name} من ${D.brands.find((b) => b.slug === brand).name} بيستهدف ${cs.map((c) => D.concerns.find((x) => x.slug === c).short_label).join(' و')}، ومناسب ${sk}.`,
      brand: brands[brand], product_type: types[type], concerns: cs.map((c) => concerns[c]), skin_types: st.map((s) => skin[s]), ingredients: ig.map((x) => ings[x]),
      seo: { meta_title: p.name, meta_description: null },
    };
  });
  for (const p of D.products.filter((x) => x.related.length)) {
    await strapi.documents('api::product.product').update({ documentId: products[p.slug], data: { related_products: p.related.map((s) => products[s]) } });
    await strapi.documents('api::product.product').publish({ documentId: products[p.slug] });
  }
  log(`${Object.keys(products).length} products`);
  const bundles = await map('api::routine-bundle.routine-bundle', D.bundles, (b) => ({ ...b, products: b.products.map((s) => products[s]) }));
  const articles = await map('api::article.article', D.articles);
  await map('api::page.page', D.pages);
  await map('api::sample.sample', D.samples, undefined, false);
  await map('api::coupon.coupon', D.coupons, (c) => ({ ...c, active: true, min_order: 0 }), false);
  const governorates = await map('api::governorate.governorate', D.governorates, (g) => ({ ...g, active: true }), false);
  log('catalog done');

  await create('api::global.global', D.global);
  const rel = { hero_products: products, concerns, products, bundles, brands, articles };
  await create('api::homepage.homepage', {
    ...D.homepage,
    sections: D.homepage.sections.map((s) => {
      const out = { ...s };
      for (const [k, m] of Object.entries(rel)) if (Array.isArray(s[k])) out[k] = s[k].map((x) => m[x]);
      return out;
    }),
  });
  await create('api::quiz.quiz', D.quiz);
  await create('api::consult-page.consult-page', D.consultPage);
  await create('api::learn-page.learn-page', D.learnPage);
  await create('api::store-setting.store-setting', D.storeSettings, false);

  // one example order so the Orders screen isn't empty
  const customer = await create('api::customer.customer', { name: 'سارة', phone: '0791234567' }, false);
  await create('api::order.order', {
    order_number: 'NA-48213', customer: customer.documentId, customer_name: 'سارة', phone: '0791234567',
    // an order has one language, its products and governorate two: link the Arabic ones
    governorate: { set: [{ documentId: governorates['عمّان'], locale: 'ar' }] }, area: 'خلدا', address: 'شارع وصفي التل، بناية 12', order_status: 'delivered',
    items: [
      { product: { set: [{ documentId: products['lrp-uvmune'], locale: 'ar' }] }, product_name: 'واقي شمس أنثيليوس UVMune 400 فلويد SPF50+', unit_price: 22, quantity: 1, subscription_months: 0, line_total: 22 },
      { product: { set: [{ documentId: products['cerave-hydrating'], locale: 'ar' }] }, product_name: 'غسول مرطّب للبشرة العادية والجافة', unit_price: 12, quantity: 1, subscription_months: 0, line_total: 12 },
    ],
    subtotal: 34, coupon_eligible_subtotal: 34, discount: 0, delivery_fee: 2, total: 36,
  }, false);
  log('done');
}

module.exports = async (strapi) => {
  const store = strapi.store({ type: 'plugin', name: 'nadra', key: 'seeded' });
  if (await store.get()) return;
  if (process.env.SEED_DEMO === 'false') return;
  const existing = await strapi.documents('api::product.product').count({ locale: '*' });
  await setPermissions(strapi);
  if (!existing) {
    // the demo content is Arabic: write it as the Arabic locale; the "2026-12-04-english" patch then adds English
    // versions and makes English the default
    const { ensureLocales, setDefaultLocale } = require('../i18n/locales');
    await ensureLocales(strapi);
    await setDefaultLocale(strapi, 'ar');
    await seed(strapi);
  }
  await adminLayout(strapi);
  await store.set({ value: { at: new Date().toISOString() } });
};
