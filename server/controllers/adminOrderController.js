/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   server/controllers/adminOrderController.js
 * Author: YourboyGeoff
 */
const pool = require('../config/db');

// Which status changes are allowed. Anything not listed here is rejected.
const TRANSITIONS = {
  pending: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

function asString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// GET /api/admin/orders?status=&page=&limit=
async function listOrders(req, res) {
  const status = asString(req.query.status);
  const page = parseInt(asString(req.query.page), 10) || 1;
  const limit = parseInt(asString(req.query.limit), 10) || 20;
  const offset = (page - 1) * limit;

  const params = [];
  let where = 'TRUE';
  if (status) {
    params.push(status);
    where = `o.status = $${params.length}`;
  }

  const countResult = await pool.query(
    `SELECT COUNT(*) AS total FROM orders o WHERE ${where}`,
    params
  );
  const total = parseInt(countResult.rows[0].total, 10);

  const result = await pool.query(
    `SELECT o.id, o.status, o.total_amount, o.created_at,
            u.full_name AS customer_name, u.email AS customer_email,
            COALESCE(SUM(oi.quantity), 0) AS item_count
     FROM orders o
     JOIN users u ON u.id = o.user_id
     LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE ${where}
     GROUP BY o.id, u.id
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  const orders = result.rows.map((row) => ({
    ...row,
    total_amount: Number(row.total_amount),
    item_count: parseInt(row.item_count, 10),
  }));

  res.json({
    orders,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

// GET /api/admin/orders/:id
async function getOrder(req, res) {
  const orderId = parseInt(req.params.id, 10);

  const orderResult = await pool.query(
    `SELECT o.id, o.status, o.total_amount, o.shipping_name, o.shipping_phone,
            o.shipping_address, o.shipping_city, o.created_at,
            u.full_name AS customer_name, u.email AS customer_email
     FROM orders o
     JOIN users u ON u.id = o.user_id
     WHERE o.id = $1`,
    [orderId]
  );
  if (orderResult.rows.length === 0) {
    return res.status(404).json({ message: 'Order not found' });
  }

  const itemsResult = await pool.query(
    `SELECT product_id, product_name, unit_price, quantity
     FROM order_items
     WHERE order_id = $1
     ORDER BY id`,
    [orderId]
  );

  const items = itemsResult.rows.map((row) => ({
    product_id: row.product_id,
    product_name: row.product_name,
    unit_price: Number(row.unit_price),
    quantity: row.quantity,
    line_total: (Math.round(Number(row.unit_price) * 100) * row.quantity) / 100,
  }));

  const order = orderResult.rows[0];
  res.json({ order: { ...order, total_amount: Number(order.total_amount), items } });
}

// PATCH /api/admin/orders/:id/status   body: { status }
async function updateOrderStatus(req, res) {
  const orderId = parseInt(req.params.id, 10);
  const newStatus = req.body.status;

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Lock this order row so two admins can't change it at the same moment.
    const orderResult = await client.query(
      'SELECT id, status FROM orders WHERE id = $1 FOR UPDATE',
      [orderId]
    );
    const order = orderResult.rows[0];

    if (!order) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Order not found' });
    }

    const allowed = TRANSITIONS[order.status];
    if (!allowed.includes(newStatus)) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        message: `An order that is ${order.status} cannot be changed to ${newStatus}`,
        allowed,
      });
    }

    // Cancelling returns the reserved stock to the shelves.
    if (newStatus === 'cancelled') {
      await client.query(
        `UPDATE products p
         SET stock_quantity = p.stock_quantity + oi.quantity
         FROM order_items oi
         WHERE oi.order_id = $1 AND oi.product_id = p.id`,
        [orderId]
      );
    }

    await client.query('UPDATE orders SET status = $1 WHERE id = $2', [newStatus, orderId]);

    await client.query('COMMIT');

    res.json({
      message: `Order status changed to ${newStatus}`,
      order: { id: orderId, status: newStatus },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { listOrders, getOrder, updateOrderStatus };