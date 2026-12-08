'use strict';
// Starting content: everything the approved storefront demo shows. After the first run, edit it all from the admin panel.

const ICON = {
  acne: '<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="10" r="1.3"/><circle cx="14.6" cy="13.8" r="1.3"/><circle cx="13.5" cy="8.4" r=".7"/>',
  pigment: '<circle cx="12" cy="12" r="8.5"/><path d="M8 9.5c1-1 2.5-.8 3 .2s-.4 2-1.6 2-2-1.3-1.4-2.2zM13.5 13.5c1-.6 2.3-.2 2.4.8s-1 1.7-2 1.3-1.2-1.6-.4-2.1z"/>',
  aging: '<circle cx="12" cy="12" r="8.5"/><path d="M7.5 9.5c1.5-.8 3-.8 4.5 0M12 9.5c1.5-.8 3-.8 4.5 0M8 15c2.5 1.5 5.5 1.5 8 0"/>',
  dry: '<path d="M12 3.5s6 6.4 6 10.6a6 6 0 0 1-12 0C6 9.9 12 3.5 12 3.5z"/><path d="M10 12l1.5 2-1 2"/>',
  sensitive: '<circle cx="12" cy="12" r="8.5"/><path d="M7 11c1.2-1.2 2.4-1.2 3.6 0s2.4 1.2 3.6 0 2.4-1.2 3.6 0M7 14.5c1.2-1.2 2.4-1.2 3.6 0s2.4 1.2 3.6 0 2.4-1.2 3.6 0"/>',
  dull: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  eye: '<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/>',
  baby: '<circle cx="12" cy="9" r="5"/><path d="M6 21c1-3.5 3.3-5 6-5s5 1.5 6 5"/>',
};

// one line under each concern card on the homepage (owner can edit in Strapi → Concerns)
const CONCERN_DESCRIPTIONS = {
  acne: 'منظفات وعلاجات بتنظّف المسام وبتهدّي الحبوب.',
  pigment: 'سيرومات وواقيات بتوحّد لون البشرة وبتخفف البقع.',
  aging: 'ريتينول وببتيدات بتقلل الخطوط وبتشد البشرة.',
  dry: 'مرطبات غنية بترجّع الرطوبة وبتقوّي حاجز البشرة.',
  sensitive: 'تركيبات لطيفة بتهدّي الاحمرار والتهيّج.',
  dull: 'فيتامين C ومقشرات لطيفة بترجّع النضارة.',
  eye: 'كريمات عين بتخفف الهالات والانتفاخ.',
};

const concerns = [
  ['acne', 'حبوب ورؤوس سوداء', 'الحبوب والرؤوس السوداء'],
  ['pigment', 'تصبغات وكلف', 'التصبغات والكلف'],
  ['aging', 'تجاعيد وخطوط دقيقة', 'الخطوط الدقيقة والتجاعيد'],
  ['dry', 'جفاف وقشور', 'الجفاف'],
  ['sensitive', 'حساسية واحمرار', 'التهيّج والاحمرار'],
  ['dull', 'بهتان وفقدان النضارة', 'البهتان'],
  ['eye', 'هالات وانتفاخ العين', 'الهالات حول العين'],
].map(([slug, name, short_label], i) => ({ slug, name, short_label, description: CONCERN_DESCRIPTIONS[slug], icon_svg: ICON[slug], sort: i }));

const skinTypes = [['oily', 'دهنية'], ['combo', 'مختلطة'], ['dry', 'جافة'], ['normal', 'عادية'], ['sensitive', 'حساسة']].map(([slug, name], i) => ({ slug, name, sort: i }));

const productTypes = [
  ['cleanser', 'غسول', 'جل رغوي', 'بلّل الوجه، دلّك كمية صغيرة لمدة 30 إلى 60 ثانية، واشطفه بماء فاتر.'],
  ['toner', 'تونر', 'سائل مائي', 'بعد الغسول، وزّعه بقطنة على الوجه مساءً. ابدأ مرتين أو ثلاث بالأسبوع.'],
  ['serum', 'سيروم', 'سائل خفيف', 'بعد الغسول، 3 إلى 4 نقاط على الوجه والرقبة قبل المرطّب.'],
  ['treatment', 'علاج موضعي', 'كريم جل', 'طبقة رقيقة على المناطق المتأثرة بعد الغسول. إذا بشرتك حساسة ابدأ يوم بعد يوم.'],
  ['moisturizer', 'مرطّب', 'كريمي', 'بعد السيروم، كمية بحجم حبة البازيلاء على الوجه والرقبة.'],
  ['sunscreen', 'واقي شمس', 'فلويد خفيف', 'آخر خطوة الصبح، كمية كافية للوجه والرقبة، وجدّده كل ساعتين إذا كنت بالشمس.'],
  ['eye', 'كريم عيون', 'كريم خفيف', 'كمية صغيرة جداً حول العين، بالطرق الخفيف بإصبع البنصر.'],
  ['mist', 'بخاخ', 'رذاذ مائي', 'رشّه على بعد 20 سم وقت ما بدك، واتركه يجف أو نشّفه بلطف.'],
].map(([slug, name, texture, how_to_use], i) => ({ slug, name, texture, how_to_use, sort: i }));

