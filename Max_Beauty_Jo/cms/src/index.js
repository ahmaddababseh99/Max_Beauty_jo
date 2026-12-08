'use strict';

const seed = require('./seed');
const runPatches = require('./seed/patches');
const syncStorefrontWebhook = require('./storefront-webhook');

module.exports = {
  register({ strapi }) {
    require('./category-guard')(strapi);
    // SEO box → canonical link: filled in with the page's address on every save (src/seo/canonical.js)
    require('./seo/canonical').register(strapi);
    // products, brands, categories: meta title + description written into the SEO box on save (src/seo/auto-fill.js)
    require('./seo/auto-fill').register(strapi);
  },

  // First start only: sets the public API permissions and loads the demo content.
  // Set SEED_DEMO=false in .env to start with an empty store.
  // Every start: makes sure the "refresh the site on Publish" webhook matches .env,
  // and applies pending content patches once.
  async bootstrap({ strapi }) {
    await seed(strapi);
    // before the patches, so a script that pauses the webhook (STOREFRONT_URL='') also pauses it for a long patch
    await syncStorefrontWebhook(strapi);
    await runPatches(strapi);
    if (!process.env.STOREFRONT_API_SECRET) {
      strapi.log.warn('[storefront] STOREFRONT_API_SECRET is not set: checkout endpoints accept direct calls. Set it in production.');
    }
  },
};
