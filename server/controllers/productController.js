const pool = require('../config/db');

// The ONLY sort orders allowed. The user picks a key, never raw SQL.
const SORT_OPTIONS = {
  newest: 'p.created_at DESC, p.id DESC',
  price_asc: 'p.price ASC, p.id ASC',
  price_desc: 'p.price DESC, p.id DESC',
  name: 'p.name ASC, p.id ASC',
};

// Query values can be arrays if the URL repeats a name, so we only accept strings.
function asString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Stop % and _ typed by the user from acting as search wildcards.
function escapeLike(text) {
  return text.replace(/[\\%_]/g, '\\$&');
}

// The database returns prices as text, so convert for the frontend.
function formatProduct(row) {
  return { ...row, price: Number(row.price) };
}

// GET /api/products?search=&category=&sort=&page=&limit=
async function listProducts(req, res) {
  const search = asString(req.query.search);
  const category = parseInt(asString(req.query.category), 10);
  const page = parseInt(asString(req.query.page), 10) || 1;
  const limit = parseInt(asString(req.query.limit), 10) || 12;
  const offset = (page - 1) * limit;
  const orderBy = SORT_OPTIONS[asString(req.query.sort)] || SORT_OPTIONS.newest;

  // Build the WHERE clause step by step. Values go in "params", never into the SQL text.
  const conditions = ['p.is_active = TRUE'];
  const params = [];

  if (search) {
    params.push(`%${escapeLike(search)}%`);
    conditions.push(
      `(p.name ILIKE $${params.length} OR p.description ILIKE $${params.length})`
    );
  }

  if (category) {
    params.push(category);
    conditions.push(`p.category_id = $${params.length}`);
  }

  const where = conditions.join(' AND ');

  const countResult = await pool.query(
    `SELECT COUNT(*) AS total FROM products p WHERE ${where}`,
    params
  );
  const total = parseInt(countResult.rows[0].total, 10);

  const result = await pool.query(
    `SELECT p.id, p.name, p.description, p.price, p.stock_quantity,
            p.image_url, p.category_id, c.name AS category_name
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${where}
     ORDER BY ${orderBy}
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  res.json({
    products: result.rows.map(formatProduct),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

// GET /api/products/:id
async function getProduct(req, res) {
  const result = await pool.query(
    `SELECT p.id, p.name, p.description, p.price, p.stock_quantity,
            p.image_url, p.category_id, c.name AS category_name
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.id = $1 AND p.is_active = TRUE`,
    [req.params.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ message: 'Product not found' });
  }

  res.json({ product: formatProduct(result.rows[0]) });
}

module.exports = { listProducts, getProduct };