// order matters: an ingredient's conflicts must already exist
// Display order (menu, dictionary), as in the approved demo. The list below is in creation order instead:
// an ingredient's conflicts must already exist when it is created.
const INGREDIENT_ORDER = ['niacinamide', 'retinol', 'vitc', 'hyaluronic', 'aha', 'bha', 'ceramides', 'azelaic', 'panthenol', 'zinc', 'thiamidol'];
const ingredients = [
  ['niacinamide', 'نياسيناميد', 'Niacinamide (B3)', 'بيخفّف إفراز الدهون، بيصغّر مظهر المسام وبيوحّد اللون.', 'الدهنية، الحبوب، التصبغات', 'ما في تعارض مهم، وبيتماشى مع أغلب المكوّنات.', 'آمن عادةً', true, []],
  ['vitc', 'فيتامين C', 'Vitamin C', 'مضاد أكسدة بيعطي نضارة وبيخفّف التصبغات مع الوقت.', 'البهتان، التصبغات', 'الريتينول والأحماض بنفس الخطوة، والأفضل استخدامه الصبح.', 'آمن عادةً', true, []],
  ['hyaluronic', 'حمض الهيالورونيك', 'Hyaluronic Acid', 'بيسحب الماء للبشرة وبيعطيها ترطيب وامتلاء.', 'كل أنواع البشرة، خصوصاً الجافة', 'ما في.', 'آمن', true, []],
  ['aha', 'أحماض AHA', 'AHA / Glycolic', 'أحماض بتقشّر سطح البشرة بلطف وبتنعّم الملمس.', 'البهتان، آثار الحبوب، الملمس', 'الريتينول وفيتامين C بنفس الوقت، وما بتنحط على بشرة متهيّجة.', 'استشيري الطبيب', true, ['vitc']],
  ['bha', 'حمض الساليسيليك', 'BHA / Salicylic', 'بيدخل المسام وبينظّفها من الداخل.', 'الحبوب، الرؤوس السوداء', 'الريتينول بنفس الليلة للبشرة الحساسة.', 'استشيري الطبيب', true, []],
  ['ceramides', 'سيراميدات', 'Ceramides', 'دهون طبيعية بالبشرة بترمّم الحاجز الواقي وبتمنع فقدان الرطوبة.', 'الجافة، الحساسة', 'ما في.', 'آمن', true, []],
  ['azelaic', 'حمض الأزيليك', 'Azelaic Acid', 'بيخفّف الاحمرار والتصبغات والحبوب بلطف.', 'التصبغات، الاحمرار، الحبوب', 'ما في تعارض مهم.', 'يُعتبر خياراً مناسباً غالباً', true, []],
  ['panthenol', 'بانثينول', 'Panthenol (B5)', 'مهدّئ ومرمّم للبشرة المتهيّجة.', 'الحساسة، بعد الإجراءات التجميلية', 'ما في.', 'آمن', false, []],
  ['zinc', 'زنك', 'Zinc', 'بيهدّي البشرة وبيساعد بضبط الدهون.', 'الدهنية، الحبوب', 'ما في.', 'آمن عادةً', false, []],
  ['thiamidol', 'ثياميدول', 'Thiamidol', 'مكوّن حديث بيستهدف إنتاج الصبغة المسؤولة عن البقع الداكنة.', 'التصبغات، الكلف', 'ما في تعارض مهم.', 'استشيري الطبيب', false, []],
  ['retinol', 'ريتينول', 'Retinol', 'مشتق فيتامين A، بيسرّع تجدّد البشرة وبيخفّف الخطوط الدقيقة.', 'التجاعيد، الملمس غير المتساوي', 'الأحماض المقشّرة وفيتامين C بنفس الخطوة. ابدأ مرتين بالأسبوع ليلاً، وواقي الشمس إلزامي.', 'يُتجنّب', true, ['aha', 'bha', 'vitc']],
].map(([slug, name, name_en, what_it_does, good_for, avoid_with, pregnancy_note, show_in_menu, conflicts]) => ({ slug, name, name_en, what_it_does, good_for, avoid_with, pregnancy_note, show_in_menu, conflicts, sort: INGREDIENT_ORDER.indexOf(slug) }));

const brands = [
  ['La Roche-Posay', 'la-roche-posay', 'فرنسا'], ['CeraVe', 'cerave', 'الولايات المتحدة'], ['Bioderma', 'bioderma', 'فرنسا'], ['Vichy', 'vichy', 'فرنسا'],
  ['Avène', 'avene', 'فرنسا'], ['ISDIN', 'isdin', 'إسبانيا'], ['Sesderma', 'sesderma', 'إسبانيا'], ['The Ordinary', 'the-ordinary', 'كندا'],
  ['Eucerin', 'eucerin', 'ألمانيا'], ['Uriage', 'uriage', 'فرنسا'], ['SVR', 'svr', 'فرنسا'],
].map(([name, slug, origin_country], i) => ({ name, slug, origin_country, sort: i }));

