const pool = require('../config/db');
const { success, error, paginate } = require('../utils/response');
const { generateOrderNumber } = require('../utils/token');
const { getFileUrl, getPagination } = require('../utils/helpers');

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
    `SELECT oi.*, p.product_name, p.thumbnail
     FROM order_items oi JOIN products p ON oi.product_id = p.id
     WHERE oi.order_id = ?`,
    [orderId]
  );
  return { ...orders[0], items };
};

exports.createOrder = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const { address_id, payment_method, coupon_code } = req.body;

    const [cartItems] = await connection.execute(
      `SELECT c.*, p.price, p.sale_price, p.product_name
       FROM cart c JOIN products p ON c.product_id = p.id WHERE c.user_id = ?`,
      [req.user.id]
    );
    if (!cartItems.length) {
      await connection.rollback();
      return error(res, 'Cart is empty', 400);
    }

    let subtotal = cartItems.reduce((sum, i) => sum + (i.sale_price || i.price) * i.quantity, 0);
    let discount = 0;

    if (coupon_code) {
      const [coupons] = await connection.execute(
        'SELECT * FROM coupons WHERE coupon_code = ? AND status = 1 AND start_date <= CURDATE() AND end_date >= CURDATE()',
        [coupon_code]
      );
      if (coupons.length) {
        const coupon = coupons[0];
        discount = coupon.discount_type === 'percentage'
          ? subtotal * (coupon.discount_value / 100)
          : coupon.discount_value;
      }
    }

    const shipping = subtotal > 999 ? 0 : 49;
    const total = subtotal - discount + shipping;
    const orderNumber = generateOrderNumber();

    const [orderResult] = await connection.execute(
      `INSERT INTO orders (user_id, address_id, order_number, total_amount, discount_amount, shipping_cost, coupon_code, payment_method)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, address_id, orderNumber, total, discount, shipping, coupon_code || null, payment_method]
    );
    const orderId = orderResult.insertId;

    for (const item of cartItems) {
      await connection.execute(
        'INSERT INTO order_items (order_id, product_id, variant_id, quantity, price) VALUES (?, ?, ?, ?, ?)',
        [orderId, item.product_id, item.variant_id, item.quantity, item.sale_price || item.price]
      );
      await connection.execute('UPDATE products SET stock = stock - ? WHERE id = ?', [item.quantity, item.product_id]);
    }

    if (payment_method === 'cod') {
      await connection.execute(
        "INSERT INTO payments (order_id, amount, payment_status, payment_method) VALUES (?, ?, 'pending', 'cod')",
        [orderId, total]
      );
    }

    await connection.execute('DELETE FROM cart WHERE user_id = ?', [req.user.id]);
    await connection.execute(
      'INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)',
      [req.user.id, 'Order Placed', `Your order ${orderNumber} has been placed successfully.`]
    );

    await connection.commit();
    return success(res, { orderId, orderNumber, total }, 'Order placed successfully', 201);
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
    order.items = order.items.map(i => ({
      ...i,
      thumbnail: i.thumbnail ? getFileUrl(req, i.thumbnail, 'products') : null
    }));
    return success(res, order);
  } catch (err) {
    next(err);
  }
};

exports.cancelOrder = async (req, res, next) => {
  try {
    const [orders] = await pool.execute(
      "SELECT * FROM orders WHERE id = ? AND user_id = ? AND order_status IN ('pending','confirmed')",
      [req.params.id, req.user.id]
    );
    if (!orders.length) return error(res, 'Order cannot be cancelled', 400);
    await pool.execute("UPDATE orders SET order_status = 'cancelled' WHERE id = ?", [req.params.id]);
    return success(res, null, 'Order cancelled');
  } catch (err) {
    next(err);
  }
};

exports.returnOrder = async (req, res, next) => {
  try {
    const [orders] = await pool.execute(
      "SELECT * FROM orders WHERE id = ? AND user_id = ? AND order_status = 'delivered'",
      [req.params.id, req.user.id]
    );
    if (!orders.length) return error(res, 'Order cannot be returned', 400);
    await pool.execute("UPDATE orders SET order_status = 'returned' WHERE id = ?", [req.params.id]);
    return success(res, null, 'Return request submitted');
  } catch (err) {
    next(err);
  }
};

exports.refundOrder = async (req, res, next) => {
  try {
    await pool.execute("UPDATE payments SET payment_status = 'refunded' WHERE order_id = ?", [req.params.id]);
    return success(res, null, 'Refund processed');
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
      'SELECT id, order_number, order_status, created_at FROM orders WHERE id = ?',
      [req.params.id]
    );
    if (!orders.length) return error(res, 'Order not found', 404);
    const statusFlow = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
    const currentIndex = statusFlow.indexOf(orders[0].order_status);
    const tracking = statusFlow.map((status, i) => ({
      status,
      completed: i <= currentIndex,
      timestamp: i <= currentIndex ? orders[0].created_at : null
    }));
    return success(res, { order: orders[0], tracking });
  } catch (err) {
    next(err);
  }
};

exports.getInvoice = async (req, res, next) => {
  try {
    const order = await getOrderDetails(req.params.id);
    if (!order) return error(res, 'Order not found', 404);
    return success(res, { invoice: order, invoiceNumber: `INV-${order.order_number}` });
  } catch (err) {
    next(err);
  }
};

exports.reorder = async (req, res, next) => {
  try {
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

exports.confirmOrder = async (req, res, next) => {
  try {
    await pool.execute("UPDATE orders SET order_status = 'confirmed' WHERE id = ?", [req.params.id]);
    return success(res, null, 'Order confirmed');
  } catch (err) {
    next(err);
  }
};

exports.shipOrder = async (req, res, next) => {
  try {
    await pool.execute("UPDATE orders SET order_status = 'shipped' WHERE id = ?", [req.params.id]);
    return success(res, null, 'Order shipped');
  } catch (err) {
    next(err);
  }
};

exports.deliverOrder = async (req, res, next) => {
  try {
    await pool.execute("UPDATE orders SET order_status = 'delivered' WHERE id = ?", [req.params.id]);
    return success(res, null, 'Order delivered');
  } catch (err) {
    next(err);
  }
};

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
