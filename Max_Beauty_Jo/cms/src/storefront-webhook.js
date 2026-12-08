'use strict';

// Registers (or updates) the webhook that tells the Next.js storefront to refresh after a change.
// Configured from .env so nobody has to set it up by hand in Settings → Webhooks:
//   STOREFRONT_URL=http://localhost:3000
//   STOREFRONT_REVALIDATE_SECRET=<same value as REVALIDATE_SECRET in web/.env>
// Runs on every start, so changing the URL or the secret in .env takes effect after a restart.

const NAME = 'Storefront revalidate';
// update/create/delete cover the types without Draft & Publish (governorates, coupons, store settings…)
const EVENTS = ['entry.create', 'entry.update', 'entry.delete', 'entry.publish', 'entry.unpublish', 'media.create', 'media.update', 'media.delete'];

module.exports = async function syncStorefrontWebhook(strapi) {
  const base = process.env.STOREFRONT_URL;
  const secret = process.env.STOREFRONT_REVALIDATE_SECRET;
  const store = strapi.get('webhookStore');
  const runner = strapi.get('webhookRunner');
  const existing = (await store.findWebhooks()).find((w) => w.name === NAME);

  if (!base || !secret) {
    strapi.log.warn('[storefront] STOREFRONT_URL or STOREFRONT_REVALIDATE_SECRET is not set: the site will not refresh on Publish.');
    if (existing && existing.isEnabled) {
      const off = await store.updateWebhook(existing.id, { ...existing, isEnabled: false });
      runner.update(off);
    }
    return;
  }

  const data = {
    name: NAME,
    url: `${base.replace(/\/+$/, '')}/api/revalidate`,
    headers: { Authorization: `Bearer ${secret}` },
    events: EVENTS,
    isEnabled: true,
  };

  if (!existing) {
    runner.add(await store.createWebhook(data));
    strapi.log.info(`[storefront] webhook created → ${data.url}`);
    return;
  }
  const same = existing.url === data.url && existing.isEnabled && existing.headers?.Authorization === data.headers.Authorization
    && EVENTS.every((e) => existing.events.includes(e)) && existing.events.length === EVENTS.length;
  if (!same) {
    runner.update(await store.updateWebhook(existing.id, { ...existing, ...data }));
    strapi.log.info(`[storefront] webhook updated → ${data.url}`);
  }
};
