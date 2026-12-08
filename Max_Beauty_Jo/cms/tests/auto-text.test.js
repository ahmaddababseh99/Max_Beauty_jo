'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { metaFor, TITLE_MAX, DESC_MAX } = require('../src/seo/auto-text');
const { changes } = require('../src/seo/auto-fill');

const P = 'api::product.product';
const AR = { site: 'MaxBeautyjo', delivery: 'خلال 24–48 ساعة' };
const EN = { site: 'MaxBeautyjo', delivery: 'within 24–48 hours' };
const BANNED = /مجان|free|فيديو|video|صيدل|pharmac|آمن للحامل/i;

const skincare = {
  name: 'أس في آر سيكافيت كريم 40مل', brand: { name: 'SVR' }, type: { name: 'مرطّب' },
  concerns: [{ name: 'حساسية واحمرار', short_label: 'التهيّج والاحمرار' }], skinTypes: [{ name: 'حساسة' }],
  category: { name: 'كريمات الوجه', parent: { name: 'العناية بالبشرة' } },
};

test('a skincare product: name, brand, type, concern and skin type in Arabic, with the store facts', () => {
  const m = metaFor(P, 'ar', skincare, AR);
  assert.equal(m.title, 'أس في آر سيكافيت كريم 40مل من SVR في الأردن');
  assert.match(m.description, /^أس في آر سيكافيت كريم 40مل من SVR: مرطّب للتهيّج والاحمرار، بيناسب البشرة الحساسة\. /);
  assert.match(m.description, /الدفع عند الاستلام\.$/);
  assert.ok(m.description.length <= DESC_MAX && m.description.length >= 120, m.description.length);
});

test('the same product in English', () => {
  const m = metaFor(P, 'en', { ...skincare, name: 'SVR Cicavit Cream 40ml', type: { name: 'Moisturizer' }, concerns: [{ short_label: 'irritation and redness' }], skinTypes: [{ name: 'Sensitive' }], category: { name: 'Face Creams' } }, EN);
  assert.equal(m.title, 'SVR Cicavit Cream 40ml in Jordan');
  assert.match(m.description, /^SVR Cicavit Cream 40ml: a moisturizer for irritation and redness, suited to sensitive skin\. Delivery across Jordan within 24–48 hours, cash on delivery\.$/);
});

test('the type is not repeated when the name already says it (diacritics ignored)', () => {
  const ar = metaFor(P, 'ar', { ...skincare, name: 'لوف إت سيروم تضييق المسام', type: { name: 'سيروم' } }, AR);
  assert.ok(!/: سيروم/.test(ar.description), ar.description);
  assert.match(ar.description, /بيستهدف التهيّج والاحمرار/);
  const ar2 = metaFor(P, 'ar', { ...skincare, name: 'كريم مرطب للوجه', type: { name: 'مرطّب' }, concerns: [] }, AR);
  assert.ok(!/: مرطّب/.test(ar2.description), ar2.description);
  const en = metaFor(P, 'en', { name: 'Luv It Brightening Serum', type: { name: 'Serum' }, concerns: [{ short_label: 'Dullness' }], category: { name: 'Face Serums' } }, EN);
  assert.ok(!/: a serum/.test(en.description), en.description);
});

test('a product with only a name, brand and category still gets a full description; English categories in lower case', () => {
  const ar = metaFor(P, 'ar', { name: 'بيبي لايف حفاض رقم 5 عدد 36', brand: { name: 'Baby Life' }, category: { name: 'حفاضات الأطفال' } }, AR);
  assert.match(ar.description, /^تسوّق بيبي لايف حفاض رقم 5 عدد 36 من Baby Life أونلاين من MaxBeautyjo ضمن حفاضات الأطفال\./);
  assert.ok(ar.description.length >= 120 && ar.description.length <= DESC_MAX, ar.description);
  const en = metaFor(P, 'en', { name: 'Baby Life Size 5 Diapers', brand: { name: 'Baby Life' }, category: { name: 'Baby Diapers' } }, EN);
  assert.match(en.description, /in baby diapers\./);
});

