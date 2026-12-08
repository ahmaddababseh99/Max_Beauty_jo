'use strict';

const { createHash, timingSafeEqual } = require('crypto');

// Checkout, quote and order tracking are called only by the Next.js server (which validates input and
// rate-limits). With STOREFRONT_API_SECRET set, a direct call without the matching X-Storefront-Key header gets 403.
const digest = (s) => createHash('sha256').update(String(s)).digest();

module.exports = (policyContext) => {
  const expected = process.env.STOREFRONT_API_SECRET;
  if (!expected) return true; // not configured (a warning is logged at startup)
  const got = policyContext.request.header['x-storefront-key'];
  return typeof got === 'string' && timingSafeEqual(digest(got), digest(expected));
};
