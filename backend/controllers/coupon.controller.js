const pool = require('../config/db');
const { success, error } = require('../utils/response');

exports.getCoupons = async (req, res, next) => {
  try {
    const [coupons] = await pool.execute('SELECT * FROM coupons ORDER BY id DESC');
    return success(res, coupons);
  } catch (err) {
    next(err);
  }
};

exports.getCouponById = async (req, res, next) => {
  try {
    const [coupons] = await pool.execute('SELECT * FROM coupons WHERE id = ?', [req.params.id]);
    if (!coupons.length) return error(res, 'Coupon not found', 404);
    return success(res, coupons[0]);
  } catch (err) {
    next(err);
  }
};

exports.createCoupon = async (req, res, next) => {
  try {
    const { coupon_code, discount_type, discount_value, min_order_amount, start_date, end_date } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO coupons (coupon_code, discount_type, discount_value, min_order_amount, start_date, end_date) VALUES (?, ?, ?, ?, ?, ?)',
      [coupon_code, discount_type, discount_value, min_order_amount || 0, start_date, end_date]
    );
    return success(res, { id: result.insertId }, 'Coupon created', 201);
  } catch (err) {
    next(err);
  }
};

exports.updateCoupon = async (req, res, next) => {
  try {
    const fields = ['coupon_code', 'discount_type', 'discount_value', 'min_order_amount', 'start_date', 'end_date', 'status'];
    const updates = [];
    const params = [];
    fields.forEach(f => {
      if (req.body[f] !== undefined) { updates.push(`${f} = ?`); params.push(req.body[f]); }
    });
    if (!updates.length) return error(res, 'No fields to update', 400);
    params.push(req.params.id);
    await pool.execute(`UPDATE coupons SET ${updates.join(', ')} WHERE id = ?`, params);
    return success(res, null, 'Coupon updated');
  } catch (err) {
    next(err);
  }
};

exports.deleteCoupon = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM coupons WHERE id = ?', [req.params.id]);
    return success(res, null, 'Coupon deleted');
  } catch (err) {
    next(err);
  }
};

exports.validateCoupon = async (req, res, next) => {
  try {
    const { coupon_code, order_amount } = req.body;
    const [coupons] = await pool.execute(
      'SELECT * FROM coupons WHERE coupon_code = ? AND status = 1 AND start_date <= CURDATE() AND end_date >= CURDATE()',
      [coupon_code]
    );
    if (!coupons.length) return error(res, 'Invalid coupon', 400);
    const coupon = coupons[0];
    if (order_amount < coupon.min_order_amount) {
      return error(res, `Minimum order amount is ₹${coupon.min_order_amount}`, 400);
    }
    const discount = coupon.discount_type === 'percentage'
      ? order_amount * (coupon.discount_value / 100)
      : coupon.discount_value;
    return success(res, { valid: true, discount: parseFloat(discount.toFixed(2)), coupon });
  } catch (err) {
    next(err);
  }
};

exports.applyCoupon = async (req, res, next) => {
  return exports.validateCoupon(req, res, next);
};

exports.getActiveCoupons = async (req, res, next) => {
  try {
    const [coupons] = await pool.execute(
      'SELECT * FROM coupons WHERE status = 1 AND start_date <= CURDATE() AND end_date >= CURDATE()'
    );
    return success(res, coupons);
  } catch (err) {
    next(err);
  }
};

exports.activateCoupon = async (req, res, next) => {
  try {
    await pool.execute('UPDATE coupons SET status = 1 WHERE id = ?', [req.params.id]);
    return success(res, null, 'Coupon activated');
  } catch (err) {
    next(err);
  }
};

exports.deactivateCoupon = async (req, res, next) => {
  try {
    await pool.execute('UPDATE coupons SET status = 0 WHERE id = ?', [req.params.id]);
    return success(res, null, 'Coupon deactivated');
  } catch (err) {
    next(err);
  }
};
