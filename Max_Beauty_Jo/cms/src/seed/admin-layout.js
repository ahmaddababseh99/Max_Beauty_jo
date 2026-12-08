'use strict';

// Makes the admin lists readable: which columns show, the title field, and the default sort.
const LAYOUTS = {
  'api::product.product': { list: ['id', 'name', 'brand', 'price', 'discount_percent', 'quantity', 'related_products'], mainField: 'name', sort: ['sort', 'ASC'],
    hide: ['related_of'], labels: { related_products: 'Related products · اختار أي منتج', discount_percent: 'Discount (%)', quantity: 'Quantity' } },
  'api::category.category': { list: ['id', 'name', 'slug', 'parent', 'sort'], mainField: 'name', sort: ['sort', 'ASC'] },
  'api::order.order': { list: ['order_number', 'customer_name', 'phone', 'governorate', 'delivery_fee', 'coupon_code', 'total', 'order_status'], mainField: 'order_number', sort: ['createdAt', 'DESC'] },
  'api::review.review': { list: ['id', 'author_name', 'product', 'rating', 'verified'], mainField: 'author_name', sort: ['createdAt', 'DESC'] },
  'api::consultation-request.consultation-request': { list: ['name', 'phone', 'concern', 'channel', 'request_status'], mainField: 'name', sort: ['createdAt', 'DESC'] },
  'api::coupon.coupon': { list: ['code', 'label', 'percent', 'min_order', 'active', 'used_count'], mainField: 'code',
    labels: { percent: 'Discount (%) · على المنتجات اللي بدون خصم بس', min_order: 'Min order (JD) · من المنتجات اللي بدون خصم' } },
  'api::customer.customer': { list: ['name', 'phone', 'orders'], mainField: 'phone' },
  'api::subscription.subscription': { list: ['id', 'customer', 'product', 'every_months', 'next_date', 'active'], mainField: 'id' },
  'api::governorate.governorate': { list: ['name', 'delivery_fee', 'active', 'sort'], mainField: 'name', sort: ['sort', 'ASC'],
    labels: { delivery_fee: 'Delivery fee (JD) · ما بيطبق عليها خصم' } },
  'api::routine-bundle.routine-bundle': { list: ['title', 'discount_percent', 'sort'], mainField: 'title', sort: ['sort', 'ASC'] },
  'api::article.article': { list: ['title', 'tag', 'read_minutes'], mainField: 'title', sort: ['sort', 'ASC'] },
  'api::page.page': { list: ['title', 'slug', 'show_in_footer'], mainField: 'title' },
  'api::ingredient.ingredient': { list: ['name', 'name_en', 'pregnancy_note'], mainField: 'name', sort: ['sort', 'ASC'] },
  'api::concern.concern': { list: ['name', 'slug', 'sort'], mainField: 'name', sort: ['sort', 'ASC'] },
  'api::brand.brand': { list: ['name', 'origin_country', 'sort'], mainField: 'name', sort: ['sort', 'ASC'] },
  // the store's logo and icons (the same in both languages); SVG uploads are blocked, so they are PNG files
  'api::global.global': {
    labels: {
      logo: 'Logo · الشعار على الخلفيات الفاتحة (PNG شفاف)',
      logo_dark: 'Logo (dark) · الشعار على الخلفيات الغامقة: الوضع الليلي والفوتر',
      favicon: 'Favicon · أيقونة تبويب المتصفح (PNG مربع، 192 بكسل أو أكبر)',
      app_icon: 'App icon · أيقونة شاشة الموبايل (PNG مربع بدون شفافية، 180 بكسل)',
    },
  },
  // Google: the store pages' SEO, the patterns of the automatic titles / descriptions (web/src/lib/seo.ts fills them)
  'api::seo-setting.seo-setting': {
    labels: {
      shop: 'صفحة كل المنتجات (/shop)',
      offers: 'صفحة العروض (/offers)',
      brands_page: 'صفحة الماركات (/brands)',
      categories_page: 'صفحة كل الأقسام (/categories)',
      routines: 'صفحة الروتينات الجاهزة (/routines)',
      product_title: 'Product title pattern · نمط عنوان المنتج',
      product_description: 'Product description pattern · نمط وصف المنتج',
      category_title: 'Category title pattern · نمط عنوان القسم',
      category_description: 'Category description pattern · نمط وصف القسم',
      brand_title: 'Brand title pattern · نمط عنوان الماركة',
      brand_description: 'Brand description pattern · نمط وصف الماركة',
      shipping_sentence: 'Delivery sentence · جملة التوصيل',
      social_links: 'Social profiles · حسابات التواصل (إنستغرام، فيسبوك، تيك توك…)',
    },
    descriptions: {
      product_title: 'احتياطي: كل منتج بياخد عنوان ووصف خاصين فيه بصندوق الـ SEO تلقائياً لما ينحفظ، وهاد النمط بيُستخدم بس إذا الصندوق فاضي. {name} اسم المنتج، {brand} الماركة (بتنحذف إذا الاسم فيه الماركة)، {category} القسم، {type} نوع المنتج، {size} الحجم. الجزء بين [ ] بينحذف إذا متغيّر فيه فاضي.',
      product_description: 'احتياطي: بيُستخدم بس إذا وصف الـ SEO للمنتج فاضي (بيتعبّى تلقائياً لما ينحفظ). نفس متغيّرات العنوان، و{site} اسم المتجر و{delivery} مدة التوصيل من Store settings.',
      category_title: 'احتياطي: كل قسم بياخد عنوان ووصف بصندوق الـ SEO تلقائياً لما ينحفظ، وهاد النمط بيُستخدم بس إذا الصندوق فاضي. {name} اسم القسم، {parent} القسم الرئيسي.',
      category_description: 'احتياطي (إذا الوصف فاضي). {name} القسم، {children} أول 4 أقسام فرعية، {brands} أكثر 3 ماركات فيه، {count} عدد المنتجات، {site}، {delivery}.',
      brand_title: 'احتياطي: كل ماركة بتاخد عنوان ووصف بصندوق الـ SEO تلقائياً لما تنحفظ، وهاد النمط بيُستخدم بس إذا الصندوق فاضي. {name} اسم الماركة، {origin} بلد المنشأ.',
      brand_description: 'احتياطي (إذا الوصف فاضي). {name} الماركة، {categories} أكثر 3 أقسام فيها منتجاتها، {count} عدد المنتجات، {origin}، {site}، {delivery}.',
      shipping_sentence: 'بتنضاف لآخر وصف صفحات المتجر إذا كان قصير (أقل من 110 حرف). {delivery} مدة التوصيل من Store settings.',
      social_links: 'روابط حسابات المتجر (الاسم + الرابط). Google بيربطها بالمتجر بنتائج البحث.',
    },
  },
  'api::brand.brand': { labels: { seo: 'SEO · العنوان والوصف ورابط الصفحة بيتعبّوا تلقائياً، وعدّل عليهم براحتك' } },
  'api::category.category': { labels: { seo: 'SEO · العنوان والوصف ورابط الصفحة بيتعبّوا تلقائياً، وعدّل عليهم براحتك' } },
  'api::product.product': {
    labels: {
      seo: 'SEO · العنوان والوصف ورابط الصفحة بيتعبّوا تلقائياً، وعدّل عليهم براحتك',
      show_in_offers: 'Show in offers · يظهر بصفحة العروض',
    },
    descriptions: {
      show_in_offers: 'مفعّل = بيظهر بصفحة العروض (/offers) إذا عليه خصم (Discount %). مطفي = ما بيظهر فيها، والخصم بيضل على المنتج بكل مكان. بعد التعديل اضغط Publish، والإنجليزي بيتحدّث لحاله.',
    },
  },
};

