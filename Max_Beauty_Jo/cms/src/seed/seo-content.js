'use strict';

// Search engine text for the store (owner's request 2026-12-07: "best SEO, everything in Strapi"), used by the patch
// 2026-12-07-seo. Titles leave out the store's name: the site adds " · MaxBeautyjo" (except titles that already have
// it: the homepage and Global). Titles aim at 50–60 characters, descriptions at 120–160. Never "مجاني" / "free",
// "فيديو" / "video", "آمن للحامل" or the pharmacy (CLAUDE.md §13).
// Products, child categories and the other brands get their text from the patterns in SEO settings (filled live by
// the site), so a renamed product never keeps an old title.

const SITE = {
  ar: {
    title: 'MaxBeautyjo · متجر العناية بالبشرة والجمال في الأردن',
    description: 'تسوّق منتجات العناية بالبشرة والشعر والجسم والأم والطفل من ماركات أصلية أونلاين في الأردن، مع اختبار بشرة وروتين مفصّل عليك. الدفع عند الاستلام.',
    old: { title: 'MaxBeautyjo · عناية البشرة', description: 'روتين عناية بالبشرة مبني على نوع بشرتك، من ماركات أصلية، وتوصيل كل يوم بالأردن.' },
  },
  en: {
    title: 'MaxBeautyjo · Skincare & Beauty Store in Jordan',
    description: 'Shop authentic skin, hair, body and mother & baby care online in Jordan, with a skin quiz and a routine made for you. Cash on delivery.',
    old: { title: 'MaxBeautyjo · Skincare', description: 'A skincare routine built around your skin type, from authentic brands, with delivery every day across Jordan.' },
  },
};

const HOME = {
  ar: {
    title: 'MaxBeautyjo · منتجات العناية بالبشرة والجمال أونلاين في الأردن',
    description: 'منتجات عناية بالبشرة والشعر والجسم والأم والطفل من ماركات أصلية مثل La Roche-Posay وVichy وCeraVe، مع اختبار بشرة وروتين مفصّل عليك. توصيل خلال 24–48 ساعة.',
    old: { title: 'MaxBeautyjo · عناية البشرة', description: 'اختبار بشرة سريع وروتين مفصّل عليك.' },
  },
  en: {
    title: 'MaxBeautyjo · Skincare & Beauty Products Online in Jordan',
    description: 'Skin, hair, body and mother & baby care from authentic brands like La Roche-Posay, Vichy and CeraVe, with a skin quiz and a routine made for you.',
    old: { title: 'MaxBeautyjo · Skincare', description: 'A quick skin quiz and a routine made for you.' },
  },
};

// single types: their own page's SEO
const PAGES = {
  'api::learn-page.learn-page': {
    ar: { title: 'تعلّم عن بشرتك: مقالات وقاموس مكوّنات العناية', description: 'مقالات قصيرة عن العناية بالبشرة، وقاموس لكل مكوّن بتلاقيه على العبوة: شو بيعمل، لمين بيناسب، وشو ما بيتخلط معه.' },
    en: { title: 'Learn about your skin: articles & ingredient dictionary', description: "Short skincare articles, and a dictionary of every ingredient you'll find on the pack: what it does, who it suits and what not to mix it with." },
  },
  'api::consult-page.consult-page': {
    ar: { title: 'استشارة عناية بالبشرة مع مختص قبل ما تشتري', description: 'احكيلنا عن بشرتك وشو بتستخدم، وفريقنا المختص بالعناية بالبشرة بيرد عليك برسالة أو مكالمة ويقترحلك روتين بيناسبك من منتجاتنا.' },
    en: { title: 'Skincare consultation with a specialist', description: 'Tell us about your skin and what you use now, and our skincare team will reply by message or call and suggest a routine that suits you from our products.' },
  },
  'api::quiz.quiz': {
    ar: { title: 'اختبار نوع البشرة: اعرف الروتين المناسب إلك', description: 'جاوب على أسئلة قصيرة عن نوع بشرتك ومشكلتها، وخذ روتين كامل ومنتجات مختارة إلك من ماركات أصلية، وأضفهم للسلة مرة وحدة.' },
    en: { title: 'Skin type quiz: find the right routine for you', description: 'Answer a few short questions about your skin type and concerns, and get a complete routine and products picked for you from authentic brands.' },
  },
};

