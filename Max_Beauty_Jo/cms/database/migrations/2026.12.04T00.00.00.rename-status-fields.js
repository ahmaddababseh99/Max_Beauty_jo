'use strict';

// Strapi 5 uses "status" for draft/published, and the admin content manager drops an attribute with that name:
// order and consultation statuses could not be seen or changed in the admin. They are renamed to
// order_status / request_status; this copies the existing values before the schema sync removes the old column.
const RENAMES = [
  ['orders', 'order_status'],
  ['consultation_requests', 'request_status'],
];

module.exports = {
  async up(knex) {
    for (const [table, column] of RENAMES) {
      if (!(await knex.schema.hasTable(table))) continue;
      if (!(await knex.schema.hasColumn(table, 'status')) || (await knex.schema.hasColumn(table, column))) continue;
      await knex.schema.alterTable(table, (t) => t.string(column));
      await knex(table).update({ [column]: knex.ref('status') });
    }
  },
};
