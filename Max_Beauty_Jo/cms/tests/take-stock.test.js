'use strict';

// node --test tests/   (npm test)
// An order takes stock off a product's draft and published rows, in every language (the stock is shared by the
// English and Arabic versions). The admin must keep showing a published
// product as "Published" afterwards (not "Modified"), and a product with real unpublished edits as "Modified".
// The status is computed with Strapi's own function, and the fake database applies Strapi's own timestamps
// subscriber (it overwrites updatedAt on update(), keeps ours on updateMany()), with a clock that moves 1 ms on
// every database call, so the test catches writes that land in different milliseconds.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const checkoutService = require('../src/api/order/services/checkout');
const documentMetadata = require(path.join(__dirname, '../node_modules/@strapi/content-manager/dist/server/services/document-metadata.js'));

const { timestampsLifecyclesSubscriber: stamps } = require(path.join(__dirname, '../node_modules/@strapi/database/dist/lifecycles/subscribers/timestamps.js'));

const { getStatus } = documentMetadata({ strapi: {} });
test.beforeEach(() => test.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-04T01:00:00.000Z') }));
test.afterEach(() => test.mock.timers.reset());
const tick = () => test.mock.timers.tick(1);
const adminStatus = (rows, locale) => {
  const mine = locale ? rows.filter((r) => r.locale === locale) : rows;
  const draft = mine.find((r) => !r.publishedAt);
  const published = mine.find((r) => r.publishedAt);
  return getStatus(draft, [published]);
};

/** In-memory stand-in for strapi.db.query(product) with the calls takeStock uses. */
function fakeStrapi(rows) {
  const match = (row, where) =>
    Object.entries(where).every(([k, v]) => {
      if (v && typeof v === 'object' && '$notNull' in v) return row[k] != null;
      if (v && typeof v === 'object' && '$null' in v) return row[k] == null;
      return row[k] === v;
    });
  const query = {
    async findOne({ where }) { tick(); const r = rows.find((x) => match(x, where)); return r ? { ...r } : null; },
    async findMany({ where }) { tick(); return rows.filter((x) => match(x, where)).sort((a, b) => a.id - b.id).map((r) => ({ ...r })); },
    async updateMany({ where, data }) {
      tick();
      const params = { where, data: { ...data } };
      stamps.beforeUpdateMany({ params });
      const hit = rows.filter((x) => match(x, where));
      hit.forEach((x) => Object.assign(x, params.data));
      return { count: hit.length };
    },
    async update({ where, data }) {
      tick();
      const params = { where, data: { ...data } };
      stamps.beforeUpdate({ params });
      const r = rows.find((x) => match(x, where));
      Object.assign(r, params.data);
      return r;
    },
  };
  return { db: { query: () => query } };
}

const product = ({ draftAt, publishedAt, qty = 10, locale = 'ar', ids = [1, 2] }) => [
  { id: ids[0], documentId: 'p1', locale, publishedAt: null, quantity: qty, updatedAt: new Date(draftAt) },
  { id: ids[1], documentId: 'p1', locale, publishedAt: new Date(publishedAt), quantity: qty, updatedAt: new Date(publishedAt) },
];
// the same product in Arabic (rows 1, 2) and English (rows 3, 4)
const bilingual = ({ ar, en, qty = 10 }) => [...product({ ...ar, qty, locale: 'ar' }), ...product({ ...en, qty, locale: 'en', ids: [3, 4] })];

async function order(rows, n) {
  global.strapi = fakeStrapi(rows);
  try { return await checkoutService({ strapi: global.strapi }).takeStock('p1', n); } finally { delete global.strapi; }
}

async function giveBack(rows, n) {
  global.strapi = fakeStrapi(rows);
  try { return await checkoutService({ strapi: global.strapi }).giveStock('p1', n); } finally { delete global.strapi; }
}

test('just published (published row a few ms newer than the draft) stays Published after an order', async () => {
  const rows = product({ draftAt: '2026-12-04T00:12:04.400Z', publishedAt: '2026-12-04T00:12:04.470Z' });
  assert.equal(adminStatus(rows), 'published');
  assert.equal(await order(rows, 3), true);
  assert.deepEqual(rows.map((r) => r.quantity), [7, 7]);
  assert.equal(adminStatus(rows), 'published');
});

test('draft and published with the same time stay Published after an order', async () => {
  const rows = product({ draftAt: '2026-12-04T00:00:00.000Z', publishedAt: '2026-12-04T00:00:00.000Z' });
  assert.equal(await order(rows, 1), true);
  assert.deepEqual(rows.map((r) => r.quantity), [9, 9]);
  assert.equal(adminStatus(rows), 'published');
});

test('several orders in a row keep it Published', async () => {
  const rows = product({ draftAt: '2026-12-04T00:00:00.000Z', publishedAt: '2026-12-04T00:00:01.000Z' });
  for (let i = 0; i < 4; i += 1) assert.equal(await order(rows, 2), true);
  assert.deepEqual(rows.map((r) => r.quantity), [2, 2]);
  assert.equal(adminStatus(rows), 'published');
});

test('a product with real unpublished edits stays Modified after an order', async () => {
  const rows = product({ draftAt: '2026-12-04T00:05:00.000Z', publishedAt: '2026-12-04T00:00:00.000Z' });
  assert.equal(adminStatus(rows), 'modified');
  assert.equal(await order(rows, 1), true);
  assert.deepEqual(rows.map((r) => r.quantity), [9, 9]);
  assert.equal(adminStatus(rows), 'modified');
});

test('an edited order giving pieces back keeps the product Published', async () => {
  const rows = product({ draftAt: '2026-12-04T00:12:04.400Z', publishedAt: '2026-12-04T00:12:04.470Z', qty: 5 });
  assert.equal(await order(rows, 2), true);
  assert.equal(await giveBack(rows, 1), true);
  assert.deepEqual(rows.map((r) => r.quantity), [4, 4]);
  assert.equal(adminStatus(rows), 'published');
});

test('a product with unpublished edits stays Modified when pieces are given back', async () => {
  const rows = product({ draftAt: '2026-12-04T00:05:00.000Z', publishedAt: '2026-12-04T00:00:00.000Z' });
  assert.equal(await giveBack(rows, 2), true);
  assert.deepEqual(rows.map((r) => r.quantity), [12, 12]);
  assert.equal(adminStatus(rows), 'modified');
});

test('not enough stock: nothing changes', async () => {
  const rows = product({ draftAt: '2026-12-04T00:00:00.000Z', publishedAt: '2026-12-04T00:00:00.000Z', qty: 2 });
  const before = JSON.stringify(rows);
  assert.equal(await order(rows, 3), false);
  assert.equal(JSON.stringify(rows), before);
});

test('someone else bought it first (stock changed after it was read): the order is refused', async () => {
  const rows = product({ draftAt: '2026-12-04T00:00:00.000Z', publishedAt: '2026-12-04T00:00:00.000Z' });
  global.strapi = fakeStrapi(rows);
  const svc = checkoutService({ strapi: global.strapi });
  const q = global.strapi.db.query();
  const findMany = q.findMany;
  q.findMany = async (args) => { const r = await findMany(args); rows[1].quantity = 0; return r; };
  try { assert.equal(await svc.takeStock('p1', 1), false); } finally { delete global.strapi; }
  assert.equal(rows[0].quantity, 10);
});

test('English and Arabic: an order takes the stock off both languages, and both stay Published', async () => {
  const rows = bilingual({
    ar: { draftAt: '2026-12-04T00:12:04.400Z', publishedAt: '2026-12-04T00:12:04.470Z' },
    en: { draftAt: '2026-12-04T00:12:05.400Z', publishedAt: '2026-12-04T00:12:05.410Z' },
  });
  assert.equal(await order(rows, 3), true);
  assert.deepEqual(rows.map((r) => r.quantity), [7, 7, 7, 7]);
  assert.equal(adminStatus(rows, 'ar'), 'published');
  assert.equal(adminStatus(rows, 'en'), 'published');
});

test('English and Arabic: unpublished English edits stay Modified, Arabic stays Published', async () => {
  const rows = bilingual({
    ar: { draftAt: '2026-12-04T00:00:00.000Z', publishedAt: '2026-12-04T00:00:00.000Z' },
    en: { draftAt: '2026-12-04T00:05:00.000Z', publishedAt: '2026-12-04T00:00:00.000Z' },
  });
  assert.equal(await order(rows, 2), true);
  assert.equal(await giveBack(rows, 1), true);
  assert.deepEqual(rows.map((r) => r.quantity), [9, 9, 9, 9]);
  assert.equal(adminStatus(rows, 'ar'), 'published');
  assert.equal(adminStatus(rows, 'en'), 'modified');
});

test('English and Arabic: not enough stock changes no language', async () => {
  const rows = bilingual({
    ar: { draftAt: '2026-12-04T00:00:00.000Z', publishedAt: '2026-12-04T00:00:00.000Z' },
    en: { draftAt: '2026-12-04T00:00:00.000Z', publishedAt: '2026-12-04T00:00:00.000Z' },
    qty: 1,
  });
  const before = JSON.stringify(rows);
  assert.equal(await order(rows, 2), false);
  assert.equal(JSON.stringify(rows), before);
});
