const pool = require('../config/db');

const columnExists = async (table, column) => {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) AS cnt FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return rows[0].cnt > 0;
};

const tableExists = async (table) => {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) AS cnt FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
    [table]
  );
  return rows[0].cnt > 0;
};

const addColumn = async (table, column, ddl) => {
  if (!(await tableExists(table))) return;
  if (await columnExists(table, column)) return;
  await pool.execute(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
  console.log(`Added ${table}.${column}`);
};

async function migrate() {
  console.log('Running additive schema migrations...');

  await addColumn('categories', 'department', "department ENUM('garment','cosmetic') NOT NULL DEFAULT 'garment'");
  await addColumn('categories', 'parent_id', 'parent_id BIGINT NULL');
  await addColumn('products', 'product_type', "product_type ENUM('garment','cosmetic') NOT NULL DEFAULT 'garment'");
  await addColumn('products', 'attributes', 'attributes JSON NULL');
  await addColumn('products', 'is_featured', 'is_featured TINYINT NOT NULL DEFAULT 0');
  await addColumn('products', 'low_stock_threshold', 'low_stock_threshold INT NOT NULL DEFAULT 5');
  await addColumn('products', 'updated_at', 'updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');
  await addColumn('orders', 'subtotal_amount', 'subtotal_amount DECIMAL(10,2) NOT NULL DEFAULT 0');
  await addColumn('orders', 'payment_status', "payment_status ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending'");
  await addColumn('orders', 'notes', 'notes VARCHAR(500) NULL');
  await addColumn('order_items', 'unit_price', 'unit_price DECIMAL(10,2) NULL');
  await addColumn('order_items', 'product_name', 'product_name VARCHAR(255) NULL');
  await addColumn('order_items', 'sku', 'sku VARCHAR(100) NULL');
  await addColumn('payments', 'razorpay_signature', 'razorpay_signature VARCHAR(255) NULL');
  await addColumn('payments', 'currency', "currency VARCHAR(10) NOT NULL DEFAULT 'INR'");
  await addColumn('payments', 'refund_id', 'refund_id VARCHAR(255) NULL');
  await addColumn('payments', 'refund_amount', 'refund_amount DECIMAL(10,2) DEFAULT 0');
  await addColumn('payments', 'failure_reason', 'failure_reason VARCHAR(500) NULL');
  await addColumn('coupons', 'max_discount', 'max_discount DECIMAL(10,2) NULL');
  await addColumn('users', 'email_verified_at', 'email_verified_at TIMESTAMP NULL');

  try {
    await pool.execute(
      "ALTER TABLE orders MODIFY order_status ENUM('pending','confirmed','processing','shipped','delivered','cancelled','returned','refunded') NOT NULL DEFAULT 'pending'"
    );
  } catch (err) {
    console.warn('order_status enum update skipped:', err.message);
  }

  const tables = [
    `CREATE TABLE IF NOT EXISTS order_status_history (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      order_id BIGINT NOT NULL,
      from_status VARCHAR(50),
      to_status VARCHAR(50) NOT NULL,
      changed_by BIGINT NULL,
      note VARCHAR(500),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_osh_order (order_id)
    )`,
    `CREATE TABLE IF NOT EXISTS inventory_logs (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      product_id BIGINT NOT NULL,
      variant_id BIGINT NULL,
      change_qty INT NOT NULL,
      stock_after INT NOT NULL,
      reason VARCHAR(50) NOT NULL,
      reference_id BIGINT NULL,
      created_by BIGINT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_inv_product (product_id)
    )`,
    `CREATE TABLE IF NOT EXISTS webhook_events (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      provider VARCHAR(50) NOT NULL DEFAULT 'razorpay',
      event_id VARCHAR(255) NOT NULL,
      event_type VARCHAR(100) NOT NULL,
      payload JSON,
      processed TINYINT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_webhook_event (provider, event_id)
    )`,
    `CREATE TABLE IF NOT EXISTS recently_viewed (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NOT NULL,
      product_id BIGINT NOT NULL,
      viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_recent_view (user_id, product_id)
    )`
  ];

  for (const sql of tables) {
    await pool.execute(sql);
  }

  console.log('Migration complete.');
  process.exit(0);
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
