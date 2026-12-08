'use strict';

// node --test tests/   (npm test)
const test = require('node:test');
const assert = require('node:assert/strict');
const { finalPrice, priceLines, orderTotal, round } = require('../src/api/order/services/pricing');

test('final price: 50 JD at 50% → 25', () => {
  assert.equal(finalPrice(50, 50), 25);
  assert.equal(finalPrice(18, 11), 16.02);
  assert.equal(finalPrice(9, 0), 9);
  assert.equal(round(1.005), 1.01);
});

test('coupon applies only to products without their own discount', () => {
  // A: 20 JD with its own 10% → 18; B: 14.5 JD, no discount; NADRA10 = 10%
  const r = priceLines([
    { slug: 'a', price: 20, discount_percent: 10, quantity: 1 },
    { slug: 'b', price: 14.5, discount_percent: 0, quantity: 1 },
  ], 10);
  assert.equal(r.subtotal, 32.5);
  assert.equal(r.eligibleSubtotal, 14.5);
  assert.equal(r.discount, 1.45); // 10% of B only
  assert.deepEqual(r.lines.map((l) => [l.coupon_eligible, l.coupon_discount, l.line_total_after_coupon]), [[false, 0, 18], [true, 1.45, 13.05]]);
});

test('discount is the sum of per-line rounded discounts', () => {
  const r = priceLines([
    { price: 3.33, discount_percent: 0, quantity: 1 },
    { price: 3.33, discount_percent: 0, quantity: 1 },
  ], 15);
  // each line: round(3.33 × 0.15) = 0.5 → 1.00 (not round(6.66 × 0.15) = 1.00 by chance; check per line)
  assert.deepEqual(r.lines.map((l) => l.coupon_discount), [0.5, 0.5]);
  assert.equal(r.discount, 1);
});

test('a cart of only discounted products has nothing a coupon can touch', () => {
  const r = priceLines([{ price: 30, discount_percent: 20, quantity: 2 }], 10);
  assert.equal(r.eligibleSubtotal, 0);
  assert.equal(r.discount, 0);
  assert.equal(r.subtotal, 48);
});

test('delivery fee is added last and never discounted', () => {
  const r = priceLines([{ price: 14.5, discount_percent: 0, quantity: 2 }], 10);
  assert.equal(orderTotal(r.subtotal, r.discount, 3.5), 29.6); // 29 − 2.90 + 3.50
  assert.equal(orderTotal(r.subtotal, r.discount, null), 26.1);
});

test('quantities multiply after the product discount', () => {
  const r = priceLines([{ price: 22, discount_percent: 0, quantity: 3 }, { price: 18, discount_percent: 11, quantity: 2 }], null);
  assert.equal(r.subtotal, 98.04);
  assert.equal(r.discount, 0);
});
