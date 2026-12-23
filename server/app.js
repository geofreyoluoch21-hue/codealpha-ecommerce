/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   server/app.js
 * Author: YourboyGeoff
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const pool = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes'); // new
const { notFound, errorHandler } = require('./middleware/errorHandler');

// Stop immediately if the secret is missing, rather than failing later.
if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing from your .env file');
  process.exit(1);
}

const app = express();

// Middleware: code that runs on every request before your routes.
app.use(cors());
app.use(express.json()); // lets us read JSON sent in request bodies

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
app.use('/api/admin', adminRoutes); // new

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