// SEO settings (single type, no draft & publish)
const SETTINGS = {
  ar: {
    shop: { title: 'تسوّق منتجات العناية والجمال أونلاين في الأردن', description: 'كل منتجات MaxBeautyjo بمكان واحد: عناية بالبشرة والشعر والجسم، الأم والطفل، المكملات الغذائية والمستلزمات الطبية. فلتر حسب مشكلة بشرتك ونوعها والماركة.' },
    offers: { title: 'عروض وخصومات العناية بالبشرة والجمال', description: 'أحدث العروض والخصومات على منتجات العناية بالبشرة والشعر والجسم من ماركات أصلية، والسعر بعد الخصم ظاهر على كل منتج. الدفع عند الاستلام.' },
    brands_page: { title: 'ماركات العناية بالبشرة والجمال الأصلية', description: 'تسوّق ماركات العناية الأصلية بمكان واحد، من La Roche-Posay وVichy وBioderma لـCeraVe وEucerin وAvène. لكل ماركة صفحة فيها كل منتجاتها.' },
    categories_page: { title: 'أقسام العناية بالبشرة والشعر والجسم والطفل', description: 'تصفّح كل أقسام MaxBeautyjo بمكان واحد: العناية بالبشرة والشعر والجسم، الأم والطفل، المكملات الغذائية والمستلزمات الطبية، ولكل قسم منتجاته من ماركات أصلية.' },
    routines: { title: 'روتينات عناية بالبشرة جاهزة حسب مشكلة بشرتك', description: 'باقات روتين كاملة خطوة بخطوة، مختارة لمشاكل البشرة الشائعة. أضف الباقة كاملة للسلة مرة وحدة، مع توصيل داخل الأردن والدفع عند الاستلام.' },
    product_title: '{name}[ من {brand}]',
    product_description: 'تسوّق {name}[ من {brand}] أونلاين من {site}[ ضمن {category}]. توصيل داخل الأردن[ {delivery}] والدفع عند الاستلام.',
    category_title: '{name} في الأردن',
    category_description: 'تسوّق {name} أونلاين من {site}[: {children}][، من ماركات مثل {brands}]. توصيل داخل الأردن[ {delivery}] والدفع عند الاستلام.',
    brand_title: 'منتجات {name} الأصلية في الأردن',
    brand_description: 'تسوّق منتجات {name} الأصلية أونلاين من {site}[: {categories}]. توصيل داخل الأردن[ {delivery}] والدفع عند الاستلام.',
    shipping_sentence: 'توصيل داخل الأردن[ {delivery}] والدفع عند الاستلام.',
  },
  en: {
    shop: { title: 'Shop skincare & beauty products online in Jordan', description: 'Every MaxBeautyjo product in one place: skin, hair and body care, mother & baby, supplements and medical supplies. Filter by skin concern, skin type and brand.' },
    offers: { title: 'Skincare & beauty offers and discounts', description: 'The latest offers on authentic skin, hair and body care, with the discounted price shown on every product. Delivery across Jordan, cash on delivery.' },
    brands_page: { title: 'Authentic skincare & beauty brands', description: 'Shop authentic brands in one place, from La Roche-Posay, Vichy and Bioderma to CeraVe, Eucerin and Avène. Each brand has a page with all its products.' },
    categories_page: { title: 'Skin, hair, body & baby care categories', description: 'Browse every MaxBeautyjo category in one place: skin, hair and body care, mother & baby, supplements and medical supplies, all from authentic brands.' },
    routines: { title: 'Ready-made skincare routines for your concern', description: 'Complete step-by-step routine bundles picked for common skin concerns. Add a whole bundle to your cart in one go, with delivery across Jordan.' },
    product_title: '[{brand} ]{name}',
    product_description: 'Shop {name}[ by {brand}] online at {site}[, in {category}]. Delivery across Jordan[ {delivery}], cash on delivery.',
    category_title: '{name} in Jordan',
    category_description: 'Shop {name} online at {site}[: {children}][, from brands like {brands}]. Delivery across Jordan[ {delivery}], cash on delivery.',
    brand_title: 'Authentic {name} products in Jordan',
    brand_description: 'Shop authentic {name} products online at {site}[: {categories}]. Delivery across Jordan[ {delivery}], cash on delivery.',
    shipping_sentence: 'Delivery across Jordan[ {delivery}], cash on delivery.',
  },
};

