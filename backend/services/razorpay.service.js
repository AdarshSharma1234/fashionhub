const crypto = require('crypto');
const Razorpay = require('razorpay');
const config = require('../config/config');

let client = null;

const isConfigured = () => Boolean(config.razorpay.keyId && config.razorpay.keySecret);

const getClient = () => {
  if (!isConfigured()) {
    const err = new Error('Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.');
    err.statusCode = 503;
    throw err;
  }
  if (!client) {
    client = new Razorpay({
      key_id: config.razorpay.keyId,
      key_secret: config.razorpay.keySecret
    });
  }
  return client;
};

const createRazorpayOrder = async ({ receipt, amountPaise, notes }) => {
  return getClient().orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt,
    notes: notes || {},
    payment_capture: 1
  });
};

const verifyPaymentSignature = (razorpayOrderId, razorpayPaymentId, razorpaySignature) => {
  const expected = crypto
    .createHmac('sha256', config.razorpay.keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
  const expectedBuf = Buffer.from(expected);
  const actualBuf = Buffer.from(razorpaySignature || '');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};

const verifyWebhookSignature = (rawBody, signature) => {
  const secret = config.razorpay.webhookSecret || config.razorpay.keySecret;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const expectedBuf = Buffer.from(expected);
  const actualBuf = Buffer.from(signature || '');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};

const refundPayment = async (razorpayPaymentId, amountPaise) => {
  return getClient().payments.refund(razorpayPaymentId, {
    amount: amountPaise,
    speed: 'normal'
  });
};

module.exports = {
  isConfigured,
  createRazorpayOrder,
  verifyPaymentSignature,
  verifyWebhookSignature,
  refundPayment
};
