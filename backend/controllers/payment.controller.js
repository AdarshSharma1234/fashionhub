const pool = require('../config/db');
const { success, error } = require('../utils/response');
const { transition, recordHistory } = require('../services/orderStatus.service');
const { restoreStock } = require('../services/inventory.service');
const {
  isConfigured,
  createRazorpayOrder,
  verifyPaymentSignature,
  verifyWebhookSignature,
  refundPayment
} = require('../services/razorpay.service');
const { rupeesToPaise } = require('../services/pricing.service');
const { sendOrderConfirmation } = require('../services/email.service');

const markOrderPaid = async (connection, order, paymentId, paymentIdRzp, signature) => {
  await connection.execute(
    `UPDATE payments
     SET razorpay_payment_id = ?, razorpay_signature = ?, payment_status = 'success'
     WHERE id = ? AND payment_status <> 'success'`,
    [paymentIdRzp || null, signature || null, paymentId]
  );
  await connection.execute(
    "UPDATE orders SET payment_status = 'paid' WHERE id = ?",
    [order.id]
  );
  if (order.order_status === 'pending') {
    await transition(connection, {
      orderId: order.id,
      toStatus: 'confirmed',
      note: 'Payment verified'
    });
  }
};

exports.createPaymentOrder = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const { order_id } = req.body;
    if (!order_id) return error(res, 'order_id is required', 400);
    if (!isConfigured()) {
      return error(res, 'Razorpay is not configured on the server', 503);
    }

    const [orders] = await connection.execute(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [order_id, req.user.id]
    );
    if (!orders.length) return error(res, 'Order not found', 404);
    const order = orders[0];
    if (order.payment_method !== 'razorpay') {
      return error(res, 'Order is not an online payment order', 400);
    }
    if (order.payment_status === 'paid') {
      return error(res, 'Order is already paid', 400);
    }

    const amountPaise = rupeesToPaise(order.total_amount);
    const rzpOrder = await createRazorpayOrder({
      receipt: order.order_number,
      amountPaise,
      notes: { order_id: String(order.id), user_id: String(req.user.id) }
    });

    const [existing] = await connection.execute(
      'SELECT id FROM payments WHERE order_id = ? AND payment_method = ? LIMIT 1',
      [order.id, 'razorpay']
    );
    if (existing.length) {
      await connection.execute(
        `UPDATE payments SET razorpay_order_id = ?, amount = ?, payment_status = 'pending'
         WHERE id = ?`,
        [rzpOrder.id, order.total_amount, existing[0].id]
      );
    } else {
      await connection.execute(
        `INSERT INTO payments (order_id, razorpay_order_id, amount, payment_status, payment_method)
         VALUES (?, ?, ?, 'pending', 'razorpay')`,
        [order.id, rzpOrder.id, order.total_amount]
      );
    }

    return success(res, {
      key: process.env.RAZORPAY_KEY_ID,
      razorpay_order_id: rzpOrder.id,
      amount: amountPaise,
      currency: 'INR',
      order_id: order.id,
      order_number: order.order_number
    }, 'Payment order created');
  } catch (err) {
    next(err);
  } finally {
    connection.release();
  }
};

