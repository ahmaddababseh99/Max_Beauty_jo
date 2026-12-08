'use strict';

// Rules that link a face-care product to the skin quiz's vocabulary (product type, concerns, skin types, fragrance
// free) from its Arabic name and its categories. Used by scripts/tag-skincare.js (owner's request 2026-12-06: "connect
// the products with the quiz"). Pure, no Strapi; tested in tests/skincare-tags.test.js.
//
// The name decides first (the sifsaf categories are noisy: "العناية بالعين" also holds eye drops and lens solution);
// the category is the fallback for the product type. Nothing here claims pregnancy safety, and prices are never touched.

/** categories whose products can be part of a face routine */
const FACE = new Set(['face-serums', 'face-creams', 'face-cleansers', 'sunscreens', 'toners', 'eye-care', 'skin-care', 'face-masks', 'face-scrubs', 'after-sun-face']);

/** never a routine product: tools, eye drops, lens care, make-up removers for lashes, wipes, towels… */
const NOT_ROUTINE = /قطرة|قطرات|نقط|عدسات|العدسات|ملقط|منشفة|فرشاة|إسفنج|اسفنج|مناديل|كمادات|رموش|حواجب|ماسكارا|كحل|أحمر شفاه|بودرة وجه|محلول العدسات|محلول ملحي|lens|drops|tweezer|towel|brush|wipes|mascara|lash|أقراص|حبوب فموية/i;
/** make-up; a tinted sunscreen ("واقي شمس مع كريم أساس") still counts as a sunscreen */
const MAKEUP = /كونسيلر|خافي العيوب|كريم أساس|فاونديشن|concealer|foundation/i;
const SUN = /واقي|spf|حماية من الشمس/i;
/** masks and scrubs: linked to concerns, but no routine step */
const NO_STEP = /ماسك|قناع|mask|سكراب|scrub|مقشر للوجه|لاصقات|لصقات|patch/i;

const has = (re, s) => re.test(s);

// ── product type: the first rule that matches the name, else the category ──
const TYPE_BY_NAME = [
  ['sunscreen', /واقي|واقٍ|حماية من الشمس|عامل حماية|spf|sunscreen|sun ?block|أنثيليوس|anthelios|فوتوبروتكتور|fotoprotector|بيرغاسول|bergasol/i],
  // the Arabic eye words must end there: "للعين" is not "للعينية" (a typo of العناية in one name) nor "العينة" (a sample)
  ['eye', /(?:محيط العين|محيط العيون|تحت العين|حول العين|كريم (ال)?عين|كريم (ال)?عيون|للعين|للعيون|العيون|العينين|العين)(?![\u0621-\u064A])|eye|contour/i],
  ['cleanser', /غسول|منظف|منظّف|ميسيلار|ميسيلر|micellar|cleans|wash|رغوة|رغوي|foam|مزيل مكياج|مزيل المكياج|صابون/i],
  ['toner', /تونر|toner|لوشن منعش|tonique/i],
  ['mist', /بخاخ|رذاذ|ماء حراري|مياه حرارية|المياه الحرارية|الماء الحراري|thermal water|mist|spray/i],
  ['treatment', /موضعي|spot|لعلاج حب الشباب|علاج حب الشباب|تقشير|peel|aha|bha|حمض الجليكوليك|حمض الساليسيليك|أزيلايك|أزيليك|azelaic/i],
  ['serum', /سيروم|سيرم|serum|أمبول|أمبولة|امبولات|أمبولات|ampoule|زيت|concentrate|مركّز|مركز/i],
  ['moisturizer', /كريم|كريمة|مرطب|مرطّب|جل|جيل|بلسم|لوشن|إيمولشن|ايمولشن|فلويد|سائل|cream|gel|balm|lotion|emulsion|fluid|moistur/i],
];
const TYPE_BY_CATEGORY = [
  ['sunscreen', 'sunscreens'], ['cleanser', 'face-cleansers'], ['toner', 'toners'], ['serum', 'face-serums'],
  ['moisturizer', 'face-creams'], ['eye', 'eye-care'], ['moisturizer', 'after-sun-face'],
];

