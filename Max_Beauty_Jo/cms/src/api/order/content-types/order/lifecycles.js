'use strict';

// Orders added by hand from the admin panel get an order number automatically.
module.exports = {
  async beforeCreate(event) {
    const { data } = event.params;
    if (!data.order_number) {
      const s = await strapi.documents('api::store-setting.store-setting').findFirst();
      data.order_number = (s && s.order_number_prefix ? s.order_number_prefix : 'NA-') + String(10000 + Math.floor(Math.random() * 89999));
    }
  },
};