// slug, brand, name, name_en, type, concerns, skin, ingredients, price, old, rating, reviews, today, preg, fragrance-free, size, shape, body, label, time, men
const RAW = [
  ['lrp-effaclar-gel', 'la-roche-posay', 'غسول إيفاكلار الرغوي المنقّي', 'Effaclar Foaming Gel', 'cleanser', 'acne', 'oily combo', 'zinc', 14.5, 0, 4.7, 312, 1, 1, 0, '200 مل', 'pump', '#ffffff', '#2a6db3', 'both', 1],
  ['lrp-effaclar-duo', 'la-roche-posay', 'إيفاكلار دو+ إم لعلاج الحبوب', 'Effaclar Duo+M', 'treatment', 'acne', 'oily combo', 'niacinamide bha', 19.9, 22, 4.6, 241, 1, 0, 0, '40 مل', 'tube', '#ffffff', '#2a6db3', 'both', 0],
  ['lrp-uvmune', 'la-roche-posay', 'واقي شمس أنثيليوس UVMune 400 فلويد SPF50+', 'Anthelios UVMune 400', 'sunscreen', 'pigment aging', 'all', '', 22, 0, 4.8, 506, 1, 1, 0, '50 مل', 'bottle', '#ffffff', '#ec8a2b', 'am', 1],
  ['lrp-cicaplast', 'la-roche-posay', 'بلسم سيكابلاست B5+ المرمّم', 'Cicaplast Baume B5+', 'moisturizer', 'sensitive dry', 'sensitive dry', 'panthenol', 10.5, 0, 4.8, 420, 1, 1, 1, '40 مل', 'tube', '#ffffff', '#2a6db3', 'both', 0],
  ['cerave-hydrating', 'cerave', 'غسول مرطّب للبشرة العادية والجافة', 'Hydrating Cleanser', 'cleanser', 'dry sensitive', 'dry normal sensitive', 'ceramides hyaluronic', 12, 0, 4.7, 389, 1, 1, 1, '236 مل', 'pump', '#ffffff', '#1f5fa8', 'both', 1],
  ['cerave-sa', 'cerave', 'غسول SA المنعّم بحمض الساليسيليك', 'SA Smoothing Cleanser', 'cleanser', 'acne dull', 'oily combo normal', 'bha ceramides', 13, 0, 4.5, 198, 0, 0, 1, '236 مل', 'pump', '#ffffff', '#1f5fa8', 'both', 0],
  ['cerave-cream', 'cerave', 'كريم مرطّب بالسيراميدات', 'Moisturising Cream', 'moisturizer', 'dry sensitive', 'dry normal sensitive', 'ceramides hyaluronic', 16, 18, 4.8, 645, 1, 1, 1, '340 غم', 'jar', '#ffffff', '#1f5fa8', 'both', 1],
  ['cerave-pm', 'cerave', 'لوشن الوجه الليلي PM', 'PM Facial Lotion', 'moisturizer', 'acne dry', 'oily combo normal', 'niacinamide ceramides hyaluronic', 15, 0, 4.6, 300, 1, 1, 1, '52 مل', 'pump', '#ffffff', '#1f5fa8', 'pm', 1],
  ['bioderma-h2o', 'bioderma', 'ماء ميسيلار سينسيبيو H2O', 'Sensibio H2O', 'cleanser', 'sensitive', 'sensitive all', '', 15, 0, 4.8, 702, 1, 1, 1, '500 مل', 'bottle', '#fbe4ea', '#d6728c', 'both', 0],
  ['bioderma-sebium', 'bioderma', 'سيبيوم جلوبال للبشرة المعرّضة للحبوب', 'Sebium Global', 'treatment', 'acne', 'oily combo', 'aha bha', 17.5, 0, 4.4, 121, 0, 0, 0, '30 مل', 'tube', '#e9f4e3', '#4f9a3f', 'pm', 0],
  ['vichy-m89', 'vichy', 'مينيرال 89 مقوّي البشرة بالهيالورونيك', 'Mineral 89 Booster', 'serum', 'dry dull', 'all', 'hyaluronic', 24, 28, 4.7, 455, 1, 1, 1, '50 مل', 'dropper', '#eef3f7', '#2c5d7a', 'both', 0],
  ['vichy-retinol', 'vichy', 'سيروم ليفت أكتيف ريتينول سبيشاليست', 'Liftactiv Retinol', 'serum', 'aging', 'normal combo dry', 'retinol', 32, 0, 4.5, 133, 0, 0, 0, '30 مل', 'dropper', '#f3efe9', '#7a5a2c', 'pm', 0],
  ['avene-cicalfate', 'avene', 'كريم سيكالفات+ المرمّم', 'Cicalfate+ Cream', 'moisturizer', 'sensitive', 'sensitive all', '', 11, 0, 4.7, 288, 1, 1, 1, '40 مل', 'tube', '#ffffff', '#e57b3c', 'both', 0],
  ['avene-water', 'avene', 'بخاخ مياه أفين الحرارية', 'Thermal Spring Water', 'mist', 'sensitive', 'all', '', 9, 0, 4.6, 377, 1, 1, 1, '300 مل', 'spray', '#ffffff', '#e57b3c', 'both', 1],
  ['isdin-fusion', 'isdin', 'واقي شمس فيوجن ووتر ماجيك SPF50', 'Fusion Water Magic', 'sunscreen', 'acne pigment', 'oily combo all', '', 21, 0, 4.8, 534, 1, 1, 0, '50 مل', 'bottle', '#e7f3f8', '#1d8fb8', 'am', 1],
  ['isdin-flavoc', 'isdin', 'أمبولات فلافو-سي ألتراجليكان', 'Flavo-C Ultraglican', 'serum', 'aging dull', 'all', 'vitc hyaluronic', 29, 34, 4.6, 166, 0, 1, 0, '10 × 2 مل', 'dropper', '#fdf1dc', '#c9861a', 'am', 0],
  ['sesderma-cvit', 'sesderma', 'سيروم سي-فيت الليبوزومي', 'C-Vit Liposomal Serum', 'serum', 'dull pigment', 'all', 'vitc', 26, 0, 4.5, 210, 1, 1, 0, '30 مل', 'dropper', '#fff4e2', '#e8962a', 'am', 0],
  ['sesderma-azelac', 'sesderma', 'سيروم أزيلاك RU لتوحيد اللون', 'Azelac RU Serum', 'serum', 'pigment acne', 'all', 'azelaic niacinamide', 28, 0, 4.4, 98, 0, 1, 0, '30 مل', 'dropper', '#ffffff', '#9b3d6b', 'both', 0],
  ['to-niacinamide', 'the-ordinary', 'نياسيناميد 10% + زنك 1%', 'Niacinamide 10% + Zinc', 'serum', 'acne pigment', 'oily combo normal', 'niacinamide zinc', 9, 0, 4.4, 820, 1, 1, 1, '30 مل', 'dropper', '#f4f4f2', '#232323', 'both', 1],
  ['to-glycolic', 'the-ordinary', 'تونر حمض الجليكوليك 7%', 'Glycolic Acid 7% Toner', 'toner', 'dull pigment', 'normal combo oily', 'aha', 12, 0, 4.5, 540, 1, 0, 1, '240 مل', 'bottle', '#f4f4f2', '#232323', 'pm', 0],
  ['to-ha', 'the-ordinary', 'حمض الهيالورونيك 2% + B5', 'Hyaluronic Acid 2% + B5', 'serum', 'dry', 'all', 'hyaluronic panthenol', 9.5, 0, 4.5, 610, 1, 1, 1, '30 مل', 'dropper', '#f4f4f2', '#232323', 'both', 0],
  ['eucerin-antipigment', 'eucerin', 'سيروم أنتي-بيجمنت المزدوج', 'Anti-Pigment Dual Serum', 'serum', 'pigment', 'all', 'thiamidol hyaluronic', 35, 39, 4.6, 187, 0, 0, 0, '30 مل', 'dropper', '#ffffff', '#c8102e', 'both', 0],
  ['eucerin-eye', 'eucerin', 'كريم العين هيالورون-فيلر', 'Hyaluron-Filler Eye', 'eye', 'eye aging', 'all', 'hyaluronic', 25, 0, 4.5, 143, 0, 1, 1, '15 مل', 'tube', '#ffffff', '#c8102e', 'both', 0],
  ['uriage-cica', 'uriage', 'كريم باريديرم سيكا', 'Bariederm Cica-Cream', 'moisturizer', 'sensitive dry', 'sensitive dry', 'zinc', 12.5, 0, 4.6, 176, 1, 1, 1, '40 مل', 'tube', '#eaf2fa', '#3d7fc1', 'both', 0],
  ['svr-sebiaclear', 'svr', 'جل سيبياكلير أكتيف', 'Sebiaclear Active Gel', 'treatment', 'acne', 'oily combo', 'niacinamide aha', 15.5, 0, 4.3, 89, 0, 0, 1, '40 مل', 'tube', '#eef6ea', '#2f8f5b', 'pm', 1],
];
const sp = (s) => (s ? s.split(' ') : []);
// a few products start low or sold out so the "آخر القطع" alert can be seen
const QTY = { 'lrp-cicaplast': 2, 'to-ha': 3, 'vichy-retinol': 1, 'svr-sebiaclear': 0 };
// hand-picked related products (any product can be linked to any other from the admin)
const REL = {
  'lrp-effaclar-gel': ['lrp-effaclar-duo', 'to-niacinamide', 'isdin-fusion'],
  'lrp-effaclar-duo': ['lrp-effaclar-gel', 'cerave-pm', 'isdin-fusion'],
  'lrp-uvmune': ['sesderma-cvit', 'eucerin-antipigment', 'cerave-hydrating'],
  'cerave-cream': ['cerave-hydrating', 'to-ha', 'lrp-cicaplast'],
};
const TCAT = { cleanser: 'face-cleansers', toner: 'toners', serum: 'face-serums', treatment: 'face-creams', moisturizer: 'face-creams', sunscreen: 'sunscreens', eye: 'eye-care', mist: 'toners' };
const products = RAW.map((r, i) => {
  const skin = sp(r[6]);
  return {
    slug: r[0], brand: r[1], name: r[2], name_en: r[3], type: r[4], concerns: sp(r[5]),
    skin_types: skin.filter((s) => s !== 'all'), all_skin_types: skin.includes('all'), ingredients: sp(r[7]),
    price: r[9] || r[8], discount_percent: r[9] ? Math.round((1 - r[8] / r[9]) * 100) : 0, sales_count: r[11],
    quantity: QTY[r[0]] ?? 10,
    related: REL[r[0]] || null, categories: [TCAT[r[4]]],
    pregnancy_safe: !!r[13], fragrance_free: !!r[14], size: r[15], bottle_shape: r[16], body_color: r[17], label_color: r[18],
    usage_time: r[19], for_men: !!r[20], featured: i < 8, sort: i,
    expiry_date: `20${28 + (i % 2)}-${String(((i * 5) % 12) + 1).padStart(2, '0')}-01`,
  };
});

