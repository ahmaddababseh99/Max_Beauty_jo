'use strict';

/**
 * Server-side cart pricing and order creation.
 * Every price, discount and delivery fee is recalculated here from what is in Strapi,
 * so the storefront can never send its own totals. The money rules live in ./pricing.js (unit-tested).
 *
 *  - Product price = price after the product's own Discount (%).
 *  - A coupon applies ONLY to products whose Discount (%) is 0. Products with their own discount are excluded,
 *    and the response says which ones, so the storefront can show the customer the message from Store settings.
 *  - The delivery fee comes from the chosen Governorate and is added last. No discount ever touches it.
 *  - Payment is cash on delivery only. No customer accounts, no login, no points.
 *
 * Quote (POST /api/checkout/quote) is lenient so the cart can always show totals:
 *  - a product that is gone, has no price yet or is sold out is reported in `unavailable_items` and left out;
 *  - a quantity above the stock is capped (`adjusted: true`), without ever sending the stock number;
 *  - an invalid coupon is reported in `coupon_error` and not applied.
 * Placing an order (POST /api/checkout) is strict: any of those is a 400 error, and the stock is taken off
 * inside the same transaction as the order, only if it hasn't changed since it was checked.
 *
 * Languages: the body's `locale` ('ar', the default, or 'en') picks the product names, governorate names, store
 * settings and error messages. The order links the products and governorate of that language. Stock is shared by
 * both languages, so it moves on every language's rows.
 */

const { round, priceLines, orderTotal } = require('./pricing');

const PHONE = /^07[789]\d{7}$/;
const PRODUCT = 'api::product.product';
// a customer may change their order until it leaves with the courier
const EDITABLE = ['received', 'preparing'];

const { DEFAULT_LOCALE } = require('../../../i18n/locales');
const LOCALES = ['en', 'ar'];
// what the customer reads when something is wrong, in both languages
const MSG = {
  en: {
    emptyCart: 'Your cart is empty',
    tooMany: 'Too many products in the cart',
    badQuantity: 'Invalid quantity',
    badProduct: 'Invalid product',
    unavailable: (n) => `This product isn't available right now: ${n}`,
    noPrice: (n) => `This product doesn't have a price yet: ${n}`,
    outOfStock: (n) => `Out of stock: ${n}`,
    notEnough: (n) => `We don't have that many of ${n}. Please lower the quantity.`,
    couponGone: 'This discount code no longer exists',
    orderAllDiscounted: (msg) => `Every product in the order already has its own discount. ${msg}`,
    cartAllDiscounted: (msg) => `Every product in your cart already has its own discount. ${msg}`,
    minOrder: (min) => `This code needs at least ${min} JD of products without a discount`,
    badCoupon: 'This discount code is invalid or has expired',
    badGovernorate: 'This governorate isn\'t available',
    noGovernorate: 'Choose your governorate',
    name: 'Enter your name',
    phone: 'The mobile number must start with 077, 078 or 079 and have 10 digits',
    area: 'Enter your area',
    address: 'Enter your address',
    orderNotFound: 'We couldn\'t find this order. Check the order number and the mobile number.',
    orderLocked: 'This order is already with the courier, so it can\'t be changed. Contact us if you need anything.',
    busy: 'The store is busy right now. Please try saving again.',
    soldMeanwhile: (n) => `We no longer have enough of ${n}. Please update your cart and try again.`,
    couponRace: 'This discount code was just used. Please try again.',
    deliveryTime: 'within 24–48 hours',
    couponExcluded: 'Discount codes don\'t apply to products that are already discounted.',
  },
  ar: {
    emptyCart: 'السلة فاضية',
    tooMany: 'عدد المنتجات كبير',
    badQuantity: 'كمية غير صحيحة',
    badProduct: 'منتج غير صحيح',
    unavailable: (n) => `المنتج غير متوفر حالياً: ${n}`,
    noPrice: (n) => `هالمنتج ما إله سعر لسا: ${n}`,
    outOfStock: (n) => `نفدت الكمية: ${n}`,
    notEnough: (n) => `الكمية المطلوبة من ${n} مش متوفرة، قلّل الكمية`,
    couponGone: 'كود الخصم ما عاد موجود',
    orderAllDiscounted: (msg) => `كل المنتجات بالطلب عليها خصم أصلاً. ${msg}`,
    cartAllDiscounted: (msg) => `كل المنتجات بسلتك عليها خصم أصلاً. ${msg}`,
    minOrder: (min) => `الكود بيحتاج منتجات بدون خصم بقيمة ${min} د.أ على الأقل`,
    badCoupon: 'كود الخصم غير صحيح أو منتهي',
    badGovernorate: 'المحافظة غير متاحة',
    noGovernorate: 'اختار المحافظة',
    name: 'اكتب الاسم',
    phone: 'رقم الموبايل لازم يبلش بـ 077 أو 078 أو 079 ويكون 10 أرقام',
    area: 'اكتب المنطقة',
    address: 'اكتب العنوان',
    orderNotFound: 'ما لقينا الطلب. تأكّد من رقم الطلب ورقم الموبايل.',
    orderLocked: 'الطلب صار مع المندوب، فما عاد ينفع نعدّله. إذا بدك إشي تواصل معنا.',
    busy: 'صار ضغط على المتجر، جرّب تحفظ مرة ثانية',
    soldMeanwhile: (n) => `الكمية المطلوبة من ${n} ما عادت متوفرة، عدّل السلة وارجع`,
    couponRace: 'كود الخصم انستخدم للتو، جرّب مرة ثانية',
    deliveryTime: 'خلال 24–48 ساعة',
    couponExcluded: 'كود الخصم ما بينطبق على المنتجات اللي عليها خصم أصلاً.',
  },
};

