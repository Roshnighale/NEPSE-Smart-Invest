const express = require('express');
const { body } = require('express-validator');
const calc = require('../controllers/calculatorController');
const validate = require('../middleware/validate');

const router = express.Router();

const qty = body('quantity').isInt({ min: 1, max: 10000000 }).withMessage('Quantity must be a whole number from 1 to 1,00,00,000').toInt();
const price = (field, label) => body(field).isFloat({ min: 0.1, max: 1000000 }).withMessage(`${label} must be between 0.1 and 10,00,000`).toFloat();
const days = body('holdingDays').optional().isInt({ min: 0, max: 36500 }).withMessage('Holding days must be 0 or more').toInt();

// Public calculators — educational estimates using the platform's fee assumptions
router.post(
  '/fees',
  body('side').isIn(['BUY', 'SELL']).withMessage('Side must be BUY or SELL'),
  qty,
  price('price', 'Price'),
  body('buyCostTotal').optional({ values: 'null' }).isFloat({ min: 0 }).withMessage('Purchase cost must be 0 or more').toFloat(),
  days,
  validate,
  calc.fees,
);
router.post('/profit-loss', qty, price('buyPrice', 'Buy price'), price('sellPrice', 'Sell price'), days, validate, calc.profitLoss);
router.post(
  '/affordable',
  body('amount').isFloat({ min: 1, max: 1000000000 }).withMessage('Amount must be between 1 and 1,00,00,00,000').toFloat(),
  price('price', 'Price'),
  validate,
  calc.affordable,
);

module.exports = router;