const CATS = [
  ['mother-baby', 'العناية بالام والطفل', [['baby-supplies', 'مستلزمات الأطفال'], ['mother-care', 'العناية بالأم'], ['baby-food', 'غذاء الأطفال'], ['baby-diapers', 'حفاضات الأطفال'], ['baby-skin', 'العناية ببشرة الطفل'], ['baby-milk', 'حليب الأطفال'], ['baby-devices', 'اجهزة الاطفال']]],
  ['supplements', 'المكملات الغذائية', [['sweeteners', 'محليات'], ['minerals', 'معادن'], ['proteins', 'بروتينات'], ['ha-collagen', 'حمض الهيالورونيك والكولاجين'], ['omega', 'أوميغا'], ['herbal', 'مستخلصات عشبية']]],
  ['skin-care', 'العناية بالبشرة', [['face-serums', 'سيرومات الوجه'], ['lip-care', 'العناية بالشفاه'], ['face-masks', 'ماسك الوجه'], ['face-scrubs', 'سكراب الوجه'], ['makeup', 'مكياج'], ['eye-care', 'العناية بالعين'], ['toners', 'تونر'], ['after-sun-face', 'مرطبات بعد التعرض للشمس'], ['sunscreens', 'واقيات الشمس'], ['face-creams', 'كريمات الوجه'], ['face-cleansers', 'غسولات الوجه']]],
  ['body-care', 'العناية بالجسم', [['tanning-oils', 'زيوت التسمير'], ['nail-care', 'العناية بالأظافر'], ['body-sunscreen', 'واقيات شمس للجسم'], ['after-sun-body', 'مرطبات بعد التعرض للشمس'], ['body-moisturizers', 'مرطبات الجسم'], ['body-whitening', 'كريمات تبييض الجسم'], ['body-scrubs', 'سكراب الجسم'], ['medical-wash', 'غسول طبي'], ['scar-creams', 'كريمات الندب'], ['treatment-creams', 'الكريمات العلاجية'], ['foot-care', 'العناية بالقدم'], ['hand-care', 'العناية باليدين'], ['muscle-relief', 'مرخيات العضل']]],
  ['hair-care', 'العناية بالشعر', [['hair-creams', 'كريمات الشعر'], ['shampoo', 'شامبو الشعر'], ['conditioner', 'بلسم الشعر'], ['hair-vitamins', 'فيتامينات الشعر'], ['lice', 'منتجات علاج القمل'], ['styling-tools', 'أدوات تصفيف الشعر'], ['styling', 'تصفيف الشعر'], ['hair-masks', 'ماسك الشعر'], ['hair-oils', 'زيوت الشعر'], ['hair-serum', 'سيروم الشعر']]],
  ['personal-care', 'العناية الشخصية', [['feminine', 'العناية النسائية'], ['hot-water-bottle', 'قربة ماء'], ['insecticides', 'مبيدات حشرية'], ['adult-diapers', 'حفاضات كبار السن'], ['nasal', 'المحاليل الأنفية'], ['dental', 'العناية بالأسنان'], ['hygiene', 'النظافة الشخصية'], ['deodorants', 'مزيلات العرق']]],
  ['medical', 'مستلزمات طبية', [['medical-consumables', 'مستهلكات طبية'], ['braces', 'مشدات'], ['medical-devices', 'أجهزة طبية']]],
];
const categories = CATS.map(([slug, name, children], i) => ({ slug, name, sort: i, children: children.map(([s, n], j) => ({ slug: s, name: n, sort: j })) }));

