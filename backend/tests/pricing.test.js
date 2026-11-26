const { test } = require('node:test');
const assert = require('node:assert/strict');
const { summarizeCart, applyCoupon, rupeesToPaise } = require('../services/pricing.service');

test('summarizeCart uses sale price from the catalog, not a client-supplied price', () => {
  const summary = summarizeCart([
    { product_id: 1, quantity: 2, price: 1000, sale_price: 800, client_price: 1 }
  ]);
  assert.equal(summary.subtotal, 1600);
  assert.equal(summary.itemCount, 2);
});

test('percentage coupon is capped by max_discount', () => {
  const discount = applyCoupon(5000, {
    discount_type: 'percentage',
    discount_value: 50,
    max_discount: 300
  });
  assert.equal(discount, 300);
});

test('rupees convert to paise without floating-point drift', () => {
  assert.equal(rupeesToPaise(1999.5), 199950);
});
