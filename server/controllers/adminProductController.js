/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   server/controllers/adminProductController.js
 * Author: YourboyGeoff
 */
const pool = require('../config/db');

const PRODUCT_COLUMNS = `p.id, p.name, p.description, p.price, p.stock_quantity,
  p.image_url, p.is_active, p.category_id, c.name AS category_name, p.created_at`;

// The ONLY columns an admin may change. Column names never come from the request.
const EDITABLE_FIELDS = [
  'name', 'description', 'price', 'stock_quantity', 'category_id', 'image_url', 'is_active',
];

function asString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Stop % and _ typed by the user from acting as search wildcards.
function escapeLike(text) {
  return text.replace(/[\\%_]/g, '\\$&');
}

function formatProduct(row) {
  return { ...row, price: Number(row.price) };
}

async function findProduct(id) {
  const result = await pool.query(
    `SELECT ${PRODUCT_COLUMNS}
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.id = $1`,
    [id]
  );
  return result.rows[0] ? formatProduct(result.rows[0]) : null;
}

// GET /api/admin/products?search=&page=&limit=   (includes hidden products)
async function listProducts(req, res) {
  const search = asString(req.query.search);
  const page = parseInt(asString(req.query.page), 10) || 1;
  const limit = parseInt(asString(req.query.limit), 10) || 20;
  const offset = (page - 1) * limit;

  const params = [];
  let where = 'TRUE';
  if (search) {
    params.push(`%${escapeLike(search)}%`);
    where = `p.name ILIKE $${params.length}`;
  }

  const countResult = await pool.query(
    `SELECT COUNT(*) AS total FROM products p WHERE ${where}`,
    params
  );
  const total = parseInt(countResult.rows[0].total, 10);

  const result = await pool.query(
    `SELECT ${PRODUCT_COLUMNS}
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${where}
     ORDER BY p.id DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  res.json({
    products: result.rows.map(formatProduct),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

// GET /api/admin/products/:id
async function getProduct(req, res) {
  const product = await findProduct(parseInt(req.params.id, 10));
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  res.json({ product });
}

// POST /api/admin/products
async function createProduct(req, res) {
  const { name, description, price, stock_quantity, category_id, image_url, is_active } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO products
         (category_id, name, description, price, stock_quantity, image_url, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [
        category_id ?? null,
        name,
        description || null,
        price,
        stock_quantity,
        image_url || null,
        is_active ?? true,
      ]
    );

    const product = await findProduct(result.rows[0].id);
    res.status(201).json({ message: 'Product created', product });
  } catch (err) {
    // 23503 = foreign key violation: the category id doesn't exist.
    if (err.code === '23503') {
      return res.status(400).json({ message: 'That category does not exist' });
    }
    throw err;
  }
}

// PATCH /api/admin/products/:id   (send only the fields you want to change)
async function updateProduct(req, res) {
  const id = parseInt(req.params.id, 10);

  const sets = [];
  const params = [];
  for (const field of EDITABLE_FIELDS) {
    if (req.body[field] !== undefined) {
      params.push(req.body[field] === '' ? null : req.body[field]);
      sets.push(`${field} = $${params.length}`);
    }
  }

  params.push(id);

  try {
    const result = await pool.query(
      `UPDATE products SET ${sets.join(', ')} WHERE id = $${params.length} RETURNING id`,
      params
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const product = await findProduct(id);
    res.json({ message: 'Product updated', product });
  } catch (err) {
    if (err.code === '23503') {
      return res.status(400).json({ message: 'That category does not exist' });
    }
    throw err;
  }
}

// DELETE /api/admin/products/:id
async function deleteProduct(req, res) {
  const id = parseInt(req.params.id, 10);

  const exists = await pool.query('SELECT id FROM products WHERE id = $1', [id]);
  if (exists.rows.length === 0) {
    return res.status(404).json({ message: 'Product not found' });
  }

  // Products that appear in past orders must stay in the database,
  // so we hide them instead of deleting them.
  const used = await pool.query('SELECT 1 FROM order_items WHERE product_id = $1 LIMIT 1', [id]);
  if (used.rows.length > 0) {
    await pool.query('UPDATE products SET is_active = FALSE WHERE id = $1', [id]);
    return res.json({
      message: 'This product appears in past orders, so it was hidden (archived) instead of deleted',
      archived: true,
    });
  }

  await pool.query('DELETE FROM products WHERE id = $1', [id]);
  res.json({ message: 'Product deleted', archived: false });
}

module.exports = { listProducts, getProduct, createProduct, updateProduct, deleteProduct };