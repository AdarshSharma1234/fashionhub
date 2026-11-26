const pool = require('../config/db');
const { success, error, paginate } = require('../utils/response');
const { generateOrderNumber } = require('../utils/token');
const { getFileUrl, getPagination } = require('../utils/helpers');
const { summarizeCart } = require('../services/pricing.service');
const { decrementStock, restoreStock } = require('../services/inventory.service');
const { transition, recordHistory } = require('../services/orderStatus.service');
const { isConfigured, createRazorpayOrder } = require('../services/razorpay.service');
const { rupeesToPaise } = require('../services/pricing.service');
const { sendOrderConfirmation } = require('../services/email.service');

const getOrderDetails = async (orderId) => {
  const [orders] = await pool.execute(
    `SELECT o.*, a.full_name, a.mobile, a.address_line1, a.city, a.state, a.pincode,
      u.first_name, u.last_name, u.email
     FROM orders o
     JOIN addresses a ON o.address_id = a.id
     JOIN users u ON o.user_id = u.id
     WHERE o.id = ?`,
    [orderId]
  );
  if (!orders.length) return null;
  const [items] = await pool.execute(
    `SELECT oi.*, p.product_name AS catalog_name, p.thumbnail
     FROM order_items oi JOIN products p ON oi.product_id = p.id
     WHERE oi.order_id = ?`,
    [orderId]
  );
  const [history] = await pool.execute(
    'SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC',
    [orderId]
  );
  return { ...orders[0], items, history };
};

const loadCoupon = async (connection, couponCode, subtotal) => {
  if (!couponCode) return null;
  const [coupons] = await connection.execute(
    `SELECT * FROM coupons
     WHERE coupon_code = ? AND status = 1 AND start_date <= CURDATE() AND end_date >= CURDATE()`,
    [couponCode]
  );
  if (!coupons.length) {
    const err = new Error('Invalid or expired coupon');
    err.statusCode = 400;
    throw err;
  }
  const coupon = coupons[0];
  if (Number(subtotal) < Number(coupon.min_order_amount)) {
    const err = new Error(`Minimum order amount is ₹${coupon.min_order_amount}`);
    err.statusCode = 400;
    throw err;
  }
  return coupon;
};

