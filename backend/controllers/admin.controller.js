const pool = require('../config/db');
const { success, error } = require('../utils/response');
const { getPagination, getFileUrl } = require('../utils/helpers');

const dateFilter = (query, alias = 'o') => {
  const params = [];
  let sql = '';
  if (query.from) {
    sql += ` AND ${alias}.created_at >= ?`;
    params.push(query.from);
  }
  if (query.to) {
    sql += ` AND ${alias}.created_at < DATE_ADD(?, INTERVAL 1 DAY)`;
    params.push(query.to);
  }
  return { sql, params };
};


const applyDateAlias = (sql = '', alias) => {
  return sql
    .replace(/\bo\./g, `${alias}.`)
    .replace(/(?<![\w.])created_at\b/g, `${alias}.created_at`);
};

exports.getDashboard = async (req, res, next) => {
  try {
    const range = dateFilter(req.query);

    // Customers and registrations
    const [[users]] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM users
       WHERE role = 'customer'`
    );

    const [[newUsers]] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM users u
       WHERE u.role = 'customer'
       ${applyDateAlias(range.sql, 'u')}`,
      range.params
    );

    // Products and stock
    const [[activeProducts]] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM products
       WHERE status = 'active'`
    );

    const [[lowStock]] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM products
       WHERE status = 'active'
         AND stock <= low_stock_threshold`
    );

    const [lowStockProducts] = await pool.execute(
      `SELECT id, product_name, sku, stock, low_stock_threshold
       FROM products
       WHERE status = 'active'
         AND stock <= low_stock_threshold
       ORDER BY stock ASC
       LIMIT 10`
    );

    // Orders
    const [[orders]] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM orders o
       WHERE 1 = 1 ${applyDateAlias(range.sql, 'o')}`,
      range.params
    );

    const [ordersByStatus] = await pool.execute(
      `SELECT o.order_status, COUNT(*) AS total
       FROM orders o
       WHERE 1 = 1 ${applyDateAlias(range.sql, 'o')}
       GROUP BY o.order_status`,
      range.params
    );

    const [[gross]] = await pool.execute(
      `SELECT COALESCE(SUM(o.total_amount), 0) AS total
       FROM orders o
       WHERE o.order_status <> 'cancelled'
       ${applyDateAlias(range.sql, 'o')}`,
      range.params
    );

    // Successful payments
    const [[paidRevenue]] = await pool.execute(
      `SELECT COALESCE(SUM(p.amount), 0) AS total
       FROM payments p
       JOIN orders o ON o.id = p.order_id
       WHERE p.payment_status = 'success'
       ${applyDateAlias(range.sql, 'p')}`,
      range.params
    );

    // Refunds: use the existing amount column.
    // This avoids the unknown-column error for p.refund_amount.
    const [[refunds]] = await pool.execute(
      `SELECT COALESCE(SUM(p.amount), 0) AS total,
              COUNT(*) AS count
       FROM payments p
       WHERE p.payment_status = 'refunded'
       ${applyDateAlias(range.sql, 'p')}`,
      range.params
    );

    const [[failures]] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM payments p
       WHERE p.payment_status = 'failed'
       ${applyDateAlias(range.sql, 'p')}`,
      range.params
    );

    // Recent orders
    const [recentOrders] = await pool.execute(
      `SELECT o.*, u.first_name, u.last_name
       FROM orders o
       JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC
       LIMIT 8`
    );

    // Daily sales: last 14 days
    const [dailySales] = await pool.execute(
      `SELECT DATE(p.created_at) AS period,
              COALESCE(SUM(p.amount), 0) AS paid_revenue,
              COUNT(*) AS payments
       FROM payments p
       WHERE p.payment_status = 'success'
         AND p.created_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
       GROUP BY DATE(p.created_at)
       ORDER BY period`
    );

    // Weekly sales: last 12 weeks
    const [weeklySales] = await pool.execute(
      `SELECT YEARWEEK(p.created_at, 1) AS period,
              COALESCE(SUM(p.amount), 0) AS paid_revenue
       FROM payments p
       WHERE p.payment_status = 'success'
         AND p.created_at >= DATE_SUB(CURDATE(), INTERVAL 12 WEEK)
       GROUP BY YEARWEEK(p.created_at, 1)
       ORDER BY period`
    );

    // Monthly sales: last 12 available months
    const [monthlySales] = await pool.execute(
      `SELECT DATE_FORMAT(p.created_at, '%Y-%m') AS period,
              COALESCE(SUM(p.amount), 0) AS paid_revenue,
              COUNT(*) AS payments
       FROM payments p
       WHERE p.payment_status = 'success'
       GROUP BY DATE_FORMAT(p.created_at, '%Y-%m')
       ORDER BY period DESC
       LIMIT 12`
    );

    // Department sales
    const [departmentSales] = await pool.execute(
      `SELECT COALESCE(p.product_type, c.department, 'garment') AS department,
              COALESCE(SUM(oi.quantity * oi.price), 0) AS gross_sales,
              COALESCE(SUM(oi.quantity), 0) AS units
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN products p ON p.id = oi.product_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE o.order_status <> 'cancelled'
       ${applyDateAlias(range.sql, 'o')}
       GROUP BY COALESCE(p.product_type, c.department, 'garment')`,
      range.params
    );

    // Top-selling products
    const [topProducts] = await pool.execute(
      `SELECT p.id,
              p.product_name,
              p.thumbnail,
              SUM(oi.quantity) AS sold,
              SUM(oi.quantity * oi.price) AS gross_sales
       FROM products p
       JOIN order_items oi ON oi.product_id = p.id
       JOIN orders o ON o.id = oi.order_id
       WHERE o.order_status <> 'cancelled'
       GROUP BY p.id, p.product_name, p.thumbnail
       ORDER BY sold DESC
       LIMIT 8`
    );

    // Customer registrations by date
    const [registrationsByDate] = await pool.execute(
      `SELECT DATE(u.created_at) AS date,
              COUNT(*) AS total
       FROM users u
       WHERE u.role = 'customer'
         AND u.created_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
       GROUP BY DATE(u.created_at)
       ORDER BY date`
    );

    return success(res, {
      totalUsers: Number(users.total),
      newRegistrations: Number(newUsers.total),
      registrationsByDate,

      activeProducts: Number(activeProducts.total),
      totalProducts: Number(activeProducts.total),
      lowStockCount: Number(lowStock.total),
      lowStockProducts,

      totalOrders: Number(orders.total),
      ordersByStatus,

      grossSales: Number(gross.total),
      paidRevenue: Number(paidRevenue.total),
      refunds: Number(refunds.total),
      refundCount: Number(refunds.count),
      paymentFailures: Number(failures.total),
      totalRevenue: Number(paidRevenue.total),

      recentOrders,
      dailySales,
      weeklySales,
      monthlySales,
      departmentSales,

      topProducts: topProducts.map((p) => ({
        ...p,
        thumbnail: p.thumbnail
          ? getFileUrl(req, p.thumbnail, 'products')
          : null
      }))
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

exports.updateUserStatus = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    const { status } = req.body;
    const allowed = ['active', 'inactive', 'blocked'];

    if (!Number.isInteger(userId) || userId <= 0) {
      return error(res, 'Invalid user id', 400);
    }

    if (!allowed.includes(status)) {
      return error(res, 'Status must be active, inactive, or blocked', 400);
    }

    if (userId === req.user.id) {
      return error(res, 'You cannot change your own account status', 400);
    }

    const [users] = await pool.execute(
      'SELECT id, role, status FROM users WHERE id = ?',
      [userId]
    );

    if (!users.length) {
      return error(res, 'User not found', 404);
    }

    if (users[0].role === 'super_admin' && req.user.role !== 'super_admin') {
      return error(res, 'Only a super admin can update another super admin', 403);
    }

    await pool.execute('UPDATE users SET status = ? WHERE id = ?', [status, userId]);

    const [updated] = await pool.execute(
      `SELECT id, first_name, last_name, email, mobile, role, status, created_at
       FROM users WHERE id = ?`,
      [userId]
    );

    return success(res, updated[0], 'User status updated');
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
      "SELECT id, product_name, stock, sku, low_stock_threshold FROM products WHERE stock <= COALESCE(low_stock_threshold, 10) AND status = 'active' ORDER BY stock"
    );
    const [[stats]] = await pool.execute(
      "SELECT COUNT(*) as total_products, SUM(stock) as total_stock FROM products WHERE status = 'active'"
    );
    return success(res, { lowStock, stats });
  } catch (err) {
    next(err);
  }
};

