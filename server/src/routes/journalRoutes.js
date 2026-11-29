const express = require('express');
const { body, param, query } = require('express-validator');
const journal = require('../controllers/journalController');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { ENTRY_TYPES } = require('../models/JournalEntry');

const router = express.Router();

const idRule = param('id').isMongoId().withMessage('Invalid journal entry id');
const text = (field, label) => body(field).optional({ values: 'null' }).isString().withMessage(`${label} must be text`).trim().isLength({ max: 2000 }).withMessage(`${label} cannot exceed 2000 characters`);

const entryRules = [
  body('title').isString().withMessage('Title is required').trim().isLength({ min: 3, max: 100 }).withMessage('Title must be 3–100 characters'),
  body('entryType').optional().isIn(ENTRY_TYPES).withMessage(`Type must be one of: ${ENTRY_TYPES.join(', ')}`),
  body('symbol').optional({ values: 'falsy' }).matches(/^[A-Za-z0-9]{2,10}$/).withMessage('Invalid company symbol'),
  body('transactionId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid transaction'),
  text('tradeReason', 'Reason'),
  text('observations', 'Observations'),
  text('lessonsLearned', 'Lessons learned'),
  body('tags').optional().isArray({ max: 5 }).withMessage('Use at most 5 tags'),
  body('tags.*').isString().trim().isLength({ min: 1, max: 20 }).withMessage('Each tag must be 1–20 characters'),
  body().custom((b) => Boolean(b.tradeReason?.trim() || b.observations?.trim() || b.lessonsLearned?.trim())).withMessage('Write at least one of: reason, observations or lessons learned'),
];

router.use(protect);

router.get(
  '/',
  query('type').optional().isIn(ENTRY_TYPES).withMessage('Unknown entry type'),
  query('symbol').optional().matches(/^[A-Za-z0-9]{1,10}$/).withMessage('Invalid symbol'),
  query('page').optional().isInt({ min: 1, max: 10000 }).withMessage('Invalid page'),
  validate,
  journal.list,
);
router.get('/:id', idRule, validate, journal.getOne);
router.post('/', entryRules, validate, journal.create);
router.put('/:id', idRule, entryRules, validate, journal.update);
router.delete('/:id', idRule, validate, journal.remove);

module.exports = router;
