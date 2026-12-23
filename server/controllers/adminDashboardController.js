/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   server/controllers/adminDashboardController.js
 * Author: YourboyGeoff
 */
const pool = require('../config/db');

// GET /api/admin/stats
async function getStats(req, res) {
  const [customers, products, orders, byStatus, lowStock] = await Promise.all([
    pool.query("SELECT COUNT(*) AS total FROM users WHERE role = 'customer'"),
    pool.query(
      'SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE is_active) AS active FROM products'
    ),
    pool.query(
      `SELECT COUNT(*) AS total_orders,
              COALESCE(SUM(total_amount) FILTER (WHERE status <> 'cancelled'), 0) AS revenue
       FROM orders`
    ),
    pool.query('SELECT status, COUNT(*) AS total FROM orders GROUP BY status'),
    pool.query(
      `SELECT id, name, stock_quantity
       FROM products
       WHERE is_active AND stock_quantity <= 5
       ORDER BY stock_quantity ASC, id ASC
       LIMIT 10`
    ),
  ]);

  // Start every status at 0 so the dashboard always has all five.
  const ordersByStatus = { pending: 0, processing: 0, shipped: 0, delivered: 0, cancelled: 0 };
  byStatus.rows.forEach((row) => {
    ordersByStatus[row.status] = parseInt(row.total, 10);
  });

  res.json({
    stats: {
      customers: parseInt(customers.rows[0].total, 10),
      products_total: parseInt(products.rows[0].total, 10),
      products_active: parseInt(products.rows[0].active, 10),
      orders_total: parseInt(orders.rows[0].total_orders, 10),
      revenue_excluding_cancelled: Number(orders.rows[0].revenue),
      orders_by_status: ordersByStatus,
      low_stock: lowStock.rows,
    },
  });
}

module.exports = { getStats };