exports.getPayments = async (req, res, next) => {
  try {
    const [payments] = await pool.execute(
      `SELECT p.*, o.order_number, u.first_name, u.last_name, u.email
       FROM payments p
       JOIN orders o ON o.id = p.order_id
       JOIN users u ON u.id = o.user_id
       ORDER BY p.created_at DESC LIMIT 100`
    );
    return success(res, payments);
  } catch (err) {
    next(err);
  }
};

exports.exportSalesCsv = async (req, res, next) => {
  try {
    const range = dateFilter(req.query);
    const [rows] = await pool.execute(
      `SELECT o.order_number, o.created_at, o.order_status, o.payment_method, o.payment_status,
              o.subtotal_amount, o.discount_amount, o.shipping_cost, o.total_amount,
              u.email, u.first_name, u.last_name
       FROM orders o JOIN users u ON u.id = o.user_id
       WHERE 1=1${range.sql}
       ORDER BY o.created_at DESC`,
      range.params
    );
    const header = 'order_number,created_at,customer,email,status,payment_method,payment_status,subtotal,discount,shipping,total\n';
    const body = rows.map((r) => [
      r.order_number,
      r.created_at.toISOString ? r.created_at.toISOString() : r.created_at,
      `"${r.first_name} ${r.last_name}"`,
      r.email,
      r.order_status,
      r.payment_method,
      r.payment_status,
      r.subtotal_amount,
      r.discount_amount,
      r.shipping_cost,
      r.total_amount
    ].join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="fashionhub-sales.csv"');
    return res.send(header + body);
  } catch (err) {
    next(err);
  }
};
