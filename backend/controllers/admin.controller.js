const pool = require('../config/db');
const { success } = require('../utils/response');
const { getPagination, getFileUrl } = require('../utils/helpers');

exports.getDashboard = async (req, res, next) => {
  try {
    const [[users]] = await pool.execute('SELECT COUNT(*) as total FROM users WHERE role = ?', ['customer']);
    const [[orders]] = await pool.execute('SELECT COUNT(*) as total FROM orders');
    const [[products]] = await pool.execute('SELECT COUNT(*) as total FROM products');
    const [[revenue]] = await pool.execute(
      "SELECT COALESCE(SUM(total_amount), 0) as total FROM orders WHERE order_status NOT IN ('cancelled','returned')"
    );
    const [recentOrders] = await pool.execute(
      'SELECT o.*, u.first_name, u.last_name FROM orders o JOIN users u ON o.user_id = u.id ORDER BY o.created_at DESC LIMIT 5'
    );
    const [monthlySales] = await pool.execute(
      `SELECT DATE_FORMAT(created_at, '%Y-%m') as month, COUNT(*) as orders, SUM(total_amount) as revenue
       FROM orders WHERE order_status NOT IN ('cancelled','returned')
       GROUP BY month ORDER BY month DESC LIMIT 6`
    );

    return success(res, {
      totalUsers: users.total,
      totalOrders: orders.total,
      totalProducts: products.total,
      totalRevenue: parseFloat(revenue.total),
      recentOrders,
      monthlySales
    });
  } catch (err) {
    next(err);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const { page, limit, limitSql } = getPagination(req.query);
    const [count] = await pool.execute('SELECT COUNT(*) as total FROM users');
    const [users] = await pool.execute(
      `SELECT id, first_name, last_name, email, mobile, role, status, created_at FROM users ORDER BY created_at DESC ${limitSql}`
    );
    return success(res, { users, total: count[0].total, page, limit });
  } catch (err) {
    next(err);
  }
};

exports.getAdminOrders = async (req, res, next) => {
  try {
    const [orders] = await pool.execute(
      `SELECT o.*, u.first_name, u.last_name, u.email FROM orders o
       JOIN users u ON o.user_id = u.id ORDER BY o.created_at DESC LIMIT 50`
    );
    return success(res, orders);
  } catch (err) {
    next(err);
  }
};

exports.getAdminProducts = async (req, res, next) => {
  try {
    const [products] = await pool.execute(
      `SELECT p.*, c.category_name, b.brand_name FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN brands b ON p.brand_id = b.id ORDER BY p.created_at DESC`
    );
    const formatted = products.map(p => ({
      ...p,
      thumbnail: p.thumbnail ? getFileUrl(req, p.thumbnail, 'products') : null
    }));
    return success(res, formatted);
  } catch (err) {
    next(err);
  }
};

exports.getRevenue = async (req, res, next) => {
  try {
    const [daily] = await pool.execute(
      `SELECT DATE(created_at) as date, SUM(total_amount) as revenue, COUNT(*) as orders
       FROM orders WHERE order_status NOT IN ('cancelled','returned')
       AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
       GROUP BY DATE(created_at) ORDER BY date`
    );
    const [[total]] = await pool.execute(
      "SELECT COALESCE(SUM(total_amount), 0) as total FROM orders WHERE order_status NOT IN ('cancelled','returned')"
    );
    return success(res, { daily, total: parseFloat(total.total) });
  } catch (err) {
    next(err);
  }
};

exports.getSalesReport = async (req, res, next) => {
  try {
    const [report] = await pool.execute(
      `SELECT DATE_FORMAT(o.created_at, '%Y-%m') as month,
        COUNT(DISTINCT o.id) as total_orders,
        SUM(o.total_amount) as total_revenue,
        AVG(o.total_amount) as avg_order_value
       FROM orders o WHERE o.order_status NOT IN ('cancelled','returned')
       GROUP BY month ORDER BY month DESC`
    );
    return success(res, report);
  } catch (err) {
    next(err);
  }
};

exports.getCustomerReport = async (req, res, next) => {
  try {
    const [report] = await pool.execute(
      `SELECT u.id, u.first_name, u.last_name, u.email,
        COUNT(o.id) as total_orders, COALESCE(SUM(o.total_amount), 0) as total_spent
       FROM users u LEFT JOIN orders o ON u.id = o.user_id AND o.order_status NOT IN ('cancelled','returned')
       WHERE u.role = 'customer' GROUP BY u.id ORDER BY total_spent DESC LIMIT 20`
    );
    return success(res, report);
  } catch (err) {
    next(err);
  }
};

exports.getProductReport = async (req, res, next) => {
  try {
    const [report] = await pool.execute(
      `SELECT p.id, p.product_name, p.stock, p.price,
        COALESCE(SUM(oi.quantity), 0) as units_sold,
        COALESCE(SUM(oi.quantity * oi.price), 0) as revenue
       FROM products p LEFT JOIN order_items oi ON p.id = oi.product_id
       GROUP BY p.id ORDER BY units_sold DESC LIMIT 20`
    );
    return success(res, report);
  } catch (err) {
    next(err);
  }
};

exports.getTopProducts = async (req, res, next) => {
  try {
    const [products] = await pool.execute(
      `SELECT p.id, p.product_name, p.thumbnail, SUM(oi.quantity) as sold
       FROM products p JOIN order_items oi ON p.id = oi.product_id
       GROUP BY p.id ORDER BY sold DESC LIMIT 10`
    );
    return success(res, products.map(p => ({
      ...p,
      thumbnail: p.thumbnail ? getFileUrl(req, p.thumbnail, 'products') : null
    })));
  } catch (err) {
    next(err);
  }
};

exports.getTopCustomers = async (req, res, next) => {
  try {
    const [customers] = await pool.execute(
      `SELECT u.id, u.first_name, u.last_name, u.email, SUM(o.total_amount) as total_spent, COUNT(o.id) as orders
       FROM users u JOIN orders o ON u.id = o.user_id
       WHERE o.order_status NOT IN ('cancelled','returned')
       GROUP BY u.id ORDER BY total_spent DESC LIMIT 10`
    );
    return success(res, customers);
  } catch (err) {
    next(err);
  }
};

exports.getMonthlySales = async (req, res, next) => {
  try {
    const [sales] = await pool.execute(
      `SELECT DATE_FORMAT(created_at, '%b %Y') as month, SUM(total_amount) as revenue, COUNT(*) as orders
       FROM orders WHERE order_status NOT IN ('cancelled','returned')
       GROUP BY DATE_FORMAT(created_at, '%Y-%m') ORDER BY created_at DESC LIMIT 12`
    );
    return success(res, sales);
  } catch (err) {
    next(err);
  }
};

exports.getInventoryReport = async (req, res, next) => {
  try {
    const [lowStock] = await pool.execute(
      "SELECT id, product_name, stock, sku FROM products WHERE stock < 10 AND status = 'active' ORDER BY stock"
    );
    const [[stats]] = await pool.execute(
      "SELECT COUNT(*) as total_products, SUM(stock) as total_stock FROM products WHERE status = 'active'"
    );
    return success(res, { lowStock, stats });
  } catch (err) {
    next(err);
  }
};
