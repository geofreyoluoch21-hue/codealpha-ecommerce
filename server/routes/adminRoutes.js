/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   server/routes/adminRoutes.js
 * Author: YourboyGeoff
 */
const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, requireAdmin } = require('../middleware/auth');
const productCtrl = require('../controllers/adminProductController');
const orderCtrl = require('../controllers/adminOrderController');
const { getStats } = require('../controllers/adminDashboardController');

const router = express.Router();

// Every route in this file needs a logged-in ADMIN.
router.use(authenticate, requireAdmin);

const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const UPDATABLE = ['name', 'description', 'price', 'stock_quantity', 'category_id', 'image_url', 'is_active'];

// A picture may be a full http(s) link, or a file stored in this project's
// public/images/products folder. Anything else (javascript:, data:, ...) is refused.
const LOCAL_IMAGE = /^\/images\/products\/[A-Za-z0-9._-]+\.(svg|png|jpe?g|webp|gif)$/i;

function isAllowedImage(value) {
  if (typeof value !== 'string' || value.length > 500) return false;
  if (LOCAL_IMAGE.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

const idParam = param('id')
  .isInt({ min: 1, max: 2147483647 })
  .withMessage('Id must be a positive whole number');

// When creating, fields are required. When editing, they are all optional.
function productRules(isCreate) {
  const field = (name) => (isCreate ? body(name) : body(name).optional());

  return [
    field('name').trim().isLength({ min: 2, max: 200 })
      .withMessage('Name must be 2 to 200 characters'),
    body('description').optional({ values: 'null' }).isString().trim().isLength({ max: 2000 })
      .withMessage('Description must be at most 2000 characters'),
    field('price').matches(/^\d{1,8}(\.\d{1,2})?$/)
      .withMessage('Price must be a positive number with at most 2 decimals'),
    field('stock_quantity').isInt({ min: 0, max: 1000000 })
      .withMessage('Stock must be a whole number from 0 to 1000000').toInt(),
    body('category_id').optional({ values: 'null' }).isInt({ min: 1, max: 2147483647 })
      .withMessage('Category id must be a positive whole number').toInt(),
    body('image_url').optional({ values: 'falsy' })
      .custom((value) => {
        if (!isAllowedImage(value)) {
          throw new Error('Image must be a full http(s) link or a path like /images/products/name.jpg');
        }
        return true;
      }),
    body('is_active').optional().isBoolean().withMessage('is_active must be true or false').toBoolean(),
  ];
}

const atLeastOneField = body().custom((_, { req }) => {
  const sent = req.body || {};
  return UPDATABLE.some((f) => sent[f] !== undefined);
}).withMessage('Send at least one field to update');

const listRules = [
  query('search').optional().isString().isLength({ max: 100 }).withMessage('Search is too long'),
  query('page').optional().isInt({ min: 1, max: 100000 }).withMessage('Page must be a positive whole number'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
];

const orderListRules = [
  query('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  query('page').optional().isInt({ min: 1, max: 100000 }).withMessage('Page must be a positive whole number'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
];

const statusRules = [
  idParam,
  body('status').isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
];

// Dashboard
router.get('/stats', getStats);

// Products
router.get('/products', listRules, validate, productCtrl.listProducts);
router.get('/products/:id', [idParam], validate, productCtrl.getProduct);
router.post('/products', productRules(true), validate, productCtrl.createProduct);
router.patch('/products/:id', [idParam, atLeastOneField, ...productRules(false)], validate, productCtrl.updateProduct);
router.delete('/products/:id', [idParam], validate, productCtrl.deleteProduct);

// Orders
router.get('/orders', orderListRules, validate, orderCtrl.listOrders);
router.get('/orders/:id', [idParam], validate, orderCtrl.getOrder);
router.patch('/orders/:id/status', statusRules, validate, orderCtrl.updateOrderStatus);

module.exports = router;