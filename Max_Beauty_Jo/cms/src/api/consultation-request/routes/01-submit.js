'use strict';

// The storefront's consultation form (with an optional skin photo), called by the Next.js server only.
module.exports = {
  routes: [
    { method: 'POST', path: '/consultation/submit', handler: 'api::consultation-request.consultation-request.submit', config: { auth: false, policies: ['global::storefront-key'] } },
  ],
};