// products without a hand-picked list start with 3 related products for the same concern; all of it is editable in the admin
products.forEach((p) => {
  if (p.related) return;
  p.related = products.filter((x) => x.slug !== p.slug && x.type !== p.type && x.concerns.some((c) => p.concerns.includes(c)))
    .sort((a, b) => b.sales_count - a.sales_count).slice(0, 3).map((x) => x.slug);
});

const REV = [
  ['رنا ع.', 'مختلطة', 5, 'صار عندي روتين ثابت بفضله. البشرة أنعم بعد أسبوعين، والطلب وصل بسرعة.'],
  ['ليث م.', 'دهنية', 4, 'ممتاز للإفرازات، بس بدّه صبر شوي لتبيّن النتيجة.'],
  ['دانة ح.', 'حساسة', 5, 'ما عمل لي أي تهيّج، وهاد أهم إشي إلي.'],
  ['سلمى ك.', 'جافة', 4, 'القوام خفيف وبيمتص بسرعة. كنت بتمنى العبوة تكون أكبر.'],
  ['يزن ر.', 'عادية', 5, 'أصلي ومختوم، وتاريخ الانتهاء بعيد ومكتوب قبل ما أطلب.'],
  ['نور ب.', 'مختلطة', 5, 'المختصة على الواتساب ساعدتني أختار، والنتيجة حلوة.'],
];
const reviews = [];
products.forEach((p, i) => [0, 1, 2].forEach((k) => {
  const [author_name, skin_type, rating, text] = REV[(i + k * 2) % REV.length];
  reviews.push({ product: p.slug, author_name, skin_type, rating, text, verified: true });
}));

const bundles = [
  ['oily-acne', 'روتين البشرة الدهنية والحبوب', 'بينظّف المسام، بيخفّف الإفرازات، وبيحمي من غير ما يسدّ.', ['lrp-effaclar-gel', 'to-niacinamide', 'cerave-pm', 'isdin-fusion']],
  ['pigmentation', 'روتين التصبغات والكلف', 'فيتامين C بالصبح، علاج التصبغات بالليل، وحماية عالية من الشمس.', ['cerave-hydrating', 'sesderma-cvit', 'eucerin-antipigment', 'lrp-uvmune']],
  ['dry-skin', 'روتين البشرة الجافة', 'ترطيب على طبقات وترميم لحاجز البشرة.', ['cerave-hydrating', 'to-ha', 'cerave-cream', 'lrp-uvmune']],
  ['sensitive-skin', 'روتين البشرة الحساسة', 'تركيبات لطيفة ومهدّئة، أغلبها خالي من العطور.', ['bioderma-h2o', 'avene-water', 'avene-cicalfate', 'lrp-uvmune']]
].map(([slug, title, description, items], i) => ({ slug, title, description, products: items, discount_percent: 12, sort: i }));