exports.createOrder = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const { address_id, payment_method, coupon_code } = req.body;
    if (!address_id) {
      await connection.rollback();
      return error(res, 'Delivery address is required', 400);
    }
    if (!['cod', 'razorpay'].includes(payment_method)) {
      await connection.rollback();
      return error(res, 'Unsupported payment method', 400);
    }

    const [addresses] = await connection.execute(
      'SELECT id FROM addresses WHERE id = ? AND user_id = ?',
      [address_id, req.user.id]
    );
    if (!addresses.length) {
      await connection.rollback();
      return error(res, 'Invalid delivery address', 400);
    }

    const [cartItems] = await connection.execute(
      `SELECT c.*, p.price, p.sale_price, p.product_name, p.sku, p.status, p.stock
       FROM cart c JOIN products p ON c.product_id = p.id WHERE c.user_id = ?`,
      [req.user.id]
    );
    if (!cartItems.length) {
      await connection.rollback();
      return error(res, 'Cart is empty', 400);
    }
    if (cartItems.some((item) => item.status !== 'active')) {
      await connection.rollback();
      return error(res, 'Cart contains an inactive product', 400);
    }

    const coupon = await loadCoupon(connection, coupon_code, cartItems.reduce((s, i) => s + Number(i.sale_price || i.price) * i.quantity, 0));
    const summary = summarizeCart(cartItems, coupon);

    const orderNumber = generateOrderNumber();
    const initialStatus = payment_method === 'cod' ? 'confirmed' : 'pending';
    const initialPaymentStatus = payment_method === 'cod' ? 'pending' : 'pending';

    const [orderResult] = await connection.execute(
      `INSERT INTO orders
        (user_id, address_id, order_number, subtotal_amount, total_amount, discount_amount, shipping_cost,
         coupon_code, payment_method, payment_status, order_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id, address_id, orderNumber, summary.subtotal, summary.total, summary.discount,
        summary.shipping, coupon_code || null, payment_method, initialPaymentStatus, initialStatus
      ]
    );
    const orderId = orderResult.insertId;
    await recordHistory(connection, {
      orderId,
      fromStatus: null,
      toStatus: initialStatus,
      changedBy: req.user.id,
      note: 'Order created'
    });

    for (const item of summary.items) {
      await connection.execute(
        `INSERT INTO order_items
          (order_id, product_id, variant_id, quantity, price, unit_price, product_name, sku)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderId, item.product_id, item.variant_id, item.quantity, item.unit_price, item.unit_price, item.product_name, item.sku]
      );
      await decrementStock(connection, item, orderId, req.user.id);
    }

    let razorpay = null;
    if (payment_method === 'cod') {
      await connection.execute(
        "INSERT INTO payments (order_id, amount, payment_status, payment_method) VALUES (?, ?, 'pending', 'cod')",
        [orderId, summary.total]
      );
    } else {
      if (!isConfigured()) {
        await connection.rollback();
        return error(res, 'Razorpay is not configured. Use Cash on Delivery or add API keys.', 503);
      }
      const rzpOrder = await createRazorpayOrder({
        receipt: orderNumber,
        amountPaise: rupeesToPaise(summary.total),
        notes: { order_id: String(orderId) }
      });
      await connection.execute(
        `INSERT INTO payments (order_id, razorpay_order_id, amount, payment_status, payment_method)
         VALUES (?, ?, ?, 'pending', 'razorpay')`,
        [orderId, rzpOrder.id, summary.total]
      );
      razorpay = {
        key: process.env.RAZORPAY_KEY_ID,
        razorpay_order_id: rzpOrder.id,
        amount: rupeesToPaise(summary.total),
        currency: 'INR'
      };
    }

    await connection.execute('DELETE FROM cart WHERE user_id = ?', [req.user.id]);
    await connection.execute(
      'INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)',
      [req.user.id, 'Order Placed', `Your order ${orderNumber} has been placed successfully.`]
    );

    await connection.commit();

    if (payment_method === 'cod') {
      const [users] = await pool.execute('SELECT email FROM users WHERE id = ?', [req.user.id]);
      if (users[0]?.email) {
        sendOrderConfirmation({
          to: users[0].email,
          orderNumber,
          total: summary.total,
          paymentMethod: 'cod'
        }).catch(() => {});
      }
    }

    return success(res, {
      orderId,
      orderNumber,
      total: summary.total,
      payment_method,
      razorpay
    }, 'Order placed successfully', 201);
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.getOrders = async (req, res, next) => {
  try {
    const { page, limit, limitSql } = getPagination(req.query);
    const [count] = await pool.execute('SELECT COUNT(*) as total FROM orders WHERE user_id = ?', [req.user.id]);
    const [orders] = await pool.execute(
      `SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC ${limitSql}`,
      [req.user.id]
    );
    return paginate(res, orders, count[0].total, page, limit);
  } catch (err) {
    next(err);
  }
};

exports.getOrderById = async (req, res, next) => {
  try {
    const order = await getOrderDetails(req.params.id);
    if (!order) return error(res, 'Order not found', 404);
    if (req.user.role === 'customer' && order.user_id !== req.user.id) {
      return error(res, 'Forbidden', 403);
    }
    order.items = order.items.map((i) => ({
      ...i,
      thumbnail: i.thumbnail ? getFileUrl(req, i.thumbnail, 'products') : null
    }));
    return success(res, order);
  } catch (err) {
    next(err);
  }
};

