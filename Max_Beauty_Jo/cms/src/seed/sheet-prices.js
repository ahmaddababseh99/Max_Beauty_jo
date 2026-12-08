'use strict';

// The product sheet's price columns → Strapi's `price` and `discount_percent` (owner's request 2026-12-08: "move all
// prices with discount to Strapi … move everything correctly"). Used by scripts/import-prices.js. Pure, no Strapi;
// tested in tests/sheet-prices.test.js.
//
// The sheet has the price the customer pays ("السعر (د.أ)"), the price before the discount ("السعر قبل الخصم") and the
// discount as a whole number ("-20%"). Strapi keeps the price before the discount and the percentage, and works the
// paid price out as round2(price × (1 − percent ÷ 100)). So:
//   - no discount: price = the sheet's price, discount 0;
//   - a discount: price = the price before the discount, and the percentage that gives exactly the sheet's paid price,
//     in both places that round it (checkout's pricing.js and the storefront API). The sheet's whole number is used
//     when it gives that price; otherwise the closest percentage with the fewest decimals that does (the sheet rounds
//     12.57% down to "-12%", which would make the customer pay 15.05 instead of 14.95).
// Amounts are rounded to 2 decimals (the sheet has float noise such as 9.199999999999999). Prices are never invented:
// a row with no price gives null and the product is left as it is.

const { finalPrice, round } = require('../api/order/services/pricing');

/** the storefront API's rounding (src/api/storefront/controllers/storefront.js), which shows the price on the site */
const shownPrice = (price, percent) => Math.round(price * (1 - percent / 100) * 100) / 100;

/** "9.199999999999999" → 9.2; empty, zero, negative or not a number → null */
function money(value) {
  const n = Number(String(value ?? '').replace(/,/g, '').trim());
  return Number.isFinite(n) && n > 0 ? round(n) : null;
}

/** "-20%" → 20; "" or "-0%" → 0 */
function wholePercent(value) {
  const n = Math.abs(parseFloat(String(value ?? '').replace(/[%\s]/g, '')));
  return Number.isFinite(n) ? n : 0;
}

const gives = (price, percent, paid) => percent > 0 && percent < 100 && finalPrice(price, percent) === paid && shownPrice(price, percent) === paid;

/**
 * One product's sheet row → { price, discount_percent } for Strapi, or null when the sheet has no price.
 * @param {{ price?: string, old_price?: string, discount?: string }} row
 */
function sheetPrice(row) {
  const paid = money(row.price);
  if (!paid) return null;
  const before = money(row.old_price);
  // no discount, or a "before" price that isn't higher (e.g. 30.72 / 30.719 / "-0%")
  if (!before || before <= paid) return { price: paid, discount_percent: 0 };
  const whole = wholePercent(row.discount);
  if (gives(before, whole, paid)) return { price: before, discount_percent: whole };
  const exact = (1 - paid / before) * 100;
  for (const places of [0, 1, 2, 3, 4]) {
    const step = 10 ** -places;
    const base = Math.round(exact / step) * step;
    // the nearest candidates first: base, base ± 1 step, base ± 2 steps …
    for (let k = 0; k <= 5; k++) {
      for (const d of k ? [base - k * step, base + k * step] : [base]) {
        const percent = Number(d.toFixed(places));
        if (gives(before, percent, paid)) return { price: before, discount_percent: percent };
      }
    }
  }
  throw new Error(`no percentage turns ${before} into ${paid}`);
}

module.exports = { sheetPrice, money, wholePercent, shownPrice };