// The SEO box (shared.seo) wherever it appears: what each field is for and its best length.
const COMPONENTS = {
  'shared.seo': {
    labels: {
      meta_title: 'Meta title · العنوان بنتيجة Google',
      meta_description: 'Meta description · الوصف بنتيجة Google',
      share_image: 'Share image · صورة المشاركة',
      canonical_url: 'Canonical link · الرابط الأساسي للصفحة',
    },
    descriptions: {
      meta_title: 'الأفضل 50–60 حرف، والكلمة المهمة بالأول. اسم المتجر بينضاف بالآخر تلقائياً إذا مش مكتوب. فاضي = تلقائي.',
      meta_description: 'الأفضل 120–160 حرف: شو بيلاقي الزبون بالصفحة وليش يطلب منّا. فاضي = تلقائي.',
      share_image: 'بتظهر لما ينشارك الرابط على واتساب وفيسبوك وX. الأفضل 1200×630 بكسل، JPG أو PNG.',
      canonical_url: 'بيتعبّى لحاله بعنوان الصفحة على الموقع (مثل /products/… أو /en/products/…) وبيتحدّث إذا تغيّر الـ slug، والدومين بينضاف تلقائياً. غيّره بس إذا بدك Google يعتمد صفحة ثانية كأصل بدل هاي (بتنشال من sitemap). بـ Global خلّيه فاضي.',
    },
  },
};