// main categories (the children use the category pattern)
const CATEGORIES = {
  'mother-baby': {
    ar: { title: 'منتجات العناية بالأم والطفل في الأردن', description: 'تسوّق منتجات الأم والطفل أونلاين: مستلزمات أطفال، حليب وغذاء أطفال، حفاضات، والعناية ببشرة الطفل والأم من ماركات مثل Chicco وPhilips Avent وMustela.' },
    en: { title: 'Mother & baby care products in Jordan', description: 'Shop mother & baby products online: baby essentials, milk and food, diapers, and skincare for mum and baby, from brands like Chicco, Philips Avent and Mustela.' },
  },
  supplements: {
    ar: { title: 'المكملات الغذائية والفيتامينات في الأردن', description: 'تسوّق المكملات الغذائية أونلاين: فيتامينات ومعادن، أوميغا، كولاجين وحمض الهيالورونيك، بروتينات ومستخلصات عشبية من ماركات مثل Jamieson وVitabiotics.' },
    en: { title: 'Supplements & vitamins in Jordan', description: 'Shop supplements online: vitamins and minerals, omega, collagen and hyaluronic acid, proteins and herbal extracts, from brands like Jamieson and Vitabiotics.' },
  },
  'skin-care': {
    ar: { title: 'منتجات العناية بالبشرة الأصلية في الأردن', description: 'تسوّق منتجات العناية بالبشرة أونلاين: غسولات وسيرومات وكريمات وجه، واقيات شمس، تونر وماسكات من ماركات أصلية مثل La Roche-Posay وVichy وCeraVe.' },
    en: { title: 'Authentic skincare products in Jordan', description: 'Shop skincare online: cleansers, serums and face creams, sunscreens, toners and masks, from authentic brands like La Roche-Posay, Vichy, CeraVe and Bioderma.' },
  },
  'body-care': {
    ar: { title: 'منتجات العناية بالجسم في الأردن', description: 'تسوّق منتجات العناية بالجسم أونلاين: مرطبات الجسم، واقيات شمس للجسم، سكراب، العناية باليدين والقدمين والأظافر، وكريمات الندب من ماركات أصلية.' },
    en: { title: 'Body care products in Jordan', description: 'Shop body care online: body lotions, body sunscreens, scrubs, hand, foot and nail care, and scar creams, from authentic brands. Delivery across Jordan.' },
  },
  'hair-care': {
    ar: { title: 'منتجات العناية بالشعر في الأردن', description: 'تسوّق منتجات العناية بالشعر أونلاين: شامبو وبلسم، ماسكات وزيوت وسيرومات للشعر، فيتامينات الشعر وأدوات التصفيف من ماركات أصلية.' },
    en: { title: 'Hair care products in Jordan', description: 'Shop hair care online: shampoo and conditioner, hair masks, oils and serums, hair vitamins and styling tools, from authentic brands. Delivery across Jordan.' },
  },
  'personal-care': {
    ar: { title: 'منتجات العناية الشخصية في الأردن', description: 'تسوّق منتجات العناية الشخصية أونلاين: العناية بالأسنان، مزيلات العرق، النظافة الشخصية والعناية النسائية من ماركات أصلية، والدفع عند الاستلام.' },
    en: { title: 'Personal care products in Jordan', description: 'Shop personal care online: oral care, deodorants, personal hygiene and feminine care, from authentic brands. Delivery across Jordan, cash on delivery.' },
  },
  medical: {
    ar: { title: 'مستلزمات وأجهزة طبية في الأردن', description: 'تسوّق المستلزمات الطبية أونلاين: أجهزة طبية منزلية، مشدات ومستهلكات طبية، مع توصيل داخل الأردن خلال 24–48 ساعة والدفع عند الاستلام.' },
    en: { title: 'Medical supplies & devices in Jordan', description: 'Shop medical supplies online: home medical devices, supports and medical consumables, with delivery across Jordan in 24–48 hours and cash on delivery.' },
  },
};

