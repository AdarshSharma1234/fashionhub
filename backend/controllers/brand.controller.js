const pool = require('../config/db');
const { success, error } = require('../utils/response');
const { getFileUrl } = require('../utils/helpers');

const formatBrand = (req, brand) => ({
  ...brand,
  logo: brand.logo ? getFileUrl(req, brand.logo, 'brands') : null
});

exports.getBrands = async (req, res, next) => {
  try {
    const [brands] = await pool.execute('SELECT * FROM brands WHERE status = 1 ORDER BY brand_name');
    return success(res, brands.map(b => formatBrand(req, b)));
  } catch (err) {
    next(err);
  }
};

exports.getBrandById = async (req, res, next) => {
  try {
    const [brands] = await pool.execute('SELECT * FROM brands WHERE id = ?', [req.params.id]);
    if (!brands.length) return error(res, 'Brand not found', 404);
    return success(res, formatBrand(req, brands[0]));
  } catch (err) {
    next(err);
  }
};

exports.createBrand = async (req, res, next) => {
  try {
    const { brand_name } = req.body;
    const logo = req.file ? req.file.filename : null;
    const [result] = await pool.execute(
      'INSERT INTO brands (brand_name, logo) VALUES (?, ?)',
      [brand_name, logo]
    );
    return success(res, { id: result.insertId }, 'Brand created', 201);
  } catch (err) {
    next(err);
  }
};

exports.updateBrand = async (req, res, next) => {
  try {
    const { brand_name, status } = req.body;
    const logo = req.file ? req.file.filename : undefined;
    const updates = [];
    const params = [];
    if (brand_name) { updates.push('brand_name = ?'); params.push(brand_name); }
    if (logo) { updates.push('logo = ?'); params.push(logo); }
    if (status !== undefined) { updates.push('status = ?'); params.push(status); }
    if (!updates.length) return error(res, 'No fields to update', 400);
    params.push(req.params.id);
    await pool.execute(`UPDATE brands SET ${updates.join(', ')} WHERE id = ?`, params);
    return success(res, null, 'Brand updated');
  } catch (err) {
    next(err);
  }
};

exports.deleteBrand = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM brands WHERE id = ?', [req.params.id]);
    return success(res, null, 'Brand deleted');
  } catch (err) {
    next(err);
  }
};

exports.uploadBrandLogo = async (req, res, next) => {
  try {
    if (!req.file) return error(res, 'No image uploaded', 400);
    await pool.execute('UPDATE brands SET logo = ? WHERE id = ?', [req.file.filename, req.params.id]);
    return success(res, { logo: getFileUrl(req, req.file.filename, 'brands') }, 'Logo uploaded');
  } catch (err) {
    next(err);
  }
};

exports.activateBrand = async (req, res, next) => {
  try {
    await pool.execute('UPDATE brands SET status = 1 WHERE id = ?', [req.params.id]);
    return success(res, null, 'Brand activated');
  } catch (err) {
    next(err);
  }
};

exports.deactivateBrand = async (req, res, next) => {
  try {
    await pool.execute('UPDATE brands SET status = 0 WHERE id = ?', [req.params.id]);
    return success(res, null, 'Brand deactivated');
  } catch (err) {
    next(err);
  }
};