/**
 * Applies the layouts above. `only` (optional): just these content types / components, and only their labels and
 * help texts, so a later patch can label new fields without resetting the list columns the owner may have changed.
 */
module.exports = async (strapi, only) => {
  const svc = strapi.plugin('content-manager').service('content-types');
  for (const [uid, all] of Object.entries(LAYOUTS)) {
    if (only && !only.includes(uid)) continue;
    const l = only ? { labels: all.labels, descriptions: all.descriptions } : all;
    try {
      const ct = strapi.contentTypes[uid];
      const conf = await svc.findConfiguration(ct);
      if (l.list) conf.layouts.list = l.list.filter((f) => f === 'id' || ct.attributes[f]);
      if (l.mainField) conf.settings.mainField = l.mainField;
      if (l.sort) {
        conf.settings.defaultSortBy = l.sort[0];
        conf.settings.defaultSortOrder = l.sort[1];
      }
      for (const f of l.hide || []) {
        if (conf.metadatas[f]) conf.metadatas[f].edit = { ...conf.metadatas[f].edit, visible: false };
        conf.layouts.edit = conf.layouts.edit.map((row) => row.filter((c) => c.name !== f)).filter((row) => row.length);
      }
      label(conf, l);
      await svc.updateConfiguration(ct, { settings: conf.settings, metadatas: conf.metadatas, layouts: conf.layouts });
    } catch (e) {
      strapi.log.warn(`[seed] layout ${uid}: ${e.message}`);
    }
  }
  const components = strapi.plugin('content-manager').service('components');
  for (const [uid, l] of Object.entries(COMPONENTS)) {
    if (only && !only.includes(uid)) continue;
    try {
      const component = strapi.components[uid];
      const conf = await components.findConfiguration(component);
      label(conf, l);
      await components.updateConfiguration(component, { settings: conf.settings, metadatas: conf.metadatas, layouts: conf.layouts });
    } catch (e) {
      strapi.log.warn(`[seed] layout ${uid}: ${e.message}`);
    }
  }
};

/** Field labels and the help text under each field, in the edit view. */
function label(conf, l) {
  for (const [f, text] of Object.entries(l.labels || {})) {
    if (conf.metadatas[f]) conf.metadatas[f].edit = { ...conf.metadatas[f].edit, label: text };
  }
  for (const [f, text] of Object.entries(l.descriptions || {})) {
    if (conf.metadatas[f]) conf.metadatas[f].edit = { ...conf.metadatas[f].edit, description: text };
  }
}
