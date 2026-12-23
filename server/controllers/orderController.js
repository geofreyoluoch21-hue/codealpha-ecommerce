/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   server/controllers/orderController.js
 * Author: YourboyGeoff
 */
const pool = require('../config/db');

// Loads one order with its items. Returns null if it doesn't exist or isn't this user's.
async function getOrderWithItems(orderId, userId) {
  const orderResult = await pool.query(
    `SELECT id, status, total_amount, shipping_name, shipping_phone,
            shipping_address, shipping_city, created_at
     FROM orders
     WHERE id = $1 AND user_id = $2`,
    [orderId, userId]
  );
  if (orderResult.rows.length === 0) return null;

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
  return { ...order, total_amount: Number(order.total_amount), items };
}

// POST /api/orders   (checkout)
async function createOrder(req, res) {
  const { shipping_name, shipping_phone, shipping_address, shipping_city } = req.body;

  // A transaction needs ONE dedicated connection, not the shared pool.
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Read the cart and LOCK the product rows until this transaction ends.
    // Ordering by product id means two checkouts always lock in the same order,
    // which prevents deadlocks.
    const cartResult = await client.query(
      `SELECT ci.product_id, ci.quantity,
              p.name, p.price, p.stock_quantity, p.is_active
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = $1
       ORDER BY p.id
       FOR UPDATE OF p`,
      [req.user.id]
    );
    const cartRows = cartResult.rows;

    if (cartRows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Your cart is empty' });
    }

    // Check every line before changing anything.
    const problems = [];
    for (const row of cartRows) {
      if (!row.is_active) {
        problems.push({ product_id: row.product_id, name: row.name, requested: row.quantity, available: 0 });
      } else if (row.quantity > row.stock_quantity) {
        problems.push({
          product_id: row.product_id,
          name: row.name,
          requested: row.quantity,
          available: row.stock_quantity,
        });
      }
    }
    if (problems.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        message: 'Some items in your cart are no longer available in the quantity you chose',
        problems,
      });
    }

    // Total in whole cents, to avoid floating-point errors.
    const totalCents = cartRows.reduce(
      (sum, row) => sum + Math.round(Number(row.price) * 100) * row.quantity,
      0
    );

    const orderResult = await client.query(
      `INSERT INTO orders
         (user_id, total_amount, shipping_name, shipping_phone, shipping_address, shipping_city)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [req.user.id, totalCents / 100, shipping_name, shipping_phone, shipping_address, shipping_city]
    );
    const orderId = orderResult.rows[0].id;

    for (const row of cartRows) {
      // Copy the name and price AT THIS MOMENT into the order.
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity)
         VALUES ($1, $2, $3, $4, $5)`,
        [orderId, row.product_id, row.name, row.price, row.quantity]
      );

      // The CHECK (stock_quantity >= 0) in the schema is a second safety net.
      await client.query(
        'UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2',
        [row.quantity, row.product_id]
      );
    }

    await client.query('DELETE FROM cart_items WHERE user_id = $1', [req.user.id]);

    await client.query('COMMIT');

    const order = await getOrderWithItems(orderId, req.user.id);
    res.status(201).json({ message: 'Order placed successfully', order });
  } catch (err) {
    // Anything unexpected: undo everything, then let the error handler respond.
    await client.query('ROLLBACK');
    throw err;
  } finally {
    // Always give the connection back to the pool.
    client.release();
  }
}

// GET /api/orders   (this user's order history, newest first)
async function listOrders(req, res) {
  const result = await pool.query(
    `SELECT o.id, o.status, o.total_amount, o.created_at,
            COALESCE(SUM(oi.quantity), 0) AS item_count
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE o.user_id = $1
     GROUP BY o.id
     ORDER BY o.created_at DESC, o.id DESC`,
    [req.user.id]
  );

  const orders = result.rows.map((row) => ({
    ...row,
    total_amount: Number(row.total_amount),
    item_count: parseInt(row.item_count, 10),
  }));

  res.json({ orders });
}

// GET /api/orders/:id
async function getOrder(req, res) {
  const order = await getOrderWithItems(parseInt(req.params.id, 10), req.user.id);

  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }

  res.json({ order });
}

module.exports = { createOrder, listOrders, getOrder };