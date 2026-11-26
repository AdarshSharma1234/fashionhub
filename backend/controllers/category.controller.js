const pool = require('../config/db');
const { success, error, paginate } = require('../utils/response');
const { slugify } = require('../utils/token');
const { getFileUrl, getPagination } = require('../utils/helpers');

const formatCategory = (req, cat) => ({
  ...cat,
  category_image: cat.category_image ? getFileUrl(req, cat.category_image, 'categories') : null
});

exports.getCategories = async (req, res, next) => {
  try {
    const { page, limit, limitSql } = getPagination(req.query);
    const [count] = await pool.execute('SELECT COUNT(*) as total FROM categories WHERE status = 1');
    const [categories] = await pool.execute(
      `SELECT * FROM categories WHERE status = 1 ORDER BY category_name ${limitSql}`
    );
    return paginate(res, categories.map(c => formatCategory(req, c)), count[0].total, page, limit);
  } catch (err) {
    next(err);
  }
};

exports.getCategoryById = async (req, res, next) => {
  try {
    const [categories] = await pool.execute('SELECT * FROM categories WHERE id = ?', [req.params.id]);
    if (!categories.length) return error(res, 'Category not found', 404);
    return success(res, formatCategory(req, categories[0]));
  } catch (err) {
    next(err);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { category_name, department = 'garment', parent_id = null } = req.body;
    const slug = slugify(category_name);
    const image = req.file ? req.file.filename : null;
    const [result] = await pool.execute(
      'INSERT INTO categories (category_name, category_slug, category_image, department, parent_id) VALUES (?, ?, ?, ?, ?)',
      [category_name, slug, image, department, parent_id]
    );
    return success(res, { id: result.insertId }, 'Category created', 201);
  } catch (err) {
    next(err);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const { category_name, status } = req.body;
    const slug = category_name ? slugify(category_name) : undefined;
    const image = req.file ? req.file.filename : undefined;

    let query = 'UPDATE categories SET ';
    const params = [];
    const updates = [];

    if (category_name) { updates.push('category_name = ?'); params.push(category_name); }
    if (slug) { updates.push('category_slug = ?'); params.push(slug); }
    if (image) { updates.push('category_image = ?'); params.push(image); }
    if (status !== undefined) { updates.push('status = ?'); params.push(status); }

    if (!updates.length) return error(res, 'No fields to update', 400);
    query += updates.join(', ') + ' WHERE id = ?';
    params.push(req.params.id);

    await pool.execute(query, params);
    return success(res, null, 'Category updated');
  } catch (err) {
    next(err);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM categories WHERE id = ?', [req.params.id]);
    return success(res, null, 'Category deleted');
  } catch (err) {
    next(err);
  }
};

exports.getCategoryProducts = async (req, res, next) => {
  try {
    const { page, limit, limitSql } = getPagination(req.query);
    const [count] = await pool.execute(
      'SELECT COUNT(*) as total FROM products WHERE category_id = ? AND status = ?',
      [req.params.id, 'active']
    );
    const [products] = await pool.execute(
      `SELECT p.*, c.category_name, b.brand_name FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN brands b ON p.brand_id = b.id
       WHERE p.category_id = ? AND p.status = 'active'
       ORDER BY p.created_at DESC ${limitSql}`,
      [req.params.id]
    );
    const formatted = products.map(p => ({
      ...p,
      thumbnail: p.thumbnail ? getFileUrl(req, p.thumbnail, 'products') : null
    }));
    return paginate(res, formatted, count[0].total, page, limit);
  } catch (err) {
    next(err);
  }
};

exports.uploadCategoryImage = async (req, res, next) => {
  try {
    if (!req.file) return error(res, 'No image uploaded', 400);
    await pool.execute('UPDATE categories SET category_image = ? WHERE id = ?', [req.file.filename, req.params.id]);
    return success(res, { image: getFileUrl(req, req.file.filename, 'categories') }, 'Image uploaded');
  } catch (err) {
    next(err);
  }
};

exports.activateCategory = async (req, res, next) => {
  try {
    await pool.execute('UPDATE categories SET status = 1 WHERE id = ?', [req.params.id]);
    return success(res, null, 'Category activated');
  } catch (err) {
    next(err);
  }
};

exports.deactivateCategory = async (req, res, next) => {
  try {
    await pool.execute('UPDATE categories SET status = 0 WHERE id = ?', [req.params.id]);
    return success(res, null, 'Category deactivated');
  } catch (err) {
    next(err);
  }
};

exports.searchCategory = async (req, res, next) => {
  try {
    const q = `%${req.query.q || ''}%`;
    const [categories] = await pool.execute(
      'SELECT * FROM categories WHERE category_name LIKE ? AND status = 1',
      [q]
    );
    return success(res, categories.map(c => formatCategory(req, c)));
  } catch (err) {
    next(err);
  }
};
