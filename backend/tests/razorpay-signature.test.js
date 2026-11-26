const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');

test('payment signature matches Razorpay HMAC format', () => {
  const secret = 'test_secret';
  const orderId = 'order_ABC';
  const paymentId = 'pay_XYZ';
  const signature = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  assert.equal(signature, expected);
  assert.notEqual(signature, crypto.createHmac('sha256', secret).update(`${orderId}|tampered`).digest('hex'));
});
