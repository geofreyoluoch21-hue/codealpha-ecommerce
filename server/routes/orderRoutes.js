/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   server/routes/orderRoutes.js
 * Author: YourboyGeoff
 */
const express = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { createOrder, listOrders, getOrder } = require('../controllers/orderController');

const router = express.Router();

// Every order route requires a logged-in user.
router.use(authenticate);

const checkoutRules = [
  body('shipping_name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be 2 to 100 characters'),
  body('shipping_phone')
    .trim()
    .matches(/^\+?[0-9 ()-]{7,20}$/)
    .withMessage('Please enter a valid phone number'),
  body('shipping_address')
    .trim()
    .isLength({ min: 5, max: 300 })
    .withMessage('Address must be 5 to 300 characters'),
  body('shipping_city')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('City must be 2 to 100 characters'),
];

const idRules = [
  param('id')
    .isInt({ min: 1, max: 2147483647 })
    .withMessage('Order id must be a positive whole number'),
];

router.post('/', checkoutRules, validate, createOrder);
router.get('/', listOrders);
router.get('/:id', idRules, validate, getOrder);

module.exports = router;