const CONCERNS = {
  acne: {
    ar: { title: 'منتجات حب الشباب والرؤوس السوداء', description: 'غسولات وسيرومات وعلاجات موضعية بتنظّف المسام وبتهدّي الحبوب والرؤوس السوداء، من ماركات أصلية. فلتر حسب نوع بشرتك والمكوّن.' },
    en: { title: 'Acne & blackhead skincare products', description: 'Cleansers, serums and spot treatments that clear pores and calm breakouts and blackheads, from authentic brands. Filter by skin type and ingredient.' },
  },
  pigment: {
    ar: { title: 'منتجات التصبغات والكلف وتوحيد لون البشرة', description: 'سيرومات وكريمات وواقيات شمس بتوحّد لون البشرة وبتخفف البقع والكلف، من ماركات أصلية. فلتر حسب نوع بشرتك والمكوّن مثل فيتامين C.' },
    en: { title: 'Pigmentation & melasma skincare products', description: 'Serums, creams and sunscreens that even out skin tone and fade dark spots and melasma, from authentic brands. Filter by skin type and ingredient.' },
  },
  aging: {
    ar: { title: 'منتجات التجاعيد والخطوط الدقيقة', description: 'سيرومات وكريمات فيها ريتينول وببتيدات بتقلل الخطوط الدقيقة والتجاعيد وبتشد البشرة، من ماركات أصلية. فلتر حسب نوع بشرتك والمكوّن.' },
    en: { title: 'Anti-aging products for wrinkles & fine lines', description: 'Serums and creams with retinol and peptides that soften fine lines and wrinkles and firm the skin, from authentic brands. Filter by skin type and ingredient.' },
  },
  dry: {
    ar: { title: 'منتجات البشرة الجافة والمتقشرة', description: 'مرطبات غنية وغسولات لطيفة بترجّع الرطوبة للبشرة الجافة وبتقوّي حاجزها، من ماركات أصلية. فلتر حسب المكوّن والماركة.' },
    en: { title: 'Products for dry, flaky skin', description: 'Rich moisturizers and gentle cleansers that restore hydration and strengthen the skin barrier, from authentic brands. Filter by ingredient and brand.' },
  },
  sensitive: {
    ar: { title: 'منتجات البشرة الحساسة والاحمرار', description: 'تركيبات لطيفة بتهدّي الاحمرار والتهيّج، مختارة للبشرة الحساسة: غسولات ومرطبات وواقيات شمس من ماركات أصلية. فلتر حسب نوع بشرتك.' },
    en: { title: 'Products for sensitive skin & redness', description: 'Gentle formulas that calm redness and irritation, picked for sensitive skin: cleansers, moisturizers and sunscreens from authentic brands.' },
  },
  dull: {
    ar: { title: 'منتجات نضارة البشرة الباهتة', description: 'سيرومات فيتامين C ومقشرات لطيفة بترجّع النضارة والإشراقة للبشرة الباهتة والمتعبة، من ماركات أصلية. فلتر حسب نوع بشرتك والمكوّن.' },
    en: { title: 'Products for dull skin & radiance', description: 'Vitamin C serums and gentle exfoliants that bring radiance back to dull, tired-looking skin, from authentic brands. Filter by skin type and ingredient.' },
  },
  eye: {
    ar: { title: 'كريمات الهالات السوداء وانتفاخ العين', description: 'كريمات وسيرومات عين بتخفف الهالات السوداء والانتفاخ حول العين، من ماركات أصلية. فلتر حسب نوع بشرتك والماركة.' },
    en: { title: 'Eye creams for dark circles & puffiness', description: 'Eye creams and serums that reduce dark circles and puffiness around the eyes, from authentic brands. Filter by skin type and brand.' },
  },
};

const ARTICLES = {
  'know-your-skin-type': {
    ar: { title: 'كيف تعرف نوع بشرتك بخمس دقائق بالبيت', description: 'اختبار بسيط بالبيت لتعرف إذا بشرتك دهنية أو مختلطة أو جافة أو عادية، وكيف تعرف إذا هي حساسة، وليش لازم تعيده كل كم شهر.' },
    en: { title: 'How to find your skin type at home in five minutes', description: 'A simple at-home test to tell if your skin is oily, combination, dry or normal, how to spot sensitive skin, and why to repeat it every few months.' },
  },
  'routine-order': {
    ar: { title: 'ترتيب روتين العناية بالبشرة الصحيح خطوة بخطوة', description: 'الترتيب الصحيح لروتين البشرة: غسول، تونر، سيروم ومرطّب، من الأخف للأثقل. الصبح بينتهي بواقي الشمس، والليل للريتينول والأحماض.' },
    en: { title: 'The right skincare routine order, step by step', description: 'The right order for your routine: cleanser, toner, serum, moisturizer, lightest to heaviest. Mornings end with sunscreen; nights are for retinol and acids.' },
  },
  'sunscreen-in-jordan': {
    ar: { title: 'واقي الشمس في الأردن: ليش لازم طول السنة', description: 'الأشعة فوق البنفسجية موجودة طول السنة حتى بالأيام الغائمة. كيف تختار واقي شمس SPF50 بقوام بيناسب بشرتك، وقديش تحط منه.' },
    en: { title: 'Sunscreen in Jordan: why you need it all year', description: 'UV rays are there all year, even on cloudy days. How to choose an SPF50 sunscreen in a texture that suits your skin, and how much to apply.' },
  },
  'pregnancy-skincare': {
    ar: { title: 'العناية بالبشرة بالحمل: شو بتكمّلي وشو بتوقفي', description: 'شو بيضل من روتينك بالحمل وشو بيُنصح توقفيه مثل الريتينول، وليش الحماية من الشمس صارت أهم مع الكلف. والقرار الأخير دايماً لطبيبك.' },
    en: { title: 'Skincare during pregnancy: what to keep and pause', description: 'What stays in your routine during pregnancy, what is usually paused, like retinol, and why sun protection matters more with melasma. Always ask your doctor.' },
  },
};

