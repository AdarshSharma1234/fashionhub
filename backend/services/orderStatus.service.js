const ALLOWED = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['returned', 'refunded'],
  returned: ['refunded'],
  cancelled: [],
  refunded: []
};

const canTransition = (from, to) => {
  if (from === to) return true;
  return (ALLOWED[from] || []).includes(to);
};

const recordHistory = async (connection, { orderId, fromStatus, toStatus, changedBy = null, note = null }) => {
  await connection.execute(
    `INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, note)
     VALUES (?, ?, ?, ?, ?)`,
    [orderId, fromStatus, toStatus, changedBy, note]
  );
};

const transition = async (connection, { orderId, toStatus, changedBy = null, note = null }) => {
  const [orders] = await connection.execute('SELECT order_status FROM orders WHERE id = ? FOR UPDATE', [orderId]);
  if (!orders.length) {
    const err = new Error('Order not found');
    err.statusCode = 404;
    throw err;
  }
  const fromStatus = orders[0].order_status;
  if (!canTransition(fromStatus, toStatus)) {
    const err = new Error(`Cannot change order from ${fromStatus} to ${toStatus}`);
    err.statusCode = 400;
    throw err;
  }
  if (fromStatus !== toStatus) {
    await connection.execute('UPDATE orders SET order_status = ? WHERE id = ?', [toStatus, orderId]);
    await recordHistory(connection, { orderId, fromStatus, toStatus, changedBy, note });
  }
  return { fromStatus, toStatus };
};

module.exports = { ALLOWED, canTransition, recordHistory, transition };
