const pool = require('../config/db');
const { success, error } = require('../utils/response');
const { getFileUrl } = require('../utils/helpers');

exports.addToWishlist = async (req, res, next) => {
  try {
    const { product_id } = req.body;
    await pool.execute(
      'INSERT IGNORE INTO wishlist (user_id, product_id) VALUES (?, ?)',
      [req.user.id, product_id]
    );
    return success(res, null, 'Added to wishlist', 201);
  } catch (err) {
    next(err);
  }
};

exports.getWishlist = async (req, res, next) => {
  try {
    const [items] = await pool.execute(
      `SELECT w.*, p.product_name, p.price, p.sale_price, p.thumbnail
       FROM wishlist w JOIN products p ON w.product_id = p.id
       WHERE w.user_id = ? ORDER BY w.created_at DESC`,
      [req.user.id]
    );
    const formatted = items.map(i => ({
      ...i,
      thumbnail: i.thumbnail ? getFileUrl(req, i.thumbnail, 'products') : null
    }));
    return success(res, formatted);
  } catch (err) {
    next(err);
  }
};

exports.removeFromWishlist = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM wishlist WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    return success(res, null, 'Removed from wishlist');
  } catch (err) {
    next(err);
  }
};

exports.clearWishlist = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM wishlist WHERE user_id = ?', [req.user.id]);
    return success(res, null, 'Wishlist cleared');
  } catch (err) {
    next(err);
  }
};

exports.moveToCart = async (req, res, next) => {
  try {
    const { wishlist_id } = req.body;
    const [items] = await pool.execute('SELECT * FROM wishlist WHERE id = ? AND user_id = ?',
      [wishlist_id, req.user.id]);
    if (!items.length) return error(res, 'Wishlist item not found', 404);

    await pool.execute(
      'INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE quantity = quantity + 1',
      [req.user.id, items[0].product_id]
    );
    await pool.execute('DELETE FROM wishlist WHERE id = ?', [wishlist_id]);
    return success(res, null, 'Moved to cart');
  } catch (err) {
    next(err);
  }
};

exports.getWishlistCount = async (req, res, next) => {
  try {
    const [result] = await pool.execute('SELECT COUNT(*) as count FROM wishlist WHERE user_id = ?', [req.user.id]);
    return success(res, { count: result[0].count });
  } catch (err) {
    next(err);
  }
};