const CONTENT_PAGES = {
  delivery: {
    ar: { title: 'التوصيل ورسومه لكل محافظات الأردن', description: 'بنوصّل كل أيام الأسبوع لكل محافظات الأردن خلال 24 إلى 48 ساعة من تأكيد الطلب. رسوم التوصيل حسب المحافظة، والدفع عند الاستلام.' },
    en: { title: 'Delivery & fees across Jordan', description: 'We deliver every day of the week to every governorate in Jordan within 24 to 48 hours of confirming your order. Fees depend on the governorate.' },
  },
  authenticity: {
    ar: { title: 'ضمان أصالة المنتجات', description: 'كل منتجاتنا من الوكلاء الرسميين بالأردن ومسجّلة حسب الأصول، وتاريخ الانتهاء مكتوب على صفحة كل منتج قبل ما تطلب.' },
    en: { title: 'Authenticity guarantee', description: "All our products come from the official agents in Jordan and are properly registered, and each product's expiry date is on its page before you order." },
  },
  privacy: {
    ar: { title: 'سياسة الخصوصية', description: 'بنستخدم بياناتك بس لتوصيل طلبك وخدمتك، وما بنشاركها مع أي جهة تسويقية. اعرف كيف تطلب حذف بياناتك وقت ما بدك.' },
    en: { title: 'Privacy policy', description: "We use your data only to deliver your order and serve you, and we never share it with marketers. See how to ask us to delete it whenever you like." },
  },
};

// Arabic titles for well-known brands, with the name as Jordanians search it in Arabic as well as in Latin letters.
// The other brands (and English) use the brand pattern in SEO settings.
const BRAND_AR = {
  chicco: 'شيكو', farlin: 'فارلين', sebamed: 'سيباميد', garnier: 'غارنييه', loreal: 'لوريال', jamieson: 'جاميسون',
  'la-roche-posay': 'لاروش بوزيه', 'palmer-s': 'بالمرز', vichy: 'فيشي', rilastil: 'ريلاستيل', filorga: 'فيلورجا',
  uriage: 'يورياج', nivea: 'نيفيا', isdin: 'إيزدين', svr: 'إس في آر', noreva: 'نوريفا', vitabiotics: 'فيتابيوتكس',
  cantu: 'كانتو', eucerin: 'يوسيرين', beesline: 'بيزلين', bioderma: 'بيوديرما', avene: 'أفين', qv: 'كيو في',
  cetaphil: 'سيتافيل', cerave: 'سيرافي', sesderma: 'سيسديرما', mustela: 'موستيلا', pharmaceris: 'فارماسيريس',
  topicrem: 'توبيكريم', gillette: 'جيليت', 'isis-pharma': 'إيزيس فارما', novaclear: 'نوفاكلير', 'youth-lab': 'يوث لاب',
  'cantabria-labs': 'كانتابريا لابز', elgydium: 'إلجيديوم', lacalut: 'لاكالوت', sensilis: 'سينسيليس',
  'the-ordinary': 'ذا أورديناري', neutrogena: 'نيوتروجينا', ducray: 'ديكراي', centrum: 'سنتروم',
  'tommee-tippee': 'تومي تيبي', 'philips-avent': 'فيليبس أفنت', lansinoh: 'لانسينوه', medela: 'ميديلا',
  vaseline: 'فازلين', dermedic: 'ديرميديك', johnson: 'جونسون',
};
const brandTitleAr = (name, ar) => `منتجات ${ar} ${name} الأصلية في الأردن`;

module.exports = { SITE, HOME, PAGES, SETTINGS, CATEGORIES, CONCERNS, ARTICLES, CONTENT_PAGES, BRAND_AR, brandTitleAr };
