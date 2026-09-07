const pool = require('../config/db');
const { success, error } = require('../utils/response');

exports.createReview = async (req, res, next) => {
  try {
    const { product_id, rating, review } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO reviews (user_id, product_id, rating, review) VALUES (?, ?, ?, ?)',
      [req.user.id, product_id, rating, review]
    );
    return success(res, { id: result.insertId }, 'Review submitted', 201);
  } catch (err) {
    next(err);
  }
};

exports.getReviews = async (req, res, next) => {
  try {
    const [reviews] = await pool.execute(
      `SELECT r.*, u.first_name, u.last_name, p.product_name
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       JOIN products p ON r.product_id = p.id
       ORDER BY r.created_at DESC LIMIT 50`
    );
    return success(res, reviews);
  } catch (err) {
    next(err);
  }
};

exports.getReviewById = async (req, res, next) => {
  try {
    const [reviews] = await pool.execute(
      `SELECT r.*, u.first_name, u.last_name FROM reviews r
       JOIN users u ON r.user_id = u.id WHERE r.id = ?`,
      [req.params.id]
    );
    if (!reviews.length) return error(res, 'Review not found', 404);
    return success(res, reviews[0]);
  } catch (err) {
    next(err);
  }
};

exports.updateReview = async (req, res, next) => {
  try {
    const { rating, review } = req.body;
    await pool.execute(
      'UPDATE reviews SET rating = ?, review = ? WHERE id = ? AND user_id = ?',
      [rating, review, req.params.id, req.user.id]
    );
    return success(res, null, 'Review updated');
  } catch (err) {
    next(err);
  }
};

exports.deleteReview = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM reviews WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    return success(res, null, 'Review deleted');
  } catch (err) {
    next(err);
  }
};

exports.getProductReviews = async (req, res, next) => {
  try {
    const [reviews] = await pool.execute(
      `SELECT r.*, u.first_name, u.last_name FROM reviews r
       JOIN users u ON r.user_id = u.id
       WHERE r.product_id = ? AND r.status = 'approved' ORDER BY r.created_at DESC`,
      [req.params.id]
    );
    return success(res, reviews);
  } catch (err) {
    next(err);
  }
};

exports.reportReview = async (req, res, next) => {
  return success(res, null, 'Review reported');
};

exports.approveReview = async (req, res, next) => {
  try {
    await pool.execute("UPDATE reviews SET status = 'approved' WHERE id = ?", [req.params.id]);
    return success(res, null, 'Review approved');
  } catch (err) {
    next(err);
  }
};
