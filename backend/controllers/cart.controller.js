const pool = require('../config/db');
const { success, error } = require('../utils/response');
const { getFileUrl } = require('../utils/helpers');

const getCartItems = async (userId) => {
  const [items] = await pool.execute(
    `SELECT c.*, p.product_name, p.price, p.sale_price, p.thumbnail, p.stock,
      pv.size, pv.color, pv.stock as variant_stock
     FROM cart c
     JOIN products p ON c.product_id = p.id
     LEFT JOIN product_variants pv ON c.variant_id = pv.id
     WHERE c.user_id = ?`,
    [userId]
  );
  return items;
};

const formatCartItem = (req, item) => ({
  ...item,
  thumbnail: item.thumbnail ? getFileUrl(req, item.thumbnail, 'products') : null,
  effective_price: item.sale_price || item.price
});

exports.addToCart = async (req, res, next) => {
  try {
    const { product_id, variant_id, quantity = 1 } = req.body;
    if (quantity < 1) return error(res, 'Quantity must be at least 1', 400);
    const [products] = await pool.execute(
      "SELECT id, stock, status FROM products WHERE id = ?",
      [product_id]
    );
    if (!products.length || products[0].status !== 'active') {
      return error(res, 'Product is not available', 400);
    }
    if (products[0].stock < quantity) return error(res, 'Insufficient stock', 400);
    const [existing] = await pool.execute(
      'SELECT * FROM cart WHERE user_id = ? AND product_id = ? AND (variant_id = ? OR (variant_id IS NULL AND ? IS NULL))',
      [req.user.id, product_id, variant_id || null, variant_id || null]
    );

    if (existing.length) {
      await pool.execute('UPDATE cart SET quantity = quantity + ? WHERE id = ?', [quantity, existing[0].id]);
    } else {
      await pool.execute(
        'INSERT INTO cart (user_id, product_id, variant_id, quantity) VALUES (?, ?, ?, ?)',
        [req.user.id, product_id, variant_id || null, quantity]
      );
    }
    return success(res, null, 'Added to cart', 201);
  } catch (err) {
    next(err);
  }
};

exports.getCart = async (req, res, next) => {
  try {
    const items = await getCartItems(req.user.id);
    return success(res, items.map(i => formatCartItem(req, i)));
  } catch (err) {
    next(err);
  }
};

exports.updateCart = async (req, res, next) => {
  try {
    const { cart_id, quantity } = req.body;
    if (quantity < 1) return error(res, 'Quantity must be at least 1', 400);
    const [rows] = await pool.execute(
      `SELECT c.id, p.stock FROM cart c JOIN products p ON p.id = c.product_id
       WHERE c.id = ? AND c.user_id = ?`,
      [cart_id, req.user.id]
    );
    if (!rows.length) return error(res, 'Cart item not found', 404);
    if (rows[0].stock < quantity) return error(res, 'Insufficient stock', 400);
    await pool.execute('UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?',
      [quantity, cart_id, req.user.id]);
    return success(res, null, 'Cart updated');
  } catch (err) {
    next(err);
  }
};

exports.removeFromCart = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM cart WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    return success(res, null, 'Item removed from cart');
  } catch (err) {
    next(err);
  }
};

exports.clearCart = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM cart WHERE user_id = ?', [req.user.id]);
    return success(res, null, 'Cart cleared');
  } catch (err) {
    next(err);
  }
};

exports.getCartCount = async (req, res, next) => {
  try {
    const [result] = await pool.execute(
      'SELECT COALESCE(SUM(quantity), 0) as count FROM cart WHERE user_id = ?',
      [req.user.id]
    );
    return success(res, { count: result[0].count });
  } catch (err) {
    next(err);
  }
};

exports.getCartSummary = async (req, res, next) => {
  try {
    const items = await getCartItems(req.user.id);
    let subtotal = 0;
    items.forEach(item => {
      subtotal += (item.sale_price || item.price) * item.quantity;
    });
    const shipping = subtotal > 999 ? 0 : 49;
    return success(res, {
      items: items.map(i => formatCartItem(req, i)),
      subtotal: parseFloat(subtotal.toFixed(2)),
      shipping,
      total: parseFloat((subtotal + shipping).toFixed(2)),
      itemCount: items.reduce((sum, i) => sum + i.quantity, 0)
    });
  } catch (err) {
    next(err);
  }
};

exports.applyCoupon = async (req, res, next) => {
  try {
    const { coupon_code } = req.body;
    const items = await getCartItems(req.user.id);
    let subtotal = items.reduce((sum, i) => sum + (i.sale_price || i.price) * i.quantity, 0);

    const [coupons] = await pool.execute(
      'SELECT * FROM coupons WHERE coupon_code = ? AND status = 1 AND start_date <= CURDATE() AND end_date >= CURDATE()',
      [coupon_code]
    );
    if (!coupons.length) return error(res, 'Invalid or expired coupon', 400);

    const coupon = coupons[0];
    if (subtotal < coupon.min_order_amount) {
      return error(res, `Minimum order amount is ₹${coupon.min_order_amount}`, 400);
    }

    let discount = coupon.discount_type === 'percentage'
      ? subtotal * (coupon.discount_value / 100)
      : coupon.discount_value;

    return success(res, {
      coupon_code,
      discount: parseFloat(discount.toFixed(2)),
      subtotal,
      total: parseFloat((subtotal - discount).toFixed(2))
    }, 'Coupon applied');
  } catch (err) {
    next(err);
  }
};

exports.removeCoupon = async (req, res, next) => {
  return success(res, null, 'Coupon removed');
};

exports.getShippingCost = async (req, res, next) => {
  try {
    const items = await getCartItems(req.user.id);
    const subtotal = items.reduce((sum, i) => sum + (i.sale_price || i.price) * i.quantity, 0);
    const shipping = subtotal > 999 ? 0 : 49;
    return success(res, { shipping, freeShippingThreshold: 999 });
  } catch (err) {
    next(err);
  }
};
