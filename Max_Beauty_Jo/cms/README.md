# نَضرة · Strapi CMS

كل محتوى الموقع بينضاف وبيتعدّل من هون: المنتجات، الماركات، الأقسام، المكوّنات، الصفحة الرئيسية، القوائم، اختبار البشرة، التوصيل، الدفع، الكوبونات، والطلبات.
أي تعديل بتعمله و**Publish** بيظهر على الموقع فوراً، والموقع ما بيعرض إلا المحتوى المنشور (Published). المسودات (Draft) ما بتبين.

Strapi 5.63 · Node 22 · SQLite للتطوير، Postgres أو MySQL للإنتاج.

---

## التشغيل

```bash
npm install
cp .env.example .env        # وغيّر كل الـ secrets
npm run develop             # تطوير، مع Content-Type Builder
# أو
npm run build && npm run start
```

- لوحة التحكم: `http://localhost:1337/admin` (أول مرة بتطلب منك تعمل حساب أدمن)
- **أول تشغيل** بيعبّي كل محتوى الديمو تلقائياً، وبيضبط صلاحيات الـ API العامة وشكل القوائم بلوحة التحكم. هاد بيصير مرة وحدة بس.
  - إذا بدك تبلّش بمتجر فاضي: `SEED_DEMO=false`
- لغة لوحة التحكم: Profile ← Interface language ← العربية

### الإنتاج (Postgres)
```env
DATABASE_CLIENT=postgres
DATABASE_URL=postgres://user:pass@host:5432/nadra
NODE_ENV=production
```
بالإنتاج، الصور لازم تنحفظ برّا السيرفر (S3 أو Cloudinary) عن طريق upload provider.

---

## شو بتعدّل من وين

| بدك تعدّل… | من وين بلوحة التحكم |
|---|---|
| منتج: الاسم، السعر، **نسبة الخصم** (`discount_percent`)، **الكمية** (`quantity`، الافتراضي 10)، **الوصف** (`description`)، **منتجات ذات صلة** (`related_products`: بتختار أي منتج من كل المنتجات، والموقع بيعرض بس اللي بتختاره)، **الأقسام** (`categories`)، الماركة، النوع، المشاكل، أنواع البشرة، المكوّنات، الصور، التوفر، تاريخ الانتهاء، خالي من العطور، للرجال، صبح/مسا | **Products** |
| أقسام قائمة "تسوّق" (القسم بدون `parent` = عمود رئيسي، والفرعية تحته) | **Categories** |
| عناصر القائمة الرئيسية (navbar): الاسم، الرابط، النوع، الترتيب، إظهار/إخفاء | **Global** ← `navigation` |
| حد تنبيه "آخر القطع" | **Store settings** ← `low_stock_threshold` (الافتراضي 3) |
| مكان المنتج بالقوائم | حقل `sort` (الأصغر أول) · وحقل `featured` |
| ماركة، أو مشكلة بشرة (حبوب، تصبغات…) مع أيقونتها، أو نوع بشرة، أو نوع منتج مع طريقة الاستخدام الافتراضية | **Brands · Concerns · Skin types · Product types** |
| المكوّنات وتعارضاتها (اللي بتطلع التحذيرات بالسلة وصفحة المنتج) | **Ingredients** ← `conflicts_with` |
| المراجعات (بتظهر بس بعد الـ Publish، فالـ Draft = بانتظار الموافقة) | **Reviews** |
| الروتينات الجاهزة ونسبة خصمها | **Routine bundles** |
| المقالات، وصفحات السياسات (استرجاع، توصيل، خصوصية…) | **Articles · Pages & policies** |
| الصفحة الرئيسية: إضافة أو حذف أو إعادة ترتيب الأقسام بالسحب | **Homepage** (Single type، فيه Dynamic zone) |
| شريط الإعلانات، أعمدة "تسوّق لبشرتك" (`mega_menu`)، الفوتر، رقم الواتساب | **Global** |
| أسئلة اختبار البشرة وخياراتها | **Skin quiz** |
| مدة التوصيل الثابتة (`delivery_time_text`: "خلال 24–48 ساعة")، رسالة كود الخصم للمنتجات المخصومة (`coupon_excluded_message`)، عدد العينات، بادئة رقم الطلب | **Store settings** |
| المحافظات ورسوم التوصيل لكل محافظة (ما في توصيل مجاني، والرسوم ما بيطبق عليها أي خصم) | **Governorates** |
| أكواد الخصم (النسبة، الحد الأدنى، تاريخ البداية والانتهاء، عدد مرات الاستخدام). الكود بينطبق **بس** على المنتجات اللي ما عليها Discount | **Coupons** |
| العينات المجانية | **Free samples** |
| الطلبات وحالتها، الزبائن (حسب رقم الموبايل، بدون حسابات)، الاشتراكات، طلبات الاستشارة، المشتركين بالنشرة | **Orders · Customers · Subscriptions · Consultation requests · Newsletter subscribers** |

