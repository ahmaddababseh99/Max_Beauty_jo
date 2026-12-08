'use strict';

// Storefront checkout endpoints, called by the Next.js server only (shared secret, see src/policies/storefront-key.js).
// The core /api/orders routes stay private (admin + API tokens only).
module.exports = {
  routes: [
    { method: 'POST', path: '/checkout/quote', handler: 'api::order.order.quote', config: { auth: false, policies: ['global::storefront-key'] } },
    { method: 'POST', path: '/checkout', handler: 'api::order.order.checkout', config: { auth: false, policies: ['global::storefront-key'] } },
    { method: 'POST', path: '/orders/:number/edit', handler: 'api::order.order.edit', config: { auth: false, policies: ['global::storefront-key'] } },
    { method: 'GET', path: '/orders/track/:number', handler: 'api::order.order.track', config: { auth: false, policies: ['global::storefront-key'] } },
  ],
};