const para = (paragraphs) => paragraphs.map((t) => ({ type: 'paragraph', children: [{ type: 'text', text: t }] }));
const articles = [
  ['know-your-skin-type', 'كيف تعرف نوع بشرتك بخمس دقائق', 'أساسيات', 4, ICON.dry, ['اغسل وجهك بغسول لطيف ونشّفه، وما تحط أي منتج. استنى ساعة وبعدين راقب: إذا كل الوجه بيلمع فبشرتك دهنية، وإذا اللمعة بالجبين والأنف بس فهي مختلطة.', 'إذا حسيت بشد أو شفت قشور خفيفة فبشرتك جافة، وإذا كانت مرتاحة بدون لمعة ولا شد فهي عادية. والبشرة الحساسة ممكن تكون من أي نوع، بس بتحمر أو بتحرق بسرعة مع المنتجات الجديدة.', 'نوع البشرة ممكن يتغير مع الفصول والعمر، فأعد الاختبار كل كم شهر. وإذا بدك ترتيب كامل، جرّب اختبار البشرة عنا.']],
  ['routine-order', 'ترتيب الروتين: شو بيجي قبل شو؟', 'روتين', 3, ICON.dull, ['القاعدة البسيطة: من الأخف للأثقل. الغسول أولاً، بعده التونر إذا بتستخدمه، بعده السيروم، وبعده المرطّب.', 'الصبح بيخلص الروتين دايماً بواقي الشمس. بالليل مكان العلاجات القوية مثل الريتينول والأحماض، وبعدها مرطّب.', 'ما تجمع كل المكوّنات القوية بنفس الليلة. سلتنا بتنبّهك تلقائياً إذا في منتجين ما بيتماشوا مع بعض.']],
  ['sunscreen-in-jordan', 'واقي الشمس بالأردن: مش بس بالصيف', 'حماية', 3, ICON.dull, ['الأشعة فوق البنفسجية موجودة طول السنة، حتى بالأيام الغائمة، وهي سبب أساسي للتصبغات والتجاعيد المبكرة.', 'اختار SPF50 بقوام بيناسب بشرتك: الفلويد الخفيف للدهنية، والكريمي للجافة. وكمية الوجه والرقبة تقريباً ملعقة صغيرة.', 'إذا بتعالج تصبغات أو بتستخدم ريتينول أو أحماض، فواقي الشمس مش اختياري، لأنه من غيره العلاج ما بيعطي نتيجة.']],
  ['pregnancy-skincare', 'الحمل والعناية بالبشرة: شو بتكمّلي وشو بتوقفي', 'حمل ورضاعة', 5, ICON.baby, ['أغلب الروتين الأساسي بيضل مثل ما هو: غسول لطيف، مرطّب، وواقي شمس. والكلف بيزيد بالحمل، فالحماية من الشمس صارت أهم.', 'الريتينول ومشتقات فيتامين A بيُنصح بإيقافها. وبعض الأحماض والمكوّنات الأخرى الأفضل تسألي فيها طبيبك قبل ما تكمّلي.', 'اختبار البشرة بموقعنا بيسألك إذا كنتِ حامل أو مرضعة وبيستبعد المكوّنات اللي بيُنصح بتجنبها، بس دايماً القرار الأخير لطبيبك.']],
].map(([slug, title, tag, read_minutes, icon_svg, paragraphs], i) => ({ slug, title, tag, read_minutes, icon_svg, excerpt: paragraphs[0], body: para(paragraphs), sort: i }));

const pages = [
  ['delivery', 'التوصيل والرسوم', ['بنوصّل كل أيام الأسبوع، الجمعة كمان، لكل محافظات المملكة، والتوصيل خلال 24 إلى 48 ساعة من تأكيد الطلب.', 'رسوم التوصيل حسب المحافظة، وبتبين بصفحة إتمام الطلب أول ما تختار محافظتك. الرسوم ثابتة وما بيشملها أي كود خصم.']],
  ['authenticity', 'ضمان الأصالة', ['كل منتجاتنا من الوكلاء الرسميين بالأردن ومسجّلة حسب الأصول.', 'تاريخ الانتهاء مكتوب على صفحة كل منتج قبل ما تطلب، وإذا وصلك منتج تاريخه أقرب من المكتوب بنبدّله فوراً.']],
  ['privacy', 'الخصوصية', ['بنستخدم بياناتك بس لتوصيل طلبك وخدمتك، وما بنشاركها مع أي جهة تسويقية.', 'بتقدر تطلب حذف بياناتك وقت ما بدك برسالة على الواتساب.']],
].map(([slug, title, paragraphs], i) => ({ slug, title, body: para(paragraphs), show_in_footer: true, sort: i }));

const samples = ['عينة واقي شمس', 'عينة سيروم هيالورونيك', 'عينة غسول لطيف', 'عينة كريم عيون'].map((name, i) => ({ name, active: true, sort: i }));
const coupons = [
  { code: 'NADRA10', label: 'خصم أول طلب', percent: 10 },
  { code: 'ROUTINE10', label: 'خصم الروتين الكامل', percent: 10 },
  { code: 'BUNDLE12', label: 'خصم الباقات الجاهزة', percent: 12 },
];
// Governorates: delivery fee per governorate (JD). Edit them in Strapi → Governorates.
const governorates = [['عمّان', 2], ['الزرقاء', 3], ['البلقاء', 3], ['مادبا', 3], ['إربد', 3.5], ['جرش', 3.5], ['عجلون', 3.5], ['المفرق', 3.5], ['الكرك', 4], ['الطفيلة', 4.5], ['معان', 4.5], ['العقبة', 5]]
  .map(([name, delivery_fee], i) => ({ name, delivery_fee, sort: i }));

