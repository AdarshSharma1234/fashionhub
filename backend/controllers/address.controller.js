const pool = require('../config/db');
const { success, error } = require('../utils/response');

exports.getAddresses = async (req, res, next) => {
  try {
    const [addresses] = await pool.execute('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC', [req.user.id]);
    return success(res, addresses);
  } catch (err) {
    next(err);
  }
};

exports.getAddressById = async (req, res, next) => {
  try {
    const [addresses] = await pool.execute('SELECT * FROM addresses WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]);
    if (!addresses.length) return error(res, 'Address not found', 404);
    return success(res, addresses[0]);
  } catch (err) {
    next(err);
  }
};

exports.createAddress = async (req, res, next) => {
  try {
    const { full_name, mobile, address_line1, address_line2, city, state, pincode, country, is_default } = req.body;
    if (is_default) {
      await pool.execute('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    }
    const [result] = await pool.execute(
      `INSERT INTO addresses (user_id, full_name, mobile, address_line1, address_line2, city, state, pincode, country, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, full_name, mobile, address_line1, address_line2 || '', city, state, pincode, country || 'India', is_default ? 1 : 0]
    );
    return success(res, { id: result.insertId }, 'Address created', 201);
  } catch (err) {
    next(err);
  }
};

exports.updateAddress = async (req, res, next) => {
  try {
    const fields = ['full_name', 'mobile', 'address_line1', 'address_line2', 'city', 'state', 'pincode', 'country'];
    const updates = [];
    const params = [];
    fields.forEach(f => {
      if (req.body[f] !== undefined) { updates.push(`${f} = ?`); params.push(req.body[f]); }
    });
    if (!updates.length) return error(res, 'No fields to update', 400);
    params.push(req.params.id, req.user.id);
    await pool.execute(`UPDATE addresses SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`, params);
    return success(res, null, 'Address updated');
  } catch (err) {
    next(err);
  }
};

exports.deleteAddress = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM addresses WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    return success(res, null, 'Address deleted');
  } catch (err) {
    next(err);
  }
};

exports.setDefaultAddress = async (req, res, next) => {
  try {
    await pool.execute('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    await pool.execute('UPDATE addresses SET is_default = 1 WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]);
    return success(res, null, 'Default address set');
  } catch (err) {
    next(err);
  }
};

exports.getDefaultAddress = async (req, res, next) => {
  try {
    const [addresses] = await pool.execute('SELECT * FROM addresses WHERE user_id = ? AND is_default = 1', [req.user.id]);
    return success(res, addresses[0] || null);
  } catch (err) {
    next(err);
  }
};

exports.checkPincode = async (req, res, next) => {
  try {
    const pincode = req.params.code;
    const deliverable = /^[1-9][0-9]{5}$/.test(pincode);
    return success(res, { pincode, deliverable, estimatedDays: deliverable ? '3-5' : null });
  } catch (err) {
    next(err);
  }
};
