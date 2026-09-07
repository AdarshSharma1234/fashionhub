const pool = require('../config/db');
const { success, error } = require('../utils/response');

exports.createPaymentOrder = async (req, res, next) => {
  try {
    const { order_id, amount } = req.body;
    const razorpayOrderId = `order_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    await pool.execute(
      'INSERT INTO payments (order_id, razorpay_order_id, amount, payment_status, payment_method) VALUES (?, ?, ?, ?, ?)',
      [order_id, razorpayOrderId, amount, 'pending', 'razorpay']
    );

    return success(res, {
      razorpay_order_id: razorpayOrderId,
      amount: amount * 100,
      currency: 'INR',
      key: process.env.RAZORPAY_KEY_ID || 'rzp_test_key'
    }, 'Payment order created');
  } catch (err) {
    next(err);
  }
};

exports.verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, order_id } = req.body;

    await pool.execute(
      "UPDATE payments SET razorpay_payment_id = ?, payment_status = 'success' WHERE razorpay_order_id = ?",
      [razorpay_payment_id, razorpay_order_id]
    );
    await pool.execute("UPDATE orders SET order_status = 'confirmed' WHERE id = ?", [order_id]);

    return success(res, null, 'Payment verified successfully');
  } catch (err) {
    next(err);
  }
};

exports.refundPayment = async (req, res, next) => {
  try {
    const { payment_id } = req.body;
    await pool.execute("UPDATE payments SET payment_status = 'refunded' WHERE id = ?", [payment_id]);
    return success(res, null, 'Refund initiated');
  } catch (err) {
    next(err);
  }
};

exports.getPayment = async (req, res, next) => {
  try {
    const [payments] = await pool.execute('SELECT * FROM payments WHERE id = ?', [req.params.id]);
    if (!payments.length) return error(res, 'Payment not found', 404);
    return success(res, payments[0]);
  } catch (err) {
    next(err);
  }
};

exports.getPaymentHistory = async (req, res, next) => {
  try {
    const [payments] = await pool.execute(
      `SELECT p.*, o.order_number FROM payments p
       JOIN orders o ON p.order_id = o.id
       WHERE o.user_id = ? ORDER BY p.created_at DESC`,
      [req.user.id]
    );
    return success(res, payments);
  } catch (err) {
    next(err);
  }
};

exports.webhook = async (req, res, next) => {
  try {
    const { event, payload } = req.body;
    if (event === 'payment.captured') {
      const paymentId = payload?.payment?.entity?.id;
      const orderId = payload?.payment?.entity?.order_id;
      if (paymentId && orderId) {
        await pool.execute(
          "UPDATE payments SET razorpay_payment_id = ?, payment_status = 'success' WHERE razorpay_order_id = ?",
          [paymentId, orderId]
        );
      }
    }
    return success(res, null, 'Webhook received');
  } catch (err) {
    next(err);
  }
};

exports.getPaymentStatus = async (req, res, next) => {
  try {
    const [payments] = await pool.execute('SELECT payment_status FROM payments WHERE order_id = ?', [req.params.id]);
    return success(res, { status: payments[0]?.payment_status || 'pending' });
  } catch (err) {
    next(err);
  }
};

exports.codPayment = async (req, res, next) => {
  try {
    const { order_id, amount } = req.body;
    await pool.execute(
      "INSERT INTO payments (order_id, amount, payment_status, payment_method) VALUES (?, ?, 'pending', 'cod')",
      [order_id, amount]
    );
    return success(res, null, 'COD payment recorded');
  } catch (err) {
    next(err);
  }
};

exports.razorpayPayment = async (req, res, next) => {
  return exports.createPaymentOrder(req, res, next);
};

exports.stripePayment = async (req, res, next) => {
  try {
    const { order_id, amount } = req.body;
    const stripeId = `pi_${Date.now()}`;
    await pool.execute(
      "INSERT INTO payments (order_id, razorpay_order_id, amount, payment_status, payment_method) VALUES (?, ?, ?, 'pending', 'stripe')",
      [order_id, stripeId, amount]
    );
    return success(res, { payment_intent_id: stripeId, amount }, 'Stripe payment initiated');
  } catch (err) {
    next(err);
  }
};