// ── concerns: every rule that matches the name ──
const CONCERNS = [
  ['acne', /حب الشباب|حبوب|الرؤوس السوداء|رؤوس سوداء|البثور|بثور|الشوائب|شوائب|العيوب|عيوب البشرة|المسام|مسام|منقي|منقّي|تنقية|acne|blemish|imperfection|pore|purif|effaclar|إيفاكلار|ايفاكلار|افاكلار|سيبيونكس|sebionex|سيبيوم|sebium|كلينانس|cleanance|نورماديرم|normaderm|هيسياك|hyseac|سيبوجارد|sebogard|كيراكنيل|keracnyl|سيبوديان|sebodiane|ديرموبيوريفاير|dermopure|ساليسيليك|salicylic|bha/i],
  ['pigment', /تصبغ|تصبّغ|التصبغات|بقع|البقع|كلف|الكلف|تفتيح|مفتح|توحيد لون|لون البشرة|اسمرار|pigment|dark spot|spot|melasma|ميلا|mela|بيغمنت|بيجمنت|ديبيجمنت|وايت|white|whitening|bright|تبييض|أربوتين|اربوتين|arbutin|أزيلايك|أزيليك|azelaic|ترانيكساميك|tranexamic|كوجيك|kojic/i],
  ['aging', /تجاعيد|التجاعيد|الشيخوخة|شيخوخة|الخطوط|خطوط|(^|\s)(ل|و)?شدّ?(\s|$)|مشدود|ليفت|lift|firm|anti-?age|anti-?aging|wrinkle|ريتينول|ريتينال|retinol|retinal|كولاجين|collagen|ببتيد|peptide|q10|كيو 10|إيلاستين|elastin|ريتي ?ا?يج|ريتيج|reti-?age|تجديد شباب|شباب البشرة|تايم-فيلر|time-filler|فيلر|filler|مجدد|repair age/i],
  ['dry', /جفاف|الجفاف|جافة|الجافة|جاف|ترطيب مكثف|الترطيب المكثف|ترطيب عميق|ترطيب فائق|هيدرا|hydra|hydrat|هيالورونيك|هيالورون|hyaluron|أتوديرم|atoderm|ليبيكار|lipikar|زيراكالم|xeracalm|هيدرانس|hydrance|سيرامايد|ceramide|يوريا(?!ج)|urea|مغذي|مغذّي|nutri|بلسم|balm|إكزيما|اكزيما|eczema|قشور|تقشر/i],
  ['sensitive', /حساس|حساسة|الحساسة|احمرار|الاحمرار|تهيج|التهيج|مهدئ|مهدّئ|تهدئة|sensitive|sensibio|سينسيبيو|toleriane|توليريان|زيراكالم|xeracalm|باريديرم|bariederm|سيكا|cica|soothing|calm|روزاسيا|rosacea|ريدليس|redless|anti-?red|بانثينول|panthenol|شوفان|oat/i],
  ['dull', /نضارة|النضارة|إشراق|اشراق|مشرق|إشراقة|بهتان|باهتة|توهج|glow|radian|eclat|éclat|إيكلين|إيكلا|lumin|vitamin ?c|فيتامين ?سي|فيتامين c|vit ?c|سيفيتال/i],
  ['eye', /(?:محيط العين|محيط العيون|تحت العين|حول العين|العينين|العين|العيون)(?![\u0621-\u064A])|هالات|الهالات|انتفاخ|الانتفاخ|eye|contour|dark circle|puff/i],
];

// ── skin types written in the name ──
const ALL_SKIN = /لجميع أنواع البشرة|لكل أنواع البشرة|جميع أنواع البشرة|كل أنواع البشرة|all skin/i;
const SKIN = [
  ['oily', /دهني|الدهنية|دهنية|oily|greasy|(^|\s)(مات|مطفي)(\s|$)|matt|غير اللامع|مضاد للمعان|للتحكم في الزيوت|التحكم بالزيوت|إفراز الزيوت|افراز الزيوت|oil control|sebum/i],
  ['combo', /مختلط|المختلطة|مختلطة|combination|combo|العادية إلى الدهنية|العادية الى الدهنية|normal to oily/i],
  ['dry', /البشرة الجافة|للبشرة الجافة|بشرة جافة|الجافة جدا|الجافة جداً|dry skin|very dry|dry to/i],
  ['normal', /العادية|عادية|normal/i],
  ['sensitive', /الحساسة|حساسة|sensitive|حساس/i],
];
// with no skin type in the name, the main concern hints at one
const SKIN_FROM_CONCERN = { acne: ['oily', 'combo'], sensitive: ['sensitive'] };

const FRAGRANCE_FREE = /بدون عطر|خال(ي|ٍ)? من العطور|خالي من العطر|بدون عطور|fragrance[- ]free|sans parfum|unscented|perfume[- ]free/i;

/**
 * @param {{ name: string, categories: string[] }} p
 * @returns {null | { type: string|null, concerns: string[], skinTypes: string[], allSkin: boolean, fragranceFree: boolean }}
 *   null when the product isn't a face-care product that can be part of a routine.
 */
function tagSkincare({ name, categories }) {
  const n = String(name || '').replace(/\s+/g, ' ').trim();
  if (!n || !categories.some((c) => FACE.has(c)) || has(NOT_ROUTINE, n) || (has(MAKEUP, n) && !has(SUN, n))) return null;

  let type = null;
  if (!has(NO_STEP, n)) {
    type = (TYPE_BY_NAME.find(([, re]) => has(re, n)) || [null])[0];
    if (!type) type = (TYPE_BY_CATEGORY.find(([, c]) => categories.includes(c)) || [null])[0];
  }
  // "eye-care" products that aren't eye creams by name were already dropped by NOT_ROUTINE (drops, lens care…)

  const concerns = CONCERNS.filter(([, re]) => has(re, n)).map(([k]) => k);
  if (type === 'eye' && !concerns.includes('eye')) concerns.push('eye');

  const allSkin = has(ALL_SKIN, n);
  let skinTypes = allSkin ? [] : SKIN.filter(([, re]) => has(re, n)).map(([k]) => k);
  // "العادية إلى الدهنية": normal, combination and oily
  if (/العادية (إلى|الى) الدهنية|normal to oily/i.test(n)) skinTypes = [...new Set([...skinTypes, 'normal', 'combo', 'oily'])];
  if (!allSkin && !skinTypes.length) {
    for (const c of concerns) for (const k of SKIN_FROM_CONCERN[c] || []) if (!skinTypes.includes(k)) skinTypes.push(k);
  }

  return { type, concerns, skinTypes, allSkin, fragranceFree: has(FRAGRANCE_FREE, n) };
}

module.exports = { tagSkincare, FACE };
