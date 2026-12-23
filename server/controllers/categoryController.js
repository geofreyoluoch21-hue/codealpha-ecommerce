const pool = require('../config/db');

// GET /api/categories
async function listCategories(req, res) {
  const result = await pool.query(
    `SELECT c.id, c.name, c.description,
            COUNT(p.id) FILTER (WHERE p.is_active) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     GROUP BY c.id
     ORDER BY c.name`
  );

  // COUNT comes back from the database as text, so convert it to a number.
  const categories = result.rows.map((row) => ({
    ...row,
    product_count: parseInt(row.product_count, 10),
  }));

  res.json({ categories });
}

module.exports = { listCategories };