class CheckoutError extends Error {
  constructor(message, field, details = {}) {
    super(message);
    this.field = field;
    this.details = details;
  }
}
const fail = (message, field, details) => {
  throw new CheckoutError(message, field, details);
};

/** Strapi's default locale (ar) when not given; anything other than 'en' / 'ar' is a 400. */
const localeOf = (value) => {
  if (value === undefined || value === null || value === '') return DEFAULT_LOCALE;
  if (typeof value === 'string' && LOCALES.includes(value)) return value;
  return fail('locale must be "en" or "ar"', 'locale');
};
// a relation from an order (one language) to a product or governorate (two languages) must say which language
const rel = (documentId, locale) => ({ set: [{ documentId, locale }] });

const byIdOrSlug = (key) => ({ $or: [{ documentId: String(key) }, { slug: String(key) }] });
const hasPrice = (p) => p.price !== null && p.price !== undefined && p.price !== '' && Number(p.price) > 0;

module.exports = ({ strapi }) => ({
  CheckoutError,
  localeOf,
  MSG,

  async settings(locale = DEFAULT_LOCALE) {
    const s = (await strapi.documents('api::store-setting.store-setting').findFirst({ locale })) || {};
    return {
      maxSamples: Number(s.max_samples ?? 2),
      prefix: s.order_number_prefix || 'NA-',
      deliveryTime: s.delivery_time_text || MSG[locale].deliveryTime,
      couponExcludedMessage: s.coupon_excluded_message || MSG[locale].couponExcluded,
    };
  },

  /**
   * @param {object} input  { locale, items:[{product, quantity}], coupon_code, governorate, samples, customer_name, phone, area, address, notes }
   * @param {boolean} strict  true when placing the order
   * @param {object} [edit]  when editing a placed order (see loadEditable):
   *   held   Map documentId → quantity the order already holds (counts as available stock for this order)
   *   coupon the order's coupon code: kept as it was when the order was placed (dates and usage limit are not
   *          checked again); it is dropped, not an error, if the new items no longer qualify
   */
  async compute(input, ctx, strict = false, edit = null) {
    const locale = localeOf(input.locale);
    const m = MSG[locale];
    const cfg = await this.settings(locale);
    const items = Array.isArray(input.items) ? input.items : [];
    if (!items.length) fail(m.emptyCart, 'items');
    if (items.length > 50) fail(m.tooMany, 'items');

    // merge repeated products, validate quantities
    const wanted = new Map();
    for (const it of items) {
      // reject non-integers outright (not parseInt, which would coerce 1.5→1 or "5 OR 1=1"→5)
      const qty = typeof it.quantity === 'number' || /^\d+$/.test(String(it.quantity).trim()) ? Number(it.quantity) : NaN;
      if (!Number.isInteger(qty) || qty < 1 || qty > 20) fail(m.badQuantity, 'items');
      const key = String(it.product ?? '');
      if (!key) fail(m.badProduct, 'items');
      wanted.set(key, Math.min(20, (wanted.get(key) || 0) + qty));
    }

    const lines = [];
    const unavailable = [];
    for (const [key, qty] of wanted) {
      const p = await strapi.documents(PRODUCT).findFirst({ status: 'published', locale, filters: byIdOrSlug(key) });
      const held = p && edit ? Number(edit.held.get(p.documentId) || 0) : 0;
      let reason = null;
      if (!p) reason = 'unavailable';
      else if (!hasPrice(p)) reason = 'no_price';
      else if (Number(p.quantity ?? 0) + held <= 0) reason = 'out_of_stock';
      if (reason) {
        const name = p ? p.name : key;
        if (strict) {
          const msg = { unavailable: m.unavailable, no_price: m.noPrice, out_of_stock: m.outOfStock }[reason](name);
          fail(msg, 'items', { product: p ? p.slug : key, reason });
        }
        unavailable.push({ product: p ? p.slug : key, name, reason });
        continue;
      }
      const have = Number(p.quantity) + held;
      let quantity = qty;
      let adjusted = false;
      if (qty > have) {
        if (strict) fail(m.notEnough(p.name), 'items', { product: p.slug, reason: 'stock' });
        quantity = have;
        adjusted = true;
      }
      lines.push({ product: p, slug: p.slug, price: Number(p.price), discount_percent: Number(p.discount_percent || 0), quantity, adjusted, max_reached: quantity >= have });
    }

    // coupon (Coupons collection): applies only to lines without their own discount
    let coupon = null;
    let couponError = null;
    const base = priceLines(lines, null);
    if (edit) {
      // editing: the order keeps the coupon it was placed with, if its products still qualify
      if (edit.coupon && lines.length) {
        coupon = await strapi.documents('api::coupon.coupon').findFirst({ filters: { code: { $eqi: edit.coupon } } });
        if (!coupon) couponError = m.couponGone;
        else if (base.eligibleSubtotal <= 0) couponError = m.orderAllDiscounted(cfg.couponExcludedMessage);
        else if (base.eligibleSubtotal < Number(coupon.min_order || 0)) couponError = m.minOrder(Number(coupon.min_order));
        if (couponError) coupon = null;
      }
    } else if (input.coupon_code && lines.length) {
      const code = String(input.coupon_code).trim().toUpperCase();
      try {
        coupon = await strapi.documents('api::coupon.coupon').findFirst({ filters: { code: { $eqi: code }, active: true } });
        const now = Date.now();
        const valid = coupon
          && (!coupon.starts_at || Date.parse(coupon.starts_at) <= now)
          && (!coupon.expires_at || Date.parse(coupon.expires_at) >= now)
          && (!coupon.usage_limit || (coupon.used_count || 0) < coupon.usage_limit);
        if (!valid) fail(m.badCoupon, 'coupon_code');
        if (base.eligibleSubtotal <= 0) fail(m.cartAllDiscounted(cfg.couponExcludedMessage), 'coupon_code');
        if (base.eligibleSubtotal < Number(coupon.min_order || 0)) fail(m.minOrder(Number(coupon.min_order)), 'coupon_code');
      } catch (e) {
        if (strict || !(e instanceof CheckoutError)) throw e;
        couponError = e.message;
        coupon = null;
      }
    }
    const priced = priceLines(lines, coupon ? Number(coupon.percent) : null);

    // governorate → delivery fee. Added after discounts, never discounted.
    let governorate = null;
    if (input.governorate) {
      governorate = await strapi.documents('api::governorate.governorate').findFirst({
        locale, filters: { active: true, $or: [{ documentId: String(input.governorate) }, { name: String(input.governorate) }] },
      });
      if (!governorate && strict) fail(m.badGovernorate, 'governorate');
    } else if (strict) fail(m.noGovernorate, 'governorate');
    const deliveryFee = governorate ? round(Number(governorate.delivery_fee)) : null;

    if (strict && !lines.length) fail(m.emptyCart, 'items');

    // free samples
    let samples = [];
    if (Array.isArray(input.samples) && input.samples.length) {
      const active = await strapi.documents('api::sample.sample').findMany({ filters: { active: true }, limit: 100 });
      const names = new Set(active.map((s) => s.name));
      samples = [...new Set(input.samples.map(String))].filter((n) => names.has(n)).slice(0, cfg.maxSamples);
    }

    if (strict) {
      const name = String(input.customer_name || '').trim();
      const phone = String(input.phone || '').replace(/\s/g, '');
      if (!name) fail(m.name, 'customer_name');
      if (!PHONE.test(phone)) fail(m.phone, 'phone');
      if (!String(input.area || '').trim()) fail(m.area, 'area');
      if (!String(input.address || '').trim()) fail(m.address, 'address');
    }

    const excluded = priced.lines.filter((l) => !l.coupon_eligible).map((l) => l.product.name);
    return {
      lines: priced.lines, coupon, governorate, samples, cfg, locale, m,
      summary: {
        items: priced.lines.map((l) => ({
          product: l.product.documentId, slug: l.slug, name: l.product.name, quantity: l.quantity,
          list_price: l.price, discount_percent: l.discount_percent, unit_price: l.unit_price, line_total: l.line_total,
          coupon_eligible: l.coupon_eligible, coupon_discount: l.coupon_discount, line_total_after_coupon: l.line_total_after_coupon,
          // quantity was lowered to what is available; no more can be added (the stock number is never sent)
          adjusted: l.adjusted, max_reached: l.max_reached,
        })),
        unavailable_items: unavailable,
        subtotal: priced.subtotal,
        coupon_eligible_subtotal: priced.eligibleSubtotal,
        coupon_code: coupon ? coupon.code : null,
        coupon_percent: coupon ? Number(coupon.percent) : null,
        coupon_error: couponError,
        discount: priced.discount,
        // product names the coupon did not apply to, plus the message to show (from Store settings)
        coupon_excluded_items: excluded,
        coupon_excluded_message: excluded.length ? cfg.couponExcludedMessage : null,
        governorate: governorate ? governorate.name : null,
        delivery_fee: deliveryFee,
        delivery_time: cfg.deliveryTime,
        payment: 'cash_on_delivery',
        total: orderTotal(priced.subtotal, priced.discount, deliveryFee),
        samples,
      },
    };
  },

  /**
   * Takes `n` off a product's stock if it still has at least `n`; false when someone else bought it first.
   * The stock is shared by both languages: every language's published and draft rows get the new quantity.
   *
   * The admin shows "Modified" when the draft's updatedAt is LATER than the published one's
   * (@strapi/content-manager document-metadata getStatus). After a Publish the published row is often a few ms
   * newer than the draft, which still counts as "Published". So: a product that was "Published" gets the same
   * timestamp on both rows (stays "Published"); one that already had unpublished edits keeps its draft
   * newer (stays "Modified"). tests/take-stock.test.js runs this against Strapi's own status and timestamp code.
   */
  takeStock(documentId, n) {
    return this.moveStock(documentId, -n);
  },

  /** Puts `n` back into a product's stock (an edited order no longer needs it); retries if an order raced it. */
  async giveStock(documentId, n) {
    for (let i = 0; i < 3; i += 1) if (await this.moveStock(documentId, n)) return true;
    return false;
  },

  async moveStock(documentId, delta) {
    if (!delta) return true;
    const q = strapi.db.query(PRODUCT);
    const rows = await q.findMany({ where: { documentId }, select: ['id', 'locale', 'quantity', 'updatedAt', 'publishedAt'], orderBy: { id: 'asc' } });
    const published = rows.filter((r) => r.publishedAt != null);
    const drafts = rows.filter((r) => r.publishedAt == null);
    if (!published.length) {
      // unpublished since the order was placed: nothing to sell, but returned pieces still go back on the drafts
      if (delta < 0 || !drafts.length) return false;
      for (const d of drafts) await q.update({ where: { id: d.id }, data: { quantity: Number(d.quantity) + delta } });
      return true;
    }
    // the first published row holds the lock: the stock is read from it and its write is conditional on that value
    const [lock] = published;
    const next = Number(lock.quantity) + delta;
    if (next < 0) return false;
    const time = (row) => (row?.updatedAt ? new Date(row.updatedAt).getTime() : 0);
    const now = new Date();
    // a concurrent order makes this update hit 0 rows
    const res = await q.updateMany({ where: { id: lock.id, quantity: lock.quantity }, data: { quantity: next, updatedAt: now } });
    if (!res || !res.count) return false;
    for (const p of published.slice(1)) await q.updateMany({ where: { id: p.id }, data: { quantity: next, updatedAt: now } });
    for (const d of drafts) {
      // per language: a draft with unpublished edits stays newer than its published row ("Modified"), others match it.
      // updateMany, not update: Strapi's timestamps subscriber overwrites updatedAt on update() with its own clock
      // (so the draft would land a millisecond later and read as "Modified"); on updateMany it keeps ours
      const pub = published.find((p) => p.locale === d.locale);
      const wasModified = Boolean(pub) && time(d) > time(pub);
      await q.updateMany({
        where: { id: d.id },
        data: { quantity: Math.max(0, Number(d.quantity) + delta), updatedAt: wasModified ? new Date(now.getTime() + 1) : now },
      });
    }
    return true;
  },

  /**
   * The order a customer may still change: found by number + phone (no accounts), and only while it is
   * "received" or "preparing". Once it is out for delivery (or delivered / cancelled) it is locked.
   */
  async loadEditable(number, phone, locale) {
    const m = MSG[localeOf(locale)];
    const order = await strapi.documents('api::order.order').findFirst({
      filters: { order_number: String(number || '') },
      populate: { governorate: { fields: ['name'] }, items: { populate: { product: { fields: ['slug', 'name'] } } } },
    });
    if (!order || order.phone !== String(phone || '').replace(/\s/g, '')) fail(m.orderNotFound, 'order', { reason: 'not_found' });
    if (!EDITABLE.includes(order.order_status)) fail(m.orderLocked, 'order', { reason: 'locked' });
    const held = new Map();
    for (const it of order.items || []) {
      if (it.product && it.product.documentId) held.set(it.product.documentId, (held.get(it.product.documentId) || 0) + Number(it.quantity || 0));
    }
    return { order, held, coupon: order.coupon_code || null };
  },

  /**
   * Saves a customer's changes to a placed order (same order number): new items, governorate, area, address.
   * Stock moves by the difference only, inside one transaction with the order update.
   */
  async edit(number, input, ctx) {
    return strapi.db.transaction(async () => {
      const { order, held, coupon } = await this.loadEditable(number, input.phone, input.locale);
      const q = await this.compute({ ...input, customer_name: order.customer_name, phone: order.phone }, ctx, true, { held, coupon });
      const s = q.summary;

      const next = new Map();
      for (const l of q.lines) next.set(l.product.documentId, (next.get(l.product.documentId) || 0) + l.quantity);
      for (const [doc, had] of held) {
        const delta = had - (next.get(doc) || 0);
        if (delta > 0 && !(await this.giveStock(doc, delta))) fail(q.m.busy, 'items');
      }
      for (const l of q.lines) {
        const delta = (next.get(l.product.documentId) || 0) - (held.get(l.product.documentId) || 0);
        if (delta > 0 && !(await this.takeStock(l.product.documentId, delta))) {
          fail(q.m.soldMeanwhile(l.product.name), 'items', { product: l.slug, reason: 'stock' });
        }
      }

      const updated = await strapi.documents('api::order.order').update({
        documentId: order.documentId,
        data: {
          governorate: rel(q.governorate.documentId, q.locale), area: String(input.area).trim().slice(0, 200), address: String(input.address).trim().slice(0, 1000),
          items: q.lines.map((l) => ({
            product: rel(l.product.documentId, q.locale), product_name: l.product.name, unit_price: l.unit_price,
            quantity: l.quantity, subscription_months: 0, line_total: l.line_total,
          })),
          coupon_code: s.coupon_code, subtotal: s.subtotal, coupon_eligible_subtotal: s.coupon_eligible_subtotal,
          discount: s.discount, delivery_fee: s.delivery_fee, total: s.total, edited_at: new Date(),
        },
      });
      return { order_number: updated.order_number, status: updated.order_status, ...s };
    });
  },

  async place(input, ctx) {
    return strapi.db.transaction(async () => {
      const q = await this.compute(input, ctx, true);
      const s = q.summary;
      const phone = String(input.phone).replace(/\s/g, '');
      const name = String(input.customer_name).trim();

      for (const l of q.lines) {
        if (!(await this.takeStock(l.product.documentId, l.quantity))) {
          fail(q.m.soldMeanwhile(l.product.name), 'items', { product: l.slug, reason: 'stock' });
        }
      }

      if (q.coupon && s.discount > 0) {
        const used = Number(q.coupon.used_count || 0);
        const res = await strapi.db.query('api::coupon.coupon').updateMany({ where: { documentId: q.coupon.documentId, used_count: q.coupon.used_count ?? 0 }, data: { used_count: used + 1 } });
        if (!res || !res.count) fail(q.m.couponRace, 'coupon_code');
      }

      // customers are records by phone number, not accounts
      let customer = await strapi.documents('api::customer.customer').findFirst({ filters: { phone } });
      if (!customer) customer = await strapi.documents('api::customer.customer').create({ data: { name, phone } });

      let orderNumber;
      for (let i = 0; i < 10; i += 1) {
        orderNumber = q.cfg.prefix + String(10000 + Math.floor(Math.random() * 89999));
        const taken = await strapi.documents('api::order.order').findFirst({ filters: { order_number: orderNumber } });
        if (!taken) break;
      }

      const order = await strapi.documents('api::order.order').create({
        data: {
          order_number: orderNumber, customer: customer.documentId, customer_name: name, phone,
          governorate: rel(q.governorate.documentId, q.locale), area: String(input.area).trim().slice(0, 200), address: String(input.address).trim().slice(0, 1000),
          order_status: 'received',
          items: q.lines.map((l) => ({
            product: rel(l.product.documentId, q.locale), product_name: l.product.name, unit_price: l.unit_price,
            quantity: l.quantity, subscription_months: 0, line_total: l.line_total,
          })),
          samples: s.samples, coupon_code: s.coupon_code, subtotal: s.subtotal, coupon_eligible_subtotal: s.coupon_eligible_subtotal,
          discount: s.discount, delivery_fee: s.delivery_fee, total: s.total,
          notes: input.notes ? String(input.notes).slice(0, 1000) : null,
        },
      });

      return { order_number: order.order_number, status: order.order_status, ...s };
    });
  },
});
