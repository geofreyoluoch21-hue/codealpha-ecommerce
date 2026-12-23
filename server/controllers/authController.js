const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const SALT_ROUNDS = 12; // higher = slower to crack, but also slower to compute

function createToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// POST /api/auth/register
async function register(req, res) {
  const { full_name, email, password } = req.body;

  // Is this email already taken?
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // The role is NOT read from the request: new users are always customers.
  const result = await pool.query(
    `INSERT INTO users (full_name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, full_name, email, role, created_at`,
    [full_name, email, passwordHash]
  );

  const user = result.rows[0];
  res.status(201).json({
    message: 'Account created successfully',
    token: createToken(user),
    user,
  });
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;

  const result = await pool.query(
    'SELECT id, full_name, email, role, password_hash FROM users WHERE email = $1',
    [email]
  );
  const user = result.rows[0];

  // Same message whether the email or the password is wrong.
  const passwordOk = user && (await bcrypt.compare(password, user.password_hash));
  if (!passwordOk) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  // Never send the hash back to the client.
  delete user.password_hash;

  res.json({
    message: 'Login successful',
    token: createToken(user),
    user,
  });
}

// GET /api/auth/me   (requires a valid token)
async function getMe(req, res) {
  res.json({ user: req.user });
}

module.exports = { register, login, getMe };