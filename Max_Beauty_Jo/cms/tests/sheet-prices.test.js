'use strict';

// node --test tests/   (npm test)
const test = require('node:test');
const assert = require('node:assert/strict');
const { sheetPrice, money, wholePercent, shownPrice } = require('../src/seed/sheet-prices');
const { finalPrice } = require('../src/api/order/services/pricing');

const pays = (r) => finalPrice(r.price, r.discount_percent);

test('no discount: the sheet price, discount 0', () => {
  assert.deepEqual(sheetPrice({ price: '5.5', old_price: '', discount: '' }), { price: 5.5, discount_percent: 0 });
  assert.deepEqual(sheetPrice({ price: '9.199999999999999' }), { price: 9.2, discount_percent: 0 });
});

test('a discount whose whole number gives the sheet price keeps it', () => {
  // Chicco nightlight: 27.30 before, 21.84 paid, "-20%"
  assert.deepEqual(sheetPrice({ price: '21.84', old_price: '27.3', discount: '-20%' }), { price: 27.3, discount_percent: 20 });
  assert.deepEqual(sheetPrice({ price: '6.96', old_price: '8.699999999999999', discount: '-20%' }), { price: 8.7, discount_percent: 20 });
});

test('a rounded-down sheet percentage: the percentage that gives exactly the paid price', () => {
  // Palmer's: 17.10 before, 14.95 paid; the sheet says "-12%" (12% would charge 15.05)
  const r = sheetPrice({ price: '14.95', old_price: '17.1', discount: '-12%' });
  assert.equal(r.price, 17.1);
  assert.equal(pays(r), 14.95);
  assert.equal(shownPrice(r.price, r.discount_percent), 14.95);
  assert.equal(r.discount_percent, 12.6); // the fewest decimals that work
  for (const [paid, before, d] of [['14.41', '16.95', '-14%'], ['12.56', '17.95', '-30%'], ['11.1', '13.87', '-19%'], ['42.95', '55.5', '-22%'], ['3.36', '3.95', '-14%']]) {
    const x = sheetPrice({ price: paid, old_price: before, discount: d });
    assert.equal(x.price, Number(before));
    assert.equal(pays(x), Number(paid), `${before} → ${paid}`);
    assert.equal(shownPrice(x.price, x.discount_percent), Number(paid), `${before} → ${paid} on the site`);
  }
});

test('a "before" price that is not higher means no discount', () => {
  assert.deepEqual(sheetPrice({ price: '30.72', old_price: '30.719', discount: '-0%' }), { price: 30.72, discount_percent: 0 });
  assert.deepEqual(sheetPrice({ price: '10', old_price: '8', discount: '-20%' }), { price: 10, discount_percent: 0 });
});

test('no price in the sheet: nothing (prices are never invented)', () => {
  assert.equal(sheetPrice({ price: '', old_price: '12', discount: '-10%' }), null);
  assert.equal(sheetPrice({ price: '0' }), null);
  assert.equal(sheetPrice({}), null);
});

test('helpers', () => {
  assert.equal(money('1,250.5'), 1250.5);
  assert.equal(money('-3'), null);
  assert.equal(money('abc'), null);
  assert.equal(wholePercent('-35%'), 35);
  assert.equal(wholePercent(''), 0);
});
