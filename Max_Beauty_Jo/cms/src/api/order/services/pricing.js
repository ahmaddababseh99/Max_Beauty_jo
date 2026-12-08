'use strict';

// Pure money rules for the cart (CLAUDE.md §6). No database access: unit-tested in tests/pricing.test.js.
//
//   subtotal          = Σ (price after the product's own discount × qty)
//   eligible_subtotal = Σ lines whose product has no discount of its own
//   discount          = Σ round(line_total × coupon% / 100) over those lines only
//   delivery_fee      = governorate fee, added last, never discounted
//   total             = subtotal − discount + delivery_fee

const round = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/** Price after the product's own discount. */
const finalPrice = (price, discountPercent) => round(Number(price) * (1 - Number(discountPercent || 0) / 100));

/**
 * @param {{ price:number, discount_percent:number, quantity:number }[]} lines
 * @param {number|null} couponPercent  null = no coupon
 */
function priceLines(lines, couponPercent = null) {
  const out = lines.map((l) => {
    const unit = finalPrice(l.price, l.discount_percent);
    const lineTotal = round(unit * l.quantity);
    const eligible = Number(l.discount_percent || 0) === 0;
    const couponDiscount = couponPercent && eligible ? round((lineTotal * Number(couponPercent)) / 100) : 0;
    return { ...l, unit_price: unit, line_total: lineTotal, coupon_eligible: eligible, coupon_discount: couponDiscount, line_total_after_coupon: round(lineTotal - couponDiscount) };
  });
  const subtotal = round(out.reduce((s, l) => s + l.line_total, 0));
  const eligibleSubtotal = round(out.filter((l) => l.coupon_eligible).reduce((s, l) => s + l.line_total, 0));
  const discount = round(out.reduce((s, l) => s + l.coupon_discount, 0));
  return { lines: out, subtotal, eligibleSubtotal, discount };
}

/** The delivery fee is added after every discount and is never discounted. */
const orderTotal = (subtotal, discount, deliveryFee) => round(subtotal - discount + (deliveryFee || 0));

module.exports = { round, finalPrice, priceLines, orderTotal };
