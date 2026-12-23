/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   server/routes/cartRoutes.js
 * Author: YourboyGeoff
 */
const express = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const {
  getCart, addItem, updateItem, removeItem, clearCart,
} = require('../controllers/cartController');

const router = express.Router();

// Every cart route requires a logged-in user.
router.use(authenticate);

const productIdParam = param('productId')
  .isInt({ min: 1, max: 2147483647 })
  .withMessage('Product id must be a positive whole number');

const addRules = [
  body('product_id')
    .isInt({ min: 1, max: 2147483647 })
    .withMessage('product_id must be a positive whole number')
    .toInt(),
  body('quantity')
    .optional()
    .isInt({ min: 1, max: 99 })
    .withMessage('Quantity must be a whole number from 1 to 99')
    .toInt(),
];

const updateRules = [
  productIdParam,
  body('quantity')
    .isInt({ min: 1, max: 99 })
    .withMessage('Quantity must be a whole number from 1 to 99')
    .toInt(),
];

router.get('/', getCart);
router.post('/items', addRules, validate, addItem);
router.patch('/items/:productId', updateRules, validate, updateItem);
router.delete('/items/:productId', [productIdParam], validate, removeItem);
router.delete('/', clearCart);

module.exports = router;