exports.verifyPayment = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return error(res, 'Payment signature payload is required', 400);
    }
    if (!verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
      return error(res, 'Invalid payment signature', 400);
    }

    await connection.beginTransaction();
    const [payments] = await connection.execute(
      `SELECT p.*, o.user_id, o.order_status, o.order_number, o.total_amount, o.payment_method, o.payment_status AS order_payment_status
       FROM payments p JOIN orders o ON o.id = p.order_id
       WHERE p.razorpay_order_id = ? FOR UPDATE`,
      [razorpay_order_id]
    );
    if (!payments.length) {
      await connection.rollback();
      return error(res, 'Payment not found', 404);
    }
    const payment = payments[0];
    if (req.user.role === 'customer' && payment.user_id !== req.user.id) {
      await connection.rollback();
      return error(res, 'Forbidden', 403);
    }

    if (payment.payment_status !== 'success') {
      await markOrderPaid(connection, {
        id: payment.order_id,
        order_status: payment.order_status
      }, payment.id, razorpay_payment_id, razorpay_signature);
    }

    await connection.commit();

    const [users] = await pool.execute('SELECT email FROM users WHERE id = ?', [payment.user_id]);
    if (users[0]?.email) {
      sendOrderConfirmation({
        to: users[0].email,
        orderNumber: payment.order_number,
        total: payment.total_amount,
        paymentMethod: 'razorpay'
      }).catch(() => {});
    }

    return success(res, { order_id: payment.order_id, already_processed: payment.payment_status === 'success' },
      'Payment verified successfully');
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.webhook = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const signature = req.headers['x-razorpay-signature'];
    const raw = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
    if (!verifyWebhookSignature(raw, signature)) {
      return error(res, 'Invalid webhook signature', 400);
    }

    const event = req.body || {};
    const eventId = event.payload?.payment?.entity?.id
      || event.payload?.refund?.entity?.id
      || event.id
      || `evt_${Date.now()}`;
    const eventType = event.event || 'unknown';

    await connection.beginTransaction();
    try {
      await connection.execute(
        `INSERT INTO webhook_events (provider, event_id, event_type, payload, processed)
         VALUES ('razorpay', ?, ?, ?, 0)`,
        [String(eventId), eventType, JSON.stringify(event)]
      );
    } catch (dup) {
      if (dup.code === 'ER_DUP_ENTRY') {
        await connection.rollback();
        return success(res, { duplicate: true }, 'Event already processed');
      }
      throw dup;
    }

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const entity = event.payload?.payment?.entity || {};
      const rzpOrderId = entity.order_id;
      const rzpPaymentId = entity.id;
      if (rzpOrderId) {
        const [payments] = await connection.execute(
          `SELECT p.*, o.order_status FROM payments p
           JOIN orders o ON o.id = p.order_id
           WHERE p.razorpay_order_id = ? FOR UPDATE`,
          [rzpOrderId]
        );
        if (payments.length && payments[0].payment_status !== 'success') {
          await markOrderPaid(connection, {
            id: payments[0].order_id,
            order_status: payments[0].order_status
          }, payments[0].id, rzpPaymentId, signature);
        }
      }
    }

    if (eventType === 'payment.failed') {
      const entity = event.payload?.payment?.entity || {};
      await connection.execute(
        `UPDATE payments SET payment_status = 'failed', failure_reason = ?
         WHERE razorpay_order_id = ? AND payment_status = 'pending'`,
        [entity.error_description || 'payment.failed', entity.order_id || null]
      );
      await connection.execute(
        `UPDATE orders o JOIN payments p ON p.order_id = o.id
         SET o.payment_status = 'failed'
         WHERE p.razorpay_order_id = ? AND o.payment_status = 'pending'`,
        [entity.order_id || null]
      );
    }

    if (eventType === 'refund.processed') {
      const entity = event.payload?.refund?.entity || {};
      await connection.execute(
        `UPDATE payments SET payment_status = 'refunded', refund_id = ?, refund_amount = ?
         WHERE razorpay_payment_id = ?`,
        [entity.id || null, (entity.amount || 0) / 100, entity.payment_id || null]
      );
      await connection.execute(
        `UPDATE orders o JOIN payments p ON p.order_id = o.id
         SET o.payment_status = 'refunded'
         WHERE p.razorpay_payment_id = ?`,
        [entity.payment_id || null]
      );
    }

    await connection.execute(
      "UPDATE webhook_events SET processed = 1 WHERE provider = 'razorpay' AND event_id = ?",
      [String(eventId)]
    );
    await connection.commit();
    return success(res, null, 'Webhook received');
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.refundPayment = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const { payment_id, amount } = req.body;
    const [payments] = await connection.execute(
      `SELECT p.*, o.order_status FROM payments p JOIN orders o ON o.id = p.order_id WHERE p.id = ?`,
      [payment_id]
    );
    if (!payments.length) return error(res, 'Payment not found', 404);
    const payment = payments[0];
    if (payment.payment_status !== 'success') {
      return error(res, 'Only successful payments can be refunded', 400);
    }

    const refundAmt = amount != null ? Number(amount) : Number(payment.amount);
    if (isConfigured() && payment.razorpay_payment_id) {
      const rzpRefund = await refundPayment(payment.razorpay_payment_id, rupeesToPaise(refundAmt));
      await connection.execute(
        `UPDATE payments SET payment_status = 'refunded', refund_id = ?, refund_amount = ? WHERE id = ?`,
        [rzpRefund.id, refundAmt, payment.id]
      );
    } else {
      await connection.execute(
        `UPDATE payments SET payment_status = 'refunded', refund_amount = ? WHERE id = ?`,
        [refundAmt, payment.id]
      );
    }

    await connection.beginTransaction();
    await connection.execute("UPDATE orders SET payment_status = 'refunded' WHERE id = ?", [payment.order_id]);
    if (['delivered', 'returned', 'confirmed', 'processing', 'shipped'].includes(payment.order_status)) {
      try {
        await transition(connection, {
          orderId: payment.order_id,
          toStatus: 'refunded',
          changedBy: req.user.id,
          note: 'Admin refund'
        });
      } catch {
        await recordHistory(connection, {
          orderId: payment.order_id,
          fromStatus: payment.order_status,
          toStatus: 'refunded',
          changedBy: req.user.id,
          note: 'Refund recorded'
        });
      }
    }
    await connection.commit();
    return success(res, null, 'Refund processed');
  } catch (err) {
    try { await connection.rollback(); } catch { /* ignore */ }
    next(err);
  } finally {
    connection.release();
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

exports.getPaymentStatus = async (req, res, next) => {
  try {
    const [payments] = await pool.execute(
      'SELECT payment_status FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1',
      [req.params.id]
    );
    return success(res, { status: payments[0]?.payment_status || 'pending' });
  } catch (err) {
    next(err);
  }
};

exports.cancelUnpaid = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [orders] = await connection.execute(
      "SELECT * FROM orders WHERE id = ? AND user_id = ? AND payment_method = 'razorpay' AND payment_status = 'pending' FOR UPDATE",
      [req.body.order_id, req.user.id]
    );
    if (!orders.length) {
      await connection.rollback();
      return error(res, 'Unpaid order not found', 404);
    }
    const [items] = await connection.execute('SELECT * FROM order_items WHERE order_id = ?', [orders[0].id]);
    for (const item of items) {
      await restoreStock(connection, item, orders[0].id, req.user.id);
    }
    await transition(connection, {
      orderId: orders[0].id,
      toStatus: 'cancelled',
      changedBy: req.user.id,
      note: 'Payment cancelled by customer'
    });
    await connection.execute("UPDATE orders SET payment_status = 'failed' WHERE id = ?", [orders[0].id]);
    await connection.execute(
      "UPDATE payments SET payment_status = 'failed', failure_reason = 'cancelled' WHERE order_id = ? AND payment_status = 'pending'",
      [orders[0].id]
    );
    await connection.commit();
    return success(res, null, 'Payment cancelled');
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};
