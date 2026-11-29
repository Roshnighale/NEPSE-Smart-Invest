const express = require('express');
const { body, param, query } = require('express-validator');
const trading = require('../controllers/tradingController');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const config = require('../config/tradingConfig');

const router = express.Router();

const orderRules = [
  body('symbol').isString().matches(/^[A-Za-z0-9]{2,10}$/).withMessage('Choose a valid company'),
  body('type').isIn(['BUY', 'SELL']).withMessage('Order type must be BUY or SELL'),
  body('quantity')
    .isInt({ min: config.minQuantity, max: config.maxQuantity })
    .withMessage(`Quantity must be a whole number from ${config.minQuantity} to ${config.maxQuantity.toLocaleString('en-IN')}`)
    .toInt(),
];

// Public
router.get('/fees', trading.getFees);

// Logged-in users only (each user sees and trades only their own portfolio)
router.use(protect);
router.get('/account', trading.getAccount);
router.get('/quote/:symbol', param('symbol').matches(/^[A-Za-z0-9]{2,10}$/).withMessage('Invalid company symbol'), validate, trading.getQuote);
router.post('/preview', orderRules, validate, trading.preview);
router.post('/orders', orderRules, validate, trading.placeOrder);
router.get('/performance', trading.getPerformance);
router.post('/reset', trading.resetPortfolio);
router.get(
  '/transactions',
  query('type').optional().isIn(['BUY', 'SELL']).withMessage('Type must be BUY or SELL'),
  query('symbol').optional().matches(/^[A-Za-z0-9]{1,10}$/).withMessage('Invalid symbol'),
  query('page').optional().isInt({ min: 1, max: 10000 }).withMessage('Invalid page'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1–100'),
  validate,
  trading.listTransactions,
);

module.exports = router;
