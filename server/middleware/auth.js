/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   server/middleware/auth.js
 * Author: YourboyGeoff
 */
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

async function authenticate(req, res, next) {
  // Expected header: Authorization: Bearer <token>
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }

  const result = await pool.query(
    'SELECT id, full_name, email, role FROM users WHERE id = $1',
    [payload.id]
  );

  if (result.rows.length === 0) {
    return res.status(401).json({ message: 'User no longer exists' });
  }

  req.user = result.rows[0]; // available to later route handlers
  next();
}

// Must run AFTER authenticate. The role comes from the database, not the token.
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
}

module.exports = { authenticate, requireAdmin };