const L = (label, url, highlight = false) => ({ label, url, highlight });
const global = {
  site_name: 'MaxBeautyjo', site_name_en: 'MaxBeautyjo', search_placeholder: 'ابحث عن منتج، ماركة، مكوّن أو مشكلة…',
  announcements: [{ text: 'توصيل كل يوم، حتى الجمعة', icon: 'truck' }, { text: 'التوصيل خلال 24–48 ساعة لكل المحافظات', icon: null }, { text: 'منتجات أصلية من الوكلاء الرسميين', icon: 'shield' }],
  navigation: [
    // "تسوّق الآن": the categories menu (always first in the row); "تسوّق لبشرتك" is hidden (owner's request 2026-12-05)
    { label: 'تسوّق لبشرتك', kind: 'skin_mega', url: null, highlight: false, visible: false },
    { label: 'تسوّق الآن', kind: 'categories_mega', url: null, highlight: false, visible: true },
    { label: 'اختبار البشرة', kind: 'link', url: '/skin-quiz', highlight: true, visible: true },
    { label: 'روتينات جاهزة', kind: 'link', url: '/routines', highlight: false, visible: true },
    { label: 'الماركات', kind: 'brands_mega', url: '/brands', highlight: false, visible: true },
    { label: 'العروض', kind: 'link', url: '/offers', highlight: false, visible: true },
    { label: 'تعلّم', kind: 'link', url: '/learn', highlight: false, visible: true },
    { label: 'استشارة بشرة', kind: 'link', url: '/consultation', highlight: false, visible: true },
  ],
  // "تسوّق لبشرتك": the concern / product type / ingredient columns are built automatically from those collections
  // (headings below); mega_menu holds only the extra columns.
  mega_concerns_title: 'حسب المشكلة', mega_types_title: 'حسب المنتج', mega_ingredients_title: 'حسب المكوّن',
  mega_menu: [
    { title: 'احتياجات خاصة', links: [L('البشرة الحساسة', '/shop?skin=sensitive'), L('عناية الرجال', '/shop?men=1'), L('روتينات جاهزة', '/routines'), L('العروض', '/offers'), L('كل المنتجات', '/shop')] },
  ],
  mega_promo_title: 'مش عارف من وين تبدأ؟', mega_promo_text: '6 أسئلة وبنرتبلك روتين صباحي ومسائي.', mega_promo_cta: L('ابدأ اختبار البشرة', '/skin-quiz'),
  footer_text: 'عناية بشرة مفهومة: روتين مبني على نوع بشرتك ومشكلتها، من ماركات أصلية، بيوصلك كل يوم بالأسبوع.',
  footer_columns: [
    { title: 'تسوّق', links: [L('كل المنتجات', '/shop'), L('روتينات جاهزة', '/routines'), L('الماركات', '/brands'), L('العروض', '/offers'), L('عناية الرجال', '/shop?men=1')] },
    { title: 'مساعدة', links: [L('اختبار البشرة', '/skin-quiz'), L('استشارة بشرة', '/consultation'), L('قاموس المكوّنات', '/learn'), L('تتبّع طلبي', '/track-order')] },
  ],
  footer_policies_title: 'السياسات',
  copyright: '© 2026 MaxBeautyjo · عمّان، الأردن', demo_note: 'نسخة تجريبية للعرض: الأسعار والمراجعات والصور توضيحية.',
  whatsapp_number: '0790000000', whatsapp_hours: 'كل يوم من 9 الصبح لـ 11 بالليل',
  seo: { meta_title: 'MaxBeautyjo · عناية البشرة', meta_description: 'روتين عناية بالبشرة مبني على نوع بشرتك، من ماركات أصلية، وتوصيل كل يوم بالأردن.' },
};

const homepage = {
  sections: [
    { __component: 'home.hero', title: 'روتين بيناسب بشرتك، مش بس منتجات على رف', subtitle: 'جاوب على 6 أسئلة، وبنرتبلك روتين صباحي ومسائي من ماركات أصلية، وبيوصلك كل يوم بالأسبوع.',
      primary_cta: L('ابدأ اختبار البشرة', '/skin-quiz'), secondary_cta: L('تسوّق كل المنتجات', '/shop'),
      trust_points: [{ icon: 'shield', title: 'أصلي من الوكلاء الرسميين' }, { icon: 'cal', title: 'تاريخ الانتهاء مكتوب قبل ما تطلب' }, { icon: 'truck', title: 'توصيل 7 أيام بالأسبوع' }, { icon: 'chat', title: 'استشارة مع مختص' }],
      hero_products: ['lrp-uvmune', 'vichy-m89', 'cerave-cream'], badge_title: 'التوصيل خلال 24–48 ساعة', badge_text: 'لكل محافظات المملكة' },
    { __component: 'home.concern-grid', title: 'شو مشكلة بشرتك؟', subtitle: 'ابدأ من المشكلة، وإحنا بنجيبلك المنتجات اللي بتعالجها.', link: L('مش متأكد؟ جرّب الاختبار', '/skin-quiz'), concerns: [] },
    { __component: 'home.product-rail', title: 'الأكثر طلباً هالأسبوع', subtitle: 'أكثر المنتجات اللي رجعولها زباينّا مرة ثانية.', source: 'best_sellers', limit: 8, products: [] },
    { __component: 'home.features', title: 'ليش تطلب من MaxBeautyjo؟', subtitle: 'الأشياء الصغيرة اللي بتفرق لما تشتري عناية بشرة أونلاين.', items: [
      { icon: 'cal', title: 'تاريخ الانتهاء واضح', text: 'تاريخ الانتهاء الفعلي مكتوب على كل منتج قبل ما تطلب.' },
      { icon: 'alert', title: 'فاحص تعارض المكوّنات', text: 'إذا حطيت ريتينول وأحماض بنفس السلة، بننبّهك وبنقلك كيف تستخدمهم.' },
      { icon: 'truck', title: 'خدمة التوصيل', text: 'خدمة توصيل سريعة لكل المحافظات' }] },
    { __component: 'home.bundles', title: 'روتينات جاهزة', subtitle: 'كل روتين مرتب خطوة بخطوة، وبخصم 12%.', link: L('كل الروتينات', '/routines'), bundles: ['oily-acne', 'pigmentation', 'dry-skin'], limit: 3 },
    { __component: 'home.brands-strip', title: 'ماركات بتثق فيها', subtitle: 'أشهر الماركات بصيدليات الأردن، من وكلائها الرسميين. اختار القسم وشوف ماركاته.', show_tabs: true, link: L('كل الماركات', '/brands'), brands: [] },
    { __component: 'home.articles', title: 'تعلّم عن بشرتك', subtitle: 'مقالات قصيرة بالعربي، من غير تعقيد.', link: L('قاموس المكوّنات', '/learn'), articles: ['know-your-skin-type', 'routine-order', 'sunscreen-in-jordan'], limit: 3 },
    { __component: 'home.newsletter', title: 'خصم 10% على أول طلب', text: 'اشترك بنشرتنا وبيوصلك كود الخصم، ونصايح عناية كل أسبوعين.', placeholder: 'بريدك الإلكتروني', button: 'اشترك', success_title: 'أهلاً فيك معنا', success_text: 'كود خصمك على أول طلب: NADRA10' },
  ],
  seo: { meta_title: 'MaxBeautyjo · عناية البشرة', meta_description: 'اختبار بشرة سريع وروتين مفصّل عليك.' },
};