### القائمة الرئيسية (navbar)
كل عنصر بـ `Global → navigation` إله `kind`:
- `link`: رابط عادي (`url`).
- `skin_mega`: قائمة **"تسوّق لبشرتك"**، وبتنبني من Concerns وProduct types وIngredients، ومن أعمدة `mega_menu`.
- `categories_mega`: قائمة **"تسوّق"**، وبتنبني من **Categories** (العناية بالبشرة، بالجسم، بالشعر، الأم والطفل…).

الترتيب بالسحب، و`visible = false` بيخفي العنصر.

### الكمية والخصم
- **الكمية:** `quantity` افتراضيها 10، وبتنقص تلقائياً مع كل طلب. الموقع ما بيشوف الرقم أبداً، بيوصله بس `stock_status`:
  - `in_stock`: متوفر.
  - `low_stock`: لما توصل الكمية لـ `low_stock_threshold` أو أقل، والواجهة بتعرض "آخر القطع".
  - `out_of_stock`: لما تكون صفر، والواجهة بتعرض "نفدت الكمية" وبتمنع الإضافة للسلة.
- **الخصم:** `discount_percent` من 0 لـ 100. السيرفر بيحسب `final_price = price × (1 − discount ÷ 100)`، مثلاً 50 د.أ مع خصم 50% بتصير 25 د.أ. والواجهة بتعرض السعر الجديد والقديم مشطوب، ومعهم "خصم 50%". وإتمام الطلب بيحسب بالسعر بعد الخصم.

### أقسام الصفحة الرئيسية (Dynamic zone)
`Hero` · `Concern grid` · `Product rail` · `Features band` · `Bundles` · `Brands strip` · `Articles` · `Newsletter`

- كل قسم بتقدر تضيفه أكثر من مرة وبأي ترتيب.
- **Product rail** إله `source`: `best_sellers` أو `top_rated` أو `on_sale` أو `new_arrivals` (أوتوماتيكي)، أو `manual` (بتختار المنتجات بإيدك).
- إذا تركت قائمة المشاكل أو الماركات فاضية، بتنعرض كلها.

### صورة المنتج
إذا رفعت صور بـ `images` بتنعرض هي. وإذا ما في صور، الموقع بيرسم العبوة من `bottle_shape` و`body_color` و`label_color` مثل الديمو.

---

## الـ API اللي بيستخدمها الموقع

كل الـ endpoints بتقرأ المحتوى المنشور بس، والجواب ما بيتخزّن بالـ cache (`no-cache`).

| Endpoint | شو بيرجّع |
|---|---|
| `GET /api/storefront/site` | Global (هيدر، قوائم، فوتر) + أقسام الصفحة الرئيسية بالترتيب + الاختبار + صفحة الاستشارة + صفحة تعلّم |
| `GET /api/storefront/catalog` | كل المنتجات (السعر، الخصم، السعر النهائي، `stock_status`، ذات الصلة، الأقسام) + شجرة الأقسام + الماركات + المشاكل + أنواع البشرة + أنواع المنتجات + المكوّنات + أزواج التعارض + الروتينات + المقالات + الصفحات + العينات + المحافظات ورسومها + الإعدادات (مدة التوصيل ورسالة الكوبون) |
| `GET /api/storefront/products/:slug/related` | المنتجات ذات الصلة بمنتج معيّن: **بالزبط** اللي اخترتها بحقل `related_products` بهالمنتج، وبنفس الترتيب. ما في أي تعبئة تلقائية، وإذا ما اخترت إشي بترجع القائمة فاضية والموقع بيخفي القسم |
| `POST /api/checkout/quote` | حساب السلة على السيرفر (الأسعار، الكوبون، رسوم المحافظة) من غير ما ينعمل طلب. استدعيه كل ما الزبون يغيّر المحافظة أو الكوبون |
| `POST /api/checkout` | بيتحقق من كل إشي، بينشئ الطلب، وبينقّص الكمية |
| `GET /api/orders/track/:number?phone=07…` | حالة الطلب (لازم رقم الموبايل يطابق) |
| `POST /api/consultation-requests` · `POST /api/newsletter-subscribers` | نماذج الاستشارة والنشرة |
| REST العادي: `GET /api/products?populate=*` …إلخ | قراءة عامة لكل أنواع المحتوى |