exports.cancelOrder = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [orders] = await connection.execute(
      'SELECT * FROM orders WHERE id = ? AND user_id = ? FOR UPDATE',
      [req.params.id, req.user.id]
    );
    if (!orders.length) {
      await connection.rollback();
      return error(res, 'Order not found', 404);
    }
    const [items] = await connection.execute('SELECT * FROM order_items WHERE order_id = ?', [req.params.id]);
    await transition(connection, {
      orderId: req.params.id,
      toStatus: 'cancelled',
      changedBy: req.user.id,
      note: req.body?.reason || 'Cancelled by customer'
    });
    for (const item of items) {
      await restoreStock(connection, item, req.params.id, req.user.id);
    }
    await connection.commit();
    return success(res, null, 'Order cancelled');
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.returnOrder = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await transition(connection, {
      orderId: req.params.id,
      toStatus: 'returned',
      changedBy: req.user.id,
      note: 'Return requested'
    });
    await connection.commit();
    return success(res, null, 'Return request submitted');
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.refundOrder = async (req, res, next) => {
  try {
    await pool.execute("UPDATE payments SET payment_status = 'refunded' WHERE order_id = ?", [req.params.id]);
    await pool.execute("UPDATE orders SET payment_status = 'refunded' WHERE id = ?", [req.params.id]);
    return success(res, null, 'Refund marked on order. Use payments refund for gateway refunds.');
  } catch (err) {
    next(err);
  }
};

exports.getOrderHistory = async (req, res, next) => {
  return exports.getOrders(req, res, next);
};

exports.getOrderTracking = async (req, res, next) => {
  try {
    const [orders] = await pool.execute(
      'SELECT id, order_number, order_status, created_at, user_id FROM orders WHERE id = ?',
      [req.params.id]
    );
    if (!orders.length) return error(res, 'Order not found', 404);
    if (req.user.role === 'customer' && orders[0].user_id !== req.user.id) {
      return error(res, 'Forbidden', 403);
    }
    const [history] = await pool.execute(
      'SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at',
      [req.params.id]
    );
    const statusFlow = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
    const currentIndex = statusFlow.indexOf(orders[0].order_status);
    const tracking = statusFlow.map((status, i) => ({
      status,
      completed: currentIndex >= 0 && i <= currentIndex,
      timestamp: history.find((h) => h.to_status === status)?.created_at || (i === 0 ? orders[0].created_at : null)
    }));
    return success(res, { order: orders[0], tracking, history });
  } catch (err) {
    next(err);
  }
};

exports.getInvoice = async (req, res, next) => {
  try {
    const order = await getOrderDetails(req.params.id);
    if (!order) return error(res, 'Order not found', 404);
    if (req.user.role === 'customer' && order.user_id !== req.user.id) {
      return error(res, 'Forbidden', 403);
    }
    return success(res, { invoice: order, invoiceNumber: `INV-${order.order_number}` });
  } catch (err) {
    next(err);
  }
};

exports.reorder = async (req, res, next) => {
  try {
    const [orders] = await pool.execute('SELECT id FROM orders WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!orders.length) return error(res, 'Order not found', 404);
    const [items] = await pool.execute('SELECT * FROM order_items WHERE order_id = ?', [req.params.id]);
    for (const item of items) {
      await pool.execute(
        'INSERT INTO cart (user_id, product_id, variant_id, quantity) VALUES (?, ?, ?, ?)',
        [req.user.id, item.product_id, item.variant_id, item.quantity]
      );
    }
    return success(res, null, 'Items added to cart');
  } catch (err) {
    next(err);
  }
};

const adminStatus = (toStatus) => async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await transition(connection, {
      orderId: req.params.id,
      toStatus,
      changedBy: req.user.id,
      note: req.body?.note || `Admin set ${toStatus}`
    });
    await connection.commit();
    return success(res, null, `Order ${toStatus}`);
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};

exports.confirmOrder = adminStatus('confirmed');
exports.shipOrder = adminStatus('shipped');
exports.deliverOrder = adminStatus('delivered');

exports.processOrder = adminStatus('processing');

exports.getCustomerOrders = async (req, res, next) => {
  try {
    const [orders] = await pool.execute('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [req.params.id]);
    return success(res, orders);
  } catch (err) {
    next(err);
  }
};

exports.getOrdersByStatus = async (req, res, next) => {
  try {
    const [orders] = await pool.execute('SELECT * FROM orders WHERE order_status = ? ORDER BY created_at DESC', [req.params.status]);
    return success(res, orders);
  } catch (err) {
    next(err);
  }
};
