const { test } = require('node:test');
const assert = require('node:assert/strict');
const { canTransition } = require('../services/orderStatus.service');

test('allows confirmed -> processing and rejects delivered -> pending', () => {
  assert.equal(canTransition('confirmed', 'processing'), true);
  assert.equal(canTransition('delivered', 'pending'), false);
  assert.equal(canTransition('pending', 'cancelled'), true);
  assert.equal(canTransition('cancelled', 'confirmed'), false);
});
