'use strict';

const { factories } = require('@strapi/strapi');

const body = (ctx) => (ctx.request.body && ctx.request.body.data) || ctx.request.body || {};

module.exports = factories.createCoreController('api::order.order', ({ strapi }) => {
  const svc = () => strapi.service('api::order.checkout');
  const handle = async (ctx, fn) => {
    try {
      ctx.body = { data: await fn() };
    } catch (e) {
      if (e instanceof svc().CheckoutError) {
        ctx.status = 400;
        ctx.body = { data: null, error: { status: 400, name: 'CheckoutError', message: e.message, details: { field: e.field, ...(e.details || {}) } } };
        return;
      }
      throw e;
    }
  };

  return {
    // POST /api/checkout/quote  → server-calculated totals for the cart (no order is created)
    // With `edit: { number, phone }` it quotes changes to a placed order: what that order already holds counts as
    // available stock, and the order's own coupon stays applied.
    async quote(ctx) {
      await handle(ctx, async () => {
        const input = body(ctx);
        const edit = input.edit ? await svc().loadEditable(input.edit.number, input.edit.phone, input.locale) : null;
        return (await svc().compute(input, ctx, false, edit)).summary;
      });
    },

    // POST /api/checkout  → validates everything and creates the order
    async checkout(ctx) {
      await handle(ctx, () => svc().place(body(ctx), ctx));
    },

    // POST /api/orders/:number/edit  { phone, items, governorate, area, address } → saves the customer's changes
    // to the same order, only while it is "received" or "preparing"
    async edit(ctx) {
      await handle(ctx, () => svc().edit(ctx.params.number, body(ctx), ctx));
    },

    // GET /api/orders/track/:number?phone=07XXXXXXXX&locale=en|ar
    // Governorate and product names come in the requested language (the order keeps the names it was placed with
    // as a fallback, for products deleted since).
    async track(ctx) {
      const phone = String(ctx.query.phone || '').replace(/\s/g, '');
      let locale;
      try {
        locale = svc().localeOf(ctx.query.locale);
      } catch (e) {
        return ctx.badRequest(e.message, { field: 'locale' });
      }
      const order = await strapi.documents('api::order.order').findFirst({
        filters: { order_number: String(ctx.params.number || '') },
        populate: { governorate: { fields: ['name', 'documentId'] }, items: { populate: { product: { fields: ['slug', 'name'] } } } },
      });
      if (!order || order.phone !== phone) return ctx.notFound(locale === 'ar' ? 'الطلب غير موجود' : 'Order not found');
      const govId = order.governorate && order.governorate.documentId;
      const gov = govId ? await strapi.documents('api::governorate.governorate').findFirst({ locale, filters: { documentId: govId }, fields: ['name'] }) : null;
      const productIds = [...new Set((order.items || []).map((i) => i.product && i.product.documentId).filter(Boolean))];
      const names = new Map(productIds.length
        ? (await strapi.documents('api::product.product').findMany({ locale, status: 'published', filters: { documentId: { $in: productIds } }, fields: ['name'], limit: productIds.length }))
          .map((p) => [p.documentId, p.name])
        : []);
      ctx.body = {
        data: {
          order_number: order.order_number, status: order.order_status, payment: 'cash_on_delivery',
          governorate: gov ? gov.name : order.governorate && order.governorate.name, subtotal: order.subtotal, coupon_code: order.coupon_code,
          discount: order.discount, delivery_fee: order.delivery_fee, total: order.total, created_at: order.createdAt,
          items: (order.items || []).map((i) => ({
            slug: i.product && i.product.slug, name: (i.product && names.get(i.product.documentId)) || i.product_name, quantity: i.quantity, line_total: i.line_total,
          })),
          // the customer may change the order until it leaves with the courier; these prefill the edit form
          editable: ['received', 'preparing'].includes(order.order_status),
          edited_at: order.edited_at || null,
          customer_name: order.customer_name, governorate_id: order.governorate && order.governorate.documentId,
          area: order.area || '', address: order.address || '',
        },
      };
    },
  };
});