test('"لـ" joins correctly and two concerns read as a list', () => {
  const m = metaFor(P, 'ar', { ...skincare, concerns: [{ short_label: 'الجفاف' }, { short_label: 'البهتان' }] }, AR);
  assert.match(m.description, /مرطّب للجفاف، والبهتان/);
});

test('limits: long names keep the name as the title; descriptions never pass 160 or end mid-word', () => {
  const long = 'أوبتيمال بيبي كير لهاية اورثودونتك باللون الأزرق/الوردي/الأرجواني/الأبيض لعمر 6 سنوات فما فوق مع غطاء';
  const m = metaFor(P, 'ar', { name: long, brand: { name: 'Optimal' }, category: { name: 'مستلزمات الأطفال' } }, AR);
  assert.equal(m.title, long);
  assert.ok(m.description.length <= DESC_MAX && /\.$/.test(m.description), m.description);
  const short = metaFor(P, 'ar', { name: 'صابون', brand: { name: 'X' } }, AR);
  assert.ok(short.title.length <= TITLE_MAX);
});

test('the generator never adds banned words (only a product name may hold them)', () => {
  for (const [locale, ctx] of [['ar', AR], ['en', EN]]) {
    for (const item of [skincare, { name: 'X', brand: { name: 'Y' } }, { name: 'X' }]) {
      const m = metaFor(P, locale, item, ctx);
      assert.ok(!BANNED.test(m.title) && !BANNED.test(m.description), `${m.title} | ${m.description}`);
    }
  }
});

test('brands and categories', () => {
  const b = metaFor('api::brand.brand', 'ar', { slug: 'cerave', name: 'CeraVe', topCategories: ['كريمات الوجه', 'غسولات الوجه'] }, AR);
  assert.equal(b.title, 'منتجات سيرافي CeraVe الأصلية في الأردن');
  assert.match(b.description, /سيرافي CeraVe/);
  const be = metaFor('api::brand.brand', 'en', { slug: 'cerave', name: 'CeraVe', topCategories: ['Face Creams'] }, EN);
  assert.match(be.description, /: face creams\./);
  const c = metaFor('api::category.category', 'ar', { name: 'واقيات الشمس', parent: { name: 'العناية بالبشرة' }, topBrands: ['La Roche-Posay', 'Vichy'] }, AR);
  assert.equal(c.title, 'واقيات الشمس أونلاين في الأردن');
  assert.match(c.description, /ضمن العناية بالبشرة، من ماركات أصلية مثل La Roche-Posay وVichy\./);
  const same = metaFor('api::category.category', 'ar', { name: 'مرطبات بعد التعرض للشمس', parent: { name: 'العناية بالجسم' }, sameName: true }, AR);
  assert.equal(same.title, 'مرطبات بعد التعرض للشمس - العناية بالجسم');
  for (const m of [b, be, c, same]) assert.ok(m.description.length <= DESC_MAX, m.description);
});

test('only empty fields are filled; an automatic text follows the item; a typed one stays', () => {
  const meta = { title: 'جديد', description: 'وصف جديد' };
  assert.deepEqual(changes({ meta_title: '', meta_description: null }, meta, null), { meta_title: 'جديد', meta_description: 'وصف جديد' });
  assert.deepEqual(changes({ meta_title: 'كتبه المالك', meta_description: 'قديم تلقائي' }, meta, { title: 'قديم', description: 'قديم تلقائي' }), { meta_description: 'وصف جديد' });
  assert.deepEqual(changes({ meta_title: 'جديد', meta_description: 'وصف جديد' }, meta, null), {});
  assert.deepEqual(changes(null, meta, null), {});
});

test('the category is left out when it only repeats the type', () => {
  const en = metaFor(P, 'en', { name: 'Cetaphil Light Gel SPF50', type: { name: 'Sunscreen' }, skinTypes: [{ name: 'Oily' }], category: { name: 'Sunscreens' } }, EN);
  assert.match(en.description, /^Cetaphil Light Gel SPF50 by .*|^Cetaphil Light Gel SPF50: a sunscreen, suited to oily skin\./);
  assert.ok(!/sunscreens range/.test(en.description), en.description);
});