const O = (value, label, subtitle) => ({ value, label, subtitle: subtitle || null });
const quiz = {
  title: 'اختبار البشرة', result_title: 'روتينك جاهز', routine_discount_percent: 10,
  disclaimer: 'الاقتراحات عامة ومش بديل عن استشارة طبيب الجلدية.',
  questions: [
    { key: 'skin', title: 'شو نوع بشرتك؟', hint: 'إذا مش متأكد: بعد ما تغسل وجهك بساعة، كيف بتحس فيها؟', options: [O('oily', 'دهنية', 'بتلمع بكل الوجه'), O('combo', 'مختلطة', 'بتلمع بالجبين والأنف بس'), O('dry', 'جافة', 'بتشد وأحياناً بتقشّر'), O('normal', 'عادية', 'مرتاحة، لا لمعة ولا شد'), O('sensitive', 'حساسة', 'بتحمر أو بتحرق بسهولة')] },
    { key: 'concern', title: 'شو أكثر إشي بدك تعالجه؟', hint: null, options: concerns.map((c) => O(c.slug, c.name)) },
    { key: 'sensitivity', title: 'بشرتك بتتحسّس من المنتجات الجديدة؟', hint: null, options: [O('yes', 'آه، كثير'), O('some', 'أحياناً'), O('no', 'لا، بتتحمّل')] },
    { key: 'pregnancy', title: 'إنتِ حامل أو مرضعة حالياً؟', hint: 'بنستبعد المكوّنات اللي بيُنصح بتجنبها. ويُفضّل دايماً استشارة الطبيب.', options: [O('yes', 'آه'), O('no', 'لا، أو ما بينطبق')] },
    { key: 'steps', title: 'قديش وقت عندك للروتين؟', hint: null, options: [O('basic', 'روتين أساسي', '3 خطوات الصبح وخطوتين بالليل'), O('full', 'روتين كامل', '4 خطوات الصبح و3 بالليل')] },
    { key: 'budget', title: 'شو الميزانية المريحة إلك؟', hint: null, options: [O('eco', 'اقتصادي', 'أقل سعر بنفس الفعالية'), O('mid', 'متوسط', 'توازن بين السعر والنتيجة'), O('prem', 'فاخر', 'أفضل التركيبات')] },
  ],
};

const storeSettings = {
  subscription_discount_percent: 10, subscription_intervals: [1, 2, 3],
  max_samples: 2, low_stock_threshold: 3, timezone: 'Asia/Amman', order_number_prefix: 'NA-',
  delivery_time_text: 'خلال 24–48 ساعة',
  coupon_excluded_message: 'كود الخصم ما بينطبق على المنتجات اللي عليها خصم أصلاً.',
  // product page authenticity fact, the note next to the price, and the /brands subtitle
  authenticity_title: 'أصلي 100%', authenticity_text: 'من الوكيل الرسمي بالأردن',
  price_note: 'شامل الضريبة', brands_subtitle: 'كلها من الوكلاء الرسميين بالأردن.',
  // coupon applied automatically when a ready-made bundle is added to the cart (must exist in Coupons)
  bundle_coupon_code: 'BUNDLE12',
  // coupon applied when the skin-quiz routine is added to the cart
  routine_coupon_code: 'ROUTINE10',
};

const consultPage = {
  title: 'اسأل مختص قبل ما تشتري', intro: 'احكيلنا عن بشرتك، وفريقنا المختص بالعناية بالبشرة بيرد عليك برسالة أو مكالمة ويقترحلك روتين.',
  channels: [
    { icon: 'chat', title: 'واتساب', text: 'رد خلال ساعة، كل يوم من 9 الصبح لـ 11 بالليل. الرقم: 0790000000' },
    { icon: 'shield', title: 'بدون أي التزام بالشراء', text: 'ولو حالتك بدها طبيب جلدية، بنقلك بصراحة.' },
  ],
  form_title: 'اطلب استشارتك', success_title: 'وصلنا طلبك', success_text: 'مختص من فريقنا رح يتواصل معك خلال ساعة.',
};
const learnPage = {
  title: 'تعلّم عن بشرتك', subtitle: 'مقالات قصيرة، وقاموس لكل مكوّن بتلاقيه على العبوة.',
  dictionary_title: 'قاموس المكوّنات', dictionary_subtitle: 'شو بيعمل كل مكوّن، لمين بيناسب، ومع شو ما بيتماشى.',
  disclaimer: 'معلومات عامة للتوعية، ومش بديل عن استشارة الطبيب.',
};

module.exports = { INGREDIENT_ORDER, CONCERN_DESCRIPTIONS, categories, concerns, skinTypes, productTypes, ingredients, brands, products, reviews, bundles, articles, pages, samples, coupons, governorates, global, homepage, quiz, storeSettings, consultPage, learnPage };
