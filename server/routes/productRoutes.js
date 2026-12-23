const express = require('express');
const { query, param } = require('express-validator');
const validate = require('../middleware/validate');
const { listProducts, getProduct } = require('../controllers/productController');

const router = express.Router();

const listRules = [
  query('search').optional().isString().isLength({ max: 100 })
    .withMessage('Search text must be at most 100 characters'),
  query('category').optional().isInt({ min: 1, max: 2147483647 })
    .withMessage('Category must be a positive whole number'),
  query('page').optional().isInt({ min: 1, max: 100000 })
    .withMessage('Page must be a positive whole number'),
  query('limit').optional().isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  query('sort').optional().isIn(['newest', 'price_asc', 'price_desc', 'name'])
    .withMessage('Sort must be one of: newest, price_asc, price_desc, name'),
];

const idRules = [
  param('id').isInt({ min: 1, max: 2147483647 })
    .withMessage('Product id must be a positive whole number'),
];

router.get('/', listRules, validate, listProducts);
router.get('/:id', idRules, validate, getProduct);

module.exports = router;