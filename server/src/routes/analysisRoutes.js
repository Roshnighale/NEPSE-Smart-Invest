const express = require('express');
const { param, query } = require('express-validator');
const analysis = require('../controllers/analysisController');
const validate = require('../middleware/validate');

const router = express.Router();

/** Optional whole-number query setting within a sensible range. */
const intSetting = (name, min, max, label) =>
  query(name).optional().isInt({ min, max }).withMessage(`${label} must be a whole number from ${min} to ${max}`);

router.get(
  '/technical/:symbol',
  param('symbol').matches(/^[A-Za-z0-9]{2,10}$/).withMessage('Invalid company symbol'),
  intSetting('smaPeriod', 2, 200, 'SMA period'),
  intSetting('emaPeriod', 2, 200, 'EMA period'),
  intSetting('rsiPeriod', 2, 50, 'RSI period'),
  intSetting('macdFast', 2, 50, 'MACD fast period'),
  intSetting('macdSlow', 3, 100, 'MACD slow period'),
  intSetting('macdSignal', 2, 50, 'MACD signal period'),
  intSetting('bbPeriod', 5, 100, 'Bollinger period'),
  query('bbStdDev').optional().isFloat({ min: 1, max: 3 }).withMessage('Bollinger standard deviations must be from 1 to 3'),
  validate,
  analysis.technical,
);

router.get(
  '/fundamental/:symbol',
  param('symbol').matches(/^[A-Za-z0-9]{2,10}$/).withMessage('Invalid company symbol'),
  validate,
  analysis.fundamental,
);

module.exports = router;
