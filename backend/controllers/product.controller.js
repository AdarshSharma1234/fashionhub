const pool = require('../config/db');
const { success, error, paginate } = require('../utils/response');
const { getFileUrl, getPagination } = require('../utils/helpers');

const formatProduct = (req, product) => ({
  ...product,
  thumbnail: product.thumbnail ? getFileUrl(req, product.thumbnail, 'products') : null
});

const productSelect = `SELECT p.*, c.category_name, b.brand_name,
  (SELECT AVG(rating) FROM reviews WHERE product_id = p.id AND status = 'approved') as avg_rating,
  (SELECT COUNT(*) FROM reviews WHERE product_id = p.id AND status = 'approved') as review_count
  FROM products p
  LEFT JOIN categories c ON p.category_id = c.id
  LEFT JOIN brands b ON p.brand_id = b.id`;

exports.getProducts = async (req, res, next) => {
  try {
    const { page, limit, limitSql } = getPagination(req.query);
    const [count] = await pool.execute("SELECT COUNT(*) as total FROM products WHERE status = 'active'");
    const [products] = await pool.execute(
      `${productSelect} WHERE p.status = 'active' ORDER BY p.created_at DESC ${limitSql}`
    );
    return paginate(res, products.map(p => formatProduct(req, p)), count[0].total, page, limit);
  } catch (err) {
    next(err);
  }
};

exports.getProductById = async (req, res, next) => {
  try {
    const [products] = await pool.execute(`${productSelect} WHERE p.id = ?`, [req.params.id]);
    if (!products.length) return error(res, 'Product not found', 404);

    const [images] = await pool.execute('SELECT * FROM product_images WHERE product_id = ?', [req.params.id]);
    const [variants] = await pool.execute('SELECT * FROM product_variants WHERE product_id = ?', [req.params.id]);

    const product = formatProduct(req, products[0]);
    product.images = images.map(img => ({ ...img, image_url: getFileUrl(req, img.image_url, 'products') }));
    product.variants = variants;

    return success(res, product);
  } catch (err) {
    next(err);
  }
};

