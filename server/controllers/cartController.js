/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   server/controllers/cartController.js
 * Author: YourboyGeoff
 */
const pool = require('../config/db');

const MAX_PER_LINE = 99;

// Builds the full cart for a user: items, unit count and subtotal.
async function buildCart(userId) {
  const result = await pool.query(
    `SELECT ci.product_id, ci.quantity,
            p.name, p.price, p.image_url, p.stock_quantity, p.is_active
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.user_id = $1
     ORDER BY ci.id`,
    [userId]
  );

  let subtotalCents = 0;
  let itemCount = 0;

  const items = result.rows.map((row) => {
    const lineCents = Math.round(Number(row.price) * 100) * row.quantity;
    subtotalCents += lineCents;
    itemCount += row.quantity;
    return {
      product_id: row.product_id,
      name: row.name,
      price: Number(row.price),
      image_url: row.image_url,
      quantity: row.quantity,
      line_total: lineCents / 100,
      stock_quantity: row.stock_quantity,
      // false if the product was hidden or stock dropped below the quantity
      available: row.is_active && row.stock_quantity >= row.quantity,
    };
  });

  return { items, item_count: itemCount, subtotal: subtotalCents / 100 };
}

// GET /api/cart
async function getCart(req, res) {
  res.json({ cart: await buildCart(req.user.id) });
}

// POST /api/cart/items   body: { product_id, quantity? }
async function addItem(req, res) {
  const productId = req.body.product_id;
  const quantity = req.body.quantity ?? 1;

  const productResult = await pool.query(
    'SELECT id, name, stock_quantity FROM products WHERE id = $1 AND is_active = TRUE',
    [productId]
  );
  const product = productResult.rows[0];

  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  if (product.stock_quantity === 0) {
    return res.status(400).json({ message: `${product.name} is out of stock` });
  }

  const existing = await pool.query(
    'SELECT quantity FROM cart_items WHERE user_id = $1 AND product_id = $2',
    [req.user.id, productId]
  );
  const inCart = existing.rows.length > 0 ? existing.rows[0].quantity : 0;
  const newQuantity = inCart + quantity;

  if (newQuantity > MAX_PER_LINE) {
    return res.status(400).json({ message: `You can add at most ${MAX_PER_LINE} of one product` });
  }
  if (newQuantity > product.stock_quantity) {
    return res.status(400).json({
      message: `Only ${product.stock_quantity} of ${product.name} in stock (you already have ${inCart} in your cart)`,
    });
  }

  // Insert a new row, or update the quantity if this product is already in the cart.
  await pool.query(
    `INSERT INTO cart_items (user_id, product_id, quantity)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, product_id) DO UPDATE SET quantity = EXCLUDED.quantity`,
    [req.user.id, productId, newQuantity]
  );

  res.status(201).json({ message: 'Item added to cart', cart: await buildCart(req.user.id) });
}

// PATCH /api/cart/items/:productId   body: { quantity }
async function updateItem(req, res) {
  const productId = parseInt(req.params.productId, 10);
  const quantity = req.body.quantity;

  const itemResult = await pool.query(
    `SELECT p.name, p.stock_quantity, p.is_active
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.user_id = $1 AND ci.product_id = $2`,
    [req.user.id, productId]
  );
  const item = itemResult.rows[0];

  if (!item) {
    return res.status(404).json({ message: 'Item not found in your cart' });
  }
  if (!item.is_active) {
    return res.status(400).json({ message: `${item.name} is no longer available` });
  }
  if (quantity > item.stock_quantity) {
    return res.status(400).json({
      message: `Only ${item.stock_quantity} of ${item.name} in stock`,
    });
  }

  await pool.query(
    'UPDATE cart_items SET quantity = $1 WHERE user_id = $2 AND product_id = $3',
    [quantity, req.user.id, productId]
  );

  res.json({ message: 'Cart updated', cart: await buildCart(req.user.id) });
}

// DELETE /api/cart/items/:productId
async function removeItem(req, res) {
  const productId = parseInt(req.params.productId, 10);

  const result = await pool.query(
    'DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2',
    [req.user.id, productId]
  );

  if (result.rowCount === 0) {
    return res.status(404).json({ message: 'Item not found in your cart' });
  }

  res.json({ message: 'Item removed', cart: await buildCart(req.user.id) });
}

// DELETE /api/cart
async function clearCart(req, res) {
  await pool.query('DELETE FROM cart_items WHERE user_id = $1', [req.user.id]);
  res.json({ message: 'Cart cleared', cart: await buildCart(req.user.id) });
}

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };