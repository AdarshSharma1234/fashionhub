const logInventory = async (connection, {
  productId,
  variantId = null,
  changeQty,
  stockAfter,
  reason,
  referenceId = null,
  createdBy = null
}) => {
  await connection.execute(
    `INSERT INTO inventory_logs
      (product_id, variant_id, change_qty, stock_after, reason, reference_id, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [productId, variantId, changeQty, stockAfter, reason, referenceId, createdBy]
  );
};

const decrementStock = async (connection, item, orderId, userId) => {
  if (item.variant_id) {
    const [rows] = await connection.execute(
      'SELECT stock FROM product_variants WHERE id = ? AND product_id = ? FOR UPDATE',
      [item.variant_id, item.product_id]
    );
    if (!rows.length || rows[0].stock < item.quantity) {
      const err = new Error(`Insufficient stock for ${item.product_name || 'product'}`);
      err.statusCode = 400;
      throw err;
    }
    await connection.execute(
      'UPDATE product_variants SET stock = stock - ? WHERE id = ?',
      [item.quantity, item.variant_id]
    );
    await logInventory(connection, {
      productId: item.product_id,
      variantId: item.variant_id,
      changeQty: -item.quantity,
      stockAfter: rows[0].stock - item.quantity,
      reason: 'order',
      referenceId: orderId,
      createdBy: userId
    });
  }

  const [products] = await connection.execute(
    'SELECT stock, low_stock_threshold, product_name FROM products WHERE id = ? FOR UPDATE',
    [item.product_id]
  );
  if (!products.length || products[0].stock < item.quantity) {
    const err = new Error(`Insufficient stock for ${products[0]?.product_name || 'product'}`);
    err.statusCode = 400;
    throw err;
  }
  await connection.execute('UPDATE products SET stock = stock - ? WHERE id = ?', [item.quantity, item.product_id]);
  const stockAfter = products[0].stock - item.quantity;
  await logInventory(connection, {
    productId: item.product_id,
    changeQty: -item.quantity,
    stockAfter,
    reason: 'order',
    referenceId: orderId,
    createdBy: userId
  });

  if (stockAfter <= (products[0].low_stock_threshold || 5)) {
    await connection.execute(
      `INSERT INTO notifications (user_id, title, message)
       SELECT id, 'Low stock alert', ? FROM users WHERE role IN ('admin','super_admin')`,
      [`${products[0].product_name} is low on stock (${stockAfter} left).`]
    );
  }
};

const restoreStock = async (connection, item, orderId, userId) => {
  if (item.variant_id) {
    await connection.execute(
      'UPDATE product_variants SET stock = stock + ? WHERE id = ?',
      [item.quantity, item.variant_id]
    );
  }
  await connection.execute('UPDATE products SET stock = stock + ? WHERE id = ?', [item.quantity, item.product_id]);
  const [products] = await connection.execute('SELECT stock FROM products WHERE id = ?', [item.product_id]);
  await logInventory(connection, {
    productId: item.product_id,
    variantId: item.variant_id || null,
    changeQty: item.quantity,
    stockAfter: products[0]?.stock || 0,
    reason: 'restore',
    referenceId: orderId,
    createdBy: userId
  });
};

module.exports = { logInventory, decrementStock, restoreStock };