**مغلقة عن العامة:** `/api/orders` و`/api/coupons` و`/api/customers` و`/api/subscriptions`. بتنقرأ بس من لوحة التحكم أو بـ API token.

### مثال Checkout
```json
POST /api/checkout
{ "data": {
  "items": [ { "product": "lrp-uvmune", "quantity": 1 },
             { "product": "cerave-cream", "quantity": 1 } ],
  "customer_name": "سارة", "phone": "0791234567",
  "governorate": "عمّان", "area": "خلدا", "address": "…",
  "coupon_code": "NADRA10", "samples": ["عينة واقي شمس"]
}}
```
- الأسعار والخصومات بتنحسب **من Strapi بس**، وبسعر المنتج بعد خصمه، والأرقام اللي بيبعتها المتصفح ما بتنقبل.
- الطلب بيترفض إذا الكمية المطلوبة أكثر من المتوفر، أو إذا المنتج نفد.
- **كود الخصم** بينطبق بس على المنتجات اللي `discount_percent = 0`. المنتجات اللي عليها خصم بترجع بـ `coupon_excluded_items` مع `coupon_excluded_message` لتنعرض للزبون. إذا كل السلة مخصومة، الكود بينرفض بنفس الرسالة.
- **رسوم التوصيل** من المحافظة (`governorate`) وبتنضاف بالآخر: `total = subtotal − discount + delivery_fee`. ما في أي خصم بيلمسها.
- **الدفع عند الاستلام بس.** ما في حقل دفع بالطلب ولا بـ Strapi.
- **التوصيل** ثابت لكل المنتجات: `delivery_time_text` (خلال 24–48 ساعة). ما في اختيار يوم أو وقت.
- **ما في تسجيل دخول ولا نقاط.** التتبّع برقم الطلب + رقم الموبايل.
- إذا في غلط بيرجع `400` مع رسالة عربية واسم الحقل بـ `error.details.field`.

---

## ربط الواجهة المعتمدة (بدون أي تغيير بالتصميم)

الواجهة بتضل مثل ما هي. الشغل الوحيد إنه المصفوفات المكتوبة جوّا الكود بتنستبدل ببيانات من الـ API:

| بالواجهة | من الـ API |
|---|---|
| `RAW` / `P` | `catalog.products` (`slug` = id الصفحة `#p-…`، و`final_price`، و`discount_percent`) |
| `CONC` · `SKIN` · `TYPE` · `ING` · `CONFLICTS` | `catalog.concerns` · `skin_types` · `product_types` · `ingredients` · `ingredient_conflicts` |
| `BUN` · `ART` · `POL` · `SAMPLES` · `GOVS` · `CPNS` | `bundles` · `articles` · `pages` · `samples` · `governorates` · و`/checkout/quote` |
| الشريط العلوي، القائمة، القائمة الكبيرة، الفوتر | `site.global` |
| الصفحة الرئيسية | `site.homepage.sections` (كل `__component` بيقابل section بالديمو) |
| `Q` (الاختبار) | `site.quiz.questions` |
| إتمام الطلب | `POST /api/checkout` · وتتبّع الطلب `GET /api/orders/track/…` |

روابط القوائم مخزّنة بنفس شكل روابط الواجهة (`#quiz`، `#c-acne`…). عشان هيك بتشتغل مباشرة، وبتقدر تغيّرها من Global.

---

## هيكل المشروع
```
src/
  api/<type>/content-types/<type>/schema.json   ← أنواع المحتوى (27، منها Categories)
  components/{shared,nav,home,quiz,loyalty,order} ← المكوّنات (19، منها nav.menu-item)
  api/storefront/                               ← /storefront/site و /storefront/catalog
  api/order/services/checkout.js                ← حساب السلة وإنشاء الطلب
  api/order/routes/01-custom.js                 ← checkout و quote و track
  seed/                                         ← محتوى الديمو + الصلاحيات + شكل القوائم بلوحة التحكم
```
