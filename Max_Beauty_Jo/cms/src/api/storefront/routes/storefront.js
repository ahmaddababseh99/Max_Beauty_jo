'use strict';

// Read endpoints that give the storefront everything it renders, in the shape it uses.
// All of them read only published content, so a change goes live the moment you press Publish.
module.exports = {
  routes: [
    { method: 'GET', path: '/storefront/site', handler: 'api::storefront.storefront.site', config: { auth: false } },
    { method: 'GET', path: '/storefront/catalog', handler: 'api::storefront.storefront.catalog', config: { auth: false } },
    { method: 'GET', path: '/storefront/products/:slug', handler: 'api::storefront.storefront.product', config: { auth: false } },
    { method: 'GET', path: '/storefront/products/:slug/related', handler: 'api::storefront.storefront.related', config: { auth: false } },
  ],
};