exports.createProduct = async (req, res, next) => {
  try {
    const { category_id, brand_id, product_name, sku, description, short_description, price, sale_price, stock, product_type, attributes, is_featured, low_stock_threshold } = req.body;
    const thumbnail = req.file ? req.file.filename : null;
    const attrs = attributes && typeof attributes === 'object' ? JSON.stringify(attributes) : (attributes || null);
    const [result] = await pool.execute(
      `INSERT INTO products (category_id, brand_id, product_name, sku, description, short_description, price, sale_price, stock, thumbnail, product_type, attributes, is_featured, low_stock_threshold)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [category_id, brand_id, product_name, sku, description, short_description, price, sale_price, stock || 0, thumbnail, product_type || 'garment', attrs, is_featured ? 1 : 0, low_stock_threshold || 5]
    );
    return success(res, { id: result.insertId }, 'Product created', 201);
  } catch (err) {
    next(err);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const fields = ['category_id', 'brand_id', 'product_name', 'sku', 'description', 'short_description', 'price', 'sale_price', 'stock', 'status', 'product_type', 'is_featured', 'low_stock_threshold'];
    const updates = [];
    const params = [];
    fields.forEach(f => {
      if (req.body[f] !== undefined) { updates.push(`${f} = ?`); params.push(req.body[f]); }
    });
    if (req.file) { updates.push('thumbnail = ?'); params.push(req.file.filename); }
    if (!updates.length) return error(res, 'No fields to update', 400);
    params.push(req.params.id);
    await pool.execute(`UPDATE products SET ${updates.join(', ')} WHERE id = ?`, params);
    return success(res, null, 'Product updated');
  } catch (err) {
    next(err);
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    await pool.execute("UPDATE products SET status = 'inactive' WHERE id = ?", [req.params.id]);
    return success(res, null, 'Product deactivated');
  } catch (err) {
    next(err);
  }
};

exports.searchProducts = async (req, res, next) => {
  try {
    const q = `%${req.query.q || ''}%`;
    const [products] = await pool.execute(
      `${productSelect} WHERE p.status = 'active' AND (p.product_name LIKE ? OR p.description LIKE ?) LIMIT 50`,
      [q, q]
    );
    return success(res, products.map(p => formatProduct(req, p)));
  } catch (err) {
    next(err);
  }
};

exports.filterProducts = async (req, res, next) => {
  try {
    const { category_id, brand_id, min_price, max_price, size, color, sort, department, q } = req.query;
    const { page, limit, limitSql } = getPagination(req.query);
    let where = "p.status = 'active'";
    const params = [];

    if (q) {
      where += ' AND (p.product_name LIKE ? OR p.description LIKE ? OR p.sku LIKE ?)';
      const like = `%${q}%`;
      params.push(like, like, like);
    }
    // Filter on products.product_type (categories alias `c` is not available in the COUNT query below)
    if (department) { where += ' AND p.product_type = ?'; params.push(department); }
    if (category_id) { where += ' AND p.category_id = ?'; params.push(category_id); }
    if (brand_id) { where += ' AND p.brand_id = ?'; params.push(brand_id); }
    if (min_price) { where += ' AND COALESCE(p.sale_price, p.price) >= ?'; params.push(min_price); }
    if (max_price) { where += ' AND COALESCE(p.sale_price, p.price) <= ?'; params.push(max_price); }
    if (size || color) {
      where += ' AND p.id IN (SELECT product_id FROM product_variants WHERE 1=1';
      if (size) { where += ' AND size = ?'; params.push(size); }
      if (color) { where += ' AND color = ?'; params.push(color); }
      where += ')';
    }

    let orderBy = 'p.created_at DESC';
    if (sort === 'price_asc') orderBy = 'COALESCE(p.sale_price, p.price) ASC';
    if (sort === 'price_desc') orderBy = 'COALESCE(p.sale_price, p.price) DESC';
    if (sort === 'name') orderBy = 'p.product_name ASC';

    const [count] = await pool.execute(`SELECT COUNT(*) as total FROM products p WHERE ${where}`, params);
    const [products] = await pool.execute(
      `${productSelect} WHERE ${where} ORDER BY ${orderBy} ${limitSql}`,
      params
    );
    return paginate(res, products.map(p => formatProduct(req, p)), count[0].total, page, limit);
  } catch (err) {
    next(err);
  }
};

exports.getFeaturedProducts = async (req, res, next) => {
  try {
    const [products] = await pool.execute(
      `${productSelect} WHERE p.status = 'active' AND p.is_featured = 1 ORDER BY p.created_at DESC LIMIT 8`
    );
    return success(res, products.map(p => formatProduct(req, p)));
  } catch (err) {
    next(err);
  }
};

exports.getLatestProducts = async (req, res, next) => {
  try {
    const [products] = await pool.execute(
      `${productSelect} WHERE p.status = 'active' ORDER BY p.created_at DESC LIMIT 12`
    );
    return success(res, products.map(p => formatProduct(req, p)));
  } catch (err) {
    next(err);
  }
};

exports.getBestSellers = async (req, res, next) => {
  try {
    const [products] = await pool.execute(
      `${productSelect}
       WHERE p.status = 'active'
       ORDER BY (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.product_id = p.id) DESC
       LIMIT 12`
    );
    return success(res, products.map(p => formatProduct(req, p)));
  } catch (err) {
    next(err);
  }
};

exports.getTrendingProducts = async (req, res, next) => {
  try {
    const [products] = await pool.execute(
      `${productSelect}
       WHERE p.status = 'active'
       ORDER BY (SELECT COUNT(*) FROM cart WHERE product_id = p.id) DESC
       LIMIT 12`
    );
    return success(res, products.map(p => formatProduct(req, p)));
  } catch (err) {
    next(err);
  }
};

exports.getDiscountProducts = async (req, res, next) => {
  try {
    const [products] = await pool.execute(
      `${productSelect} WHERE p.status = 'active' AND p.sale_price IS NOT NULL AND p.sale_price < p.price LIMIT 20`
    );
    return success(res, products.map(p => formatProduct(req, p)));
  } catch (err) {
    next(err);
  }
};

exports.getRelatedProducts = async (req, res, next) => {
  try {
    const [current] = await pool.execute('SELECT category_id FROM products WHERE id = ?', [req.params.id]);
    if (!current.length) return error(res, 'Product not found', 404);
    const [products] = await pool.execute(
      `${productSelect} WHERE p.category_id = ? AND p.id != ? AND p.status = 'active' LIMIT 8`,
      [current[0].category_id, req.params.id]
    );
    return success(res, products.map(p => formatProduct(req, p)));
  } catch (err) {
    next(err);
  }
};

exports.addProductImage = async (req, res, next) => {
  try {
    if (!req.file) return error(res, 'No image uploaded', 400);
    const [result] = await pool.execute(
      'INSERT INTO product_images (product_id, image_url) VALUES (?, ?)',
      [req.params.id, req.file.filename]
    );
    return success(res, { id: result.insertId, image_url: getFileUrl(req, req.file.filename, 'products') }, 'Image added', 201);
  } catch (err) {
    next(err);
  }
};

exports.getProductImages = async (req, res, next) => {
  try {
    const [images] = await pool.execute('SELECT * FROM product_images WHERE product_id = ?', [req.params.id]);
    return success(res, images.map(img => ({ ...img, image_url: getFileUrl(req, img.image_url, 'products') })));
  } catch (err) {
    next(err);
  }
};

exports.deleteProductImage = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM product_images WHERE id = ?', [req.params.id]);
    return success(res, null, 'Image deleted');
  } catch (err) {
    next(err);
  }
};

exports.addVariant = async (req, res, next) => {
  try {
    const { size, color, stock } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO product_variants (product_id, size, color, stock) VALUES (?, ?, ?, ?)',
      [req.params.id, size, color, stock || 0]
    );
    return success(res, { id: result.insertId }, 'Variant added', 201);
  } catch (err) {
    next(err);
  }
};

exports.getVariants = async (req, res, next) => {
  try {
    const [variants] = await pool.execute('SELECT * FROM product_variants WHERE product_id = ?', [req.params.id]);
    return success(res, variants);
  } catch (err) {
    next(err);
  }
};

exports.updateVariant = async (req, res, next) => {
  try {
    const { size, color, stock } = req.body;
    await pool.execute('UPDATE product_variants SET size = ?, color = ?, stock = ? WHERE id = ?',
      [size, color, stock, req.params.id]);
    return success(res, null, 'Variant updated');
  } catch (err) {
    next(err);
  }
};

exports.deleteVariant = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM product_variants WHERE id = ?', [req.params.id]);
    return success(res, null, 'Variant deleted');
  } catch (err) {
    next(err);
  }
};

exports.getInventory = async (req, res, next) => {
  try {
    const [products] = await pool.execute('SELECT id, product_name, stock FROM products WHERE id = ?', [req.params.id]);
    const [variants] = await pool.execute('SELECT * FROM product_variants WHERE product_id = ?', [req.params.id]);
    return success(res, { product: products[0], variants });
  } catch (err) {
    next(err);
  }
};

exports.updateInventory = async (req, res, next) => {
  try {
    const { stock } = req.body;
    const [current] = await pool.execute('SELECT stock FROM products WHERE id = ?', [req.params.id]);
    await pool.execute('UPDATE products SET stock = ? WHERE id = ?', [stock, req.params.id]);
    const { logInventory } = require('../services/inventory.service');
    await logInventory(pool, {
      productId: req.params.id,
      changeQty: Number(stock) - Number(current[0]?.stock || 0),
      stockAfter: Number(stock),
      reason: 'admin_adjust',
      createdBy: req.user.id
    });
    return success(res, null, 'Inventory updated');
  } catch (err) {
    next(err);
  }
};

exports.activateProduct = async (req, res, next) => {
  try {
    await pool.execute("UPDATE products SET status = 'active' WHERE id = ?", [req.params.id]);
    return success(res, null, 'Product activated');
  } catch (err) {
    next(err);
  }
};

exports.deactivateProduct = async (req, res, next) => {
  try {
    await pool.execute("UPDATE products SET status = 'inactive' WHERE id = ?", [req.params.id]);
    return success(res, null, 'Product deactivated');
  } catch (err) {
    next(err);
  }
};

exports.getProductRatings = async (req, res, next) => {
  try {
    const [ratings] = await pool.execute(
      `SELECT AVG(rating) as avg_rating, COUNT(*) as total FROM reviews
       WHERE product_id = ? AND status = 'approved'`,
      [req.params.id]
    );
    return success(res, ratings[0]);
  } catch (err) {
    next(err);
  }
};

exports.recordView = async (req, res, next) => {
  try {
    if (!req.user?.id) return success(res, null, 'View ignored');
    await pool.execute(
      `INSERT INTO recently_viewed (user_id, product_id) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE viewed_at = CURRENT_TIMESTAMP`,
      [req.user.id, req.params.id]
    );
    return success(res, null, 'View recorded');
  } catch (err) {
    next(err);
  }
};

exports.getRecentlyViewed = async (req, res, next) => {
  try {
    const [products] = await pool.execute(
      `${productSelect}
       JOIN recently_viewed rv ON rv.product_id = p.id
       WHERE rv.user_id = ? AND p.status = 'active'
       ORDER BY rv.viewed_at DESC LIMIT 8`,
      [req.user.id]
    );
    return success(res, products.map((p) => formatProduct(req, p)));
  } catch (err) {
    next(err);
  }
};

exports.getProductAnalytics = async (req, res, next) => {
  try {
    const [sales] = await pool.execute(
      'SELECT COALESCE(SUM(quantity), 0) as total_sold FROM order_items WHERE product_id = ?',
      [req.params.id]
    );
    const [views] = await pool.execute('SELECT stock FROM products WHERE id = ?', [req.params.id]);
    return success(res, { total_sold: sales[0].total_sold, stock: views[0]?.stock || 0 });
  } catch (err) {
    next(err);
  }
};
