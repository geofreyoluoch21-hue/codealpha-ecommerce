/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   server/app.js
 * Author: YourboyGeoff
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const pool = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const isProduction = process.env.NODE_ENV === 'production';

// Stop immediately if the secret is missing or weak, rather than failing later.
if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing from your .env file');
  process.exit(1);
}
if (isProduction && process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters in production');
  process.exit(1);
}

const app = express();

// Behind a hosting provider's proxy (Render, Railway, ...) this gives the real visitor address.
if (isProduction) app.set('trust proxy', 1);

// ---------- Security ----------
// Helmet adds protective headers. The pages use no inline scripts, so scripts
// may only come from this site. Pictures may also come from https links.
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'img-src': ["'self'", 'data:', 'https:'],
      'upgrade-insecure-requests': null, // would break http://localhost during development
    },
  },
}));

// The pages and the API come from the same address, so no other site needs access.
// Set CORS_ORIGIN in .env only if a separate frontend must call this API.
app.use(cors({ origin: process.env.CORS_ORIGIN || false }));

// Limits how often one visitor can try to log in or register (slows down password guessing).
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || (isProduction ? 20 : 200),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

app.use(express.json({ limit: '10kb' })); // lets us read JSON sent in request bodies (small ones only)

// Browsers ask for /favicon.ico automatically: answer with our icon.
app.get('/favicon.ico', (req, res) => {
  res.type('image/svg+xml').sendFile(path.join(__dirname, '..', 'public', 'favicon.svg'));
});

// Serve the frontend files from the "public" folder.
app.use(express.static(path.join(__dirname, '..', 'public')));

// Health check route: proves the server AND database are working.
app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW() AS server_time');
    res.json({ status: 'ok', database: 'connected', time: result.rows[0].server_time });
  } catch (err) {
    console.error('Health check failed:', err.message);
    res.status(500).json({ status: 'error', database: 'not connected' });
  }
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// These two must stay LAST, after all routes.
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, (err) => {
  // Express 5 passes an error here if the server could not start (for example, port in use).
  if (err) {
    console.error(`Could not start the server on port ${PORT}: ${err.message}`);
    process.exit(1);
  }
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Developed by YourboyGeoff');
});
