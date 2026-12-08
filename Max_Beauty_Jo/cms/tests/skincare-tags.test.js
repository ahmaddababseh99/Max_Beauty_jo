'use strict';

// node --test tests/   (npm test)
const test = require('node:test');
const assert = require('node:assert/strict');
const { tagSkincare } = require('../src/seed/skincare-tags');

const tag = (name, categories = ['face-creams']) => tagSkincare({ name, categories });

test('only face-care products that can be part of a routine', () => {
  assert.equal(tag('بانادول أقراص', ['supplements']), null);
  assert.equal(tag('روتو قطرات العين الجافة 10 مل', ['eye-care']), null);
  assert.equal(tag('رينيو محلول العدسات اللاصقة 120 مل', ['eye-care']), null);
  assert.equal(tag('ملقط الحواجب من دكتور نيل در-074', ['eye-care']), null);
  assert.equal(tag('بايوت قلم خافي العيوب للبشرة الباهتة 2.5 مل'), null);
  // a tinted sunscreen is still a sunscreen
  assert.equal(tag('أفين فلويد واقي شمس بدرجة حماية 50+ مع كريم أساس', ['sunscreens']).type, 'sunscreen');
});

test('product type: the name first, then the category', () => {
  assert.equal(tag('بيوديرما سينسيبيو جل رغوي منظف لطيف للبشرة 200 مل', ['face-cleansers']).type, 'cleanser');
  assert.equal(tag('نوريفا تريو وايت Xp كريم مضاد للبقع الداكنة 40 مل', ['sunscreens']).type, 'moisturizer');
  assert.equal(tag('إيزيدين فيتال آي كريم محيط العين المضاد للتجاعيد 15 جم', ['eye-care']).type, 'eye');
  assert.equal(tag('نوفاكلير كريم تفتيح العين 15 مل').type, 'eye');
  assert.equal(tag('فيشي ليفت أكتيف فيتامين سي 15% سيروم لبشرة مشرقة', ['face-serums']).type, 'serum');
  assert.equal(tag('تونر سكين 401 بحمض الساليسيليك 200 مل', ['toners']).type, 'toner');
  assert.equal(tag('جلايكوبيل كريم تقشير35 جم').type, 'treatment');
  // masks and scrubs: concerns only, no routine step
  assert.equal(tag('يورياج هيسياك قناع تقشير البشرة وتنقيتها 50 مل', ['face-masks']).type, null);
});

test('concerns from the name', () => {
  assert.deepEqual(tag('يورياج هيسياك 3-ريجول كريم وجه لعلاج حب الشباب 40 مل').concerns, ['acne']);
  assert.deepEqual(tag('سيروم لاروش بوزيه ميلا B3 للتصبغات والبقع الداكنة – 30 مل', ['face-serums']).concerns, ['pigment']);
  assert.ok(tag('فيلورجا تايم-زيرو سيروم تصحيح التجاعيد 15 مل', ['face-serums']).concerns.includes('aging'));
  assert.ok(tag('بيوديرما أتوديرم بلسم الترطيب المكثف 200 مل').concerns.includes('dry'));
  assert.ok(tag('بيوديرما سيكابيو كريم إصلاح الجلد الملطف 40 مل').concerns.includes('sensitive'));
  assert.ok(tag('سيروم وجه د. غوش مع فيتامين سي 50 مل', ['face-serums']).concerns.includes('dull'));
  assert.ok(tag('سيسديرما ريتي ايج جل محيط العين 15 مل', ['eye-care']).concerns.includes('eye'));
  // a pore-tightening toner is not anti-ageing; "مرطب" alone is not the dryness concern
  assert.ok(!tag('لوف ات تونر منقي ومشد للمسام', ['toners']).concerns.includes('aging'));
  assert.ok(!tag('لاروش بوزيه إيفاكلار مات مرطب مضاد للمعان 40 مل').concerns.includes('dry'));
});

test('skin types from the name, or from an acne / sensitivity concern', () => {
  assert.deepEqual(tag('سيتافيل غسول منظف للوجه للبشرة الدهنية 236 مل', ['face-cleansers']).skinTypes, ['oily']);
  assert.deepEqual(tag('سيرافي غسول رغوي للبشرة العادية إلى الدهنية مع حمض الهيالورونيك', ['face-cleansers']).skinTypes.sort(), ['combo', 'normal', 'oily']);
  assert.deepEqual(tag('غسول سكين لاب لعلاج حب الشباب 200 مل', ['face-cleansers']).skinTypes, ['oily', 'combo']);
  assert.ok(tag('سيباميد صابون الزيتون لتنظيف البشرة الحساسة والجافة 150 جم', ['face-cleansers']).skinTypes.includes('sensitive'));
  assert.equal(tag('كريم مرطب لجميع أنواع البشرة 50 مل').allSkin, true);
  // "مات" only as a word: "علامات" is not a matte product
  assert.ok(!tag('كريم إزالة علامات التمدد 50 مل').skinTypes.includes('oily'));
});

test('fragrance free', () => {
  assert.equal(tag('كريم مرطب خالي من العطور 50 مل').fragranceFree, true);
  assert.equal(tag('كريم مرطب 50 مل').fragranceFree, false);
});

test('eye words only as whole words', () => {
  // "للعينية" (a typo of العناية in a product name) is not an eye product
  const normaderm = tag('فيشي نورماديرم فيتوسوليوشن دوبل كير للعينية اليومية بالبشرة الدهنية وحب الشباب مزود بحمض الساليسيليك 50 مل', ['face-creams']);
  assert.notEqual(normaderm.type, 'eye');
  assert.ok(!normaderm.concerns.includes('eye'));
  assert.equal(tag('كريم للعين 15 مل', ['face-creams']).type, 'eye');
  assert.ok(tag('سيروم محيط العين 15 مل', ['face-serums']).concerns.includes('eye'));
});
