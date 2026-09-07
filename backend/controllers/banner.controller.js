const pool = require('../config/db');
const { success, error } = require('../utils/response');
const { getFileUrl } = require('../utils/helpers');

const formatBanner = (req, banner) => ({
  ...banner,
  image_url: banner.image_url ? getFileUrl(req, banner.image_url, 'banners') : null
});

exports.getBanners = async (req, res, next) => {
  try {
    const type = req.query.type || 'home';
    const [banners] = await pool.execute(
      'SELECT * FROM banners WHERE status = 1 AND banner_type = ? ORDER BY sort_order',
      [type]
    );
    return success(res, banners.map(b => formatBanner(req, b)));
  } catch (err) {
    next(err);
  }
};

exports.getBannerById = async (req, res, next) => {
  try {
    const [banners] = await pool.execute('SELECT * FROM banners WHERE id = ?', [req.params.id]);
    if (!banners.length) return error(res, 'Banner not found', 404);
    return success(res, formatBanner(req, banners[0]));
  } catch (err) {
    next(err);
  }
};

exports.createBanner = async (req, res, next) => {
  try {
    const { title, subtitle, link_url, banner_type, sort_order } = req.body;
    const image = req.file ? req.file.filename : null;
    const [result] = await pool.execute(
      'INSERT INTO banners (title, subtitle, image_url, link_url, banner_type, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      [title, subtitle, image, link_url, banner_type || 'home', sort_order || 0]
    );
    return success(res, { id: result.insertId }, 'Banner created', 201);
  } catch (err) {
    next(err);
  }
};

exports.updateBanner = async (req, res, next) => {
  try {
    const fields = ['title', 'subtitle', 'link_url', 'banner_type', 'sort_order', 'status'];
    const updates = [];
    const params = [];
    fields.forEach(f => {
      if (req.body[f] !== undefined) { updates.push(`${f} = ?`); params.push(req.body[f]); }
    });
    if (req.file) { updates.push('image_url = ?'); params.push(req.file.filename); }
    if (!updates.length) return error(res, 'No fields to update', 400);
    params.push(req.params.id);
    await pool.execute(`UPDATE banners SET ${updates.join(', ')} WHERE id = ?`, params);
    return success(res, null, 'Banner updated');
  } catch (err) {
    next(err);
  }
};

exports.deleteBanner = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM banners WHERE id = ?', [req.params.id]);
    return success(res, null, 'Banner deleted');
  } catch (err) {
    next(err);
  }
};

exports.updateBannerStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    await pool.execute('UPDATE banners SET status = ? WHERE id = ?', [status, req.params.id]);
    return success(res, null, 'Banner status updated');
  } catch (err) {
    next(err);
  }
};
