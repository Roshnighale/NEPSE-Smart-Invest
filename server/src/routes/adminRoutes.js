const express = require('express');
const { body, param, query } = require('express-validator');
const admin = require('../controllers/adminController');
const announcements = require('../controllers/announcementController');
const learning = require('../controllers/adminLearningController');
const market = require('../controllers/adminMarketController');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { TYPES } = require('../models/Announcement');
const { ACTIONS } = require('../models/ActivityLog');
const { SECTORS } = require('../models/Company');
const { sanitizeRequest } = require('../middleware/sanitize');

const router = express.Router();

router.use(protect, authorize('admin')); // administrators only, for every route below

const idParam = param('id').isMongoId().withMessage('Invalid id');
const pageQuery = query('page').optional().isInt({ min: 1, max: 10000 }).withMessage('Invalid page');

// Dashboard
router.get('/overview', admin.getOverview);

// Users
router.get(
  '/users',
  query('role').optional().isIn(['user', 'admin']).withMessage('Unknown role'),
  query('status').optional().isIn(['active', 'inactive']).withMessage('Unknown status'),
  pageQuery,
  validate,
  admin.listUsers,
);
router.patch(
  '/users/:id',
  idParam,
  body('role').optional().isIn(['user', 'admin']).withMessage('Role must be user or admin'),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
  validate,
  admin.updateUser,
);

// Activity log
router.get('/activity', query('action').optional().isIn(ACTIONS).withMessage('Unknown action'), pageQuery, validate, admin.listActivity);

// Announcements
const announcementRules = [
  body('title').isString().trim().isLength({ min: 3, max: 150 }).withMessage('Title must be 3–150 characters'),
  body('body').isString().trim().isLength({ min: 10, max: 3000 }).withMessage('Message must be 10–3000 characters'),
  body('type').optional().isIn(TYPES).withMessage(`Type must be one of: ${TYPES.join(', ')}`),
  body('isPublished').optional().isBoolean().withMessage('isPublished must be true or false').toBoolean(),
];
router.get('/announcements', announcements.listAll);
router.post('/announcements', announcementRules, validate, announcements.create);
router.put('/announcements/:id', idParam, announcementRules, validate, announcements.update);
router.delete('/announcements/:id', idParam, validate, announcements.remove);

// ---------------- Learning content (Phase 11 part B) ----------------
const optionalSlug = body('slug').optional({ values: 'falsy' }).isString().isLength({ max: 80 }).withMessage('Slug is too long');
const publishedRule = body('isPublished').optional().isBoolean().withMessage('isPublished must be true or false').toBoolean();
const orderRule = body('order').optional({ values: 'null' }).isInt({ min: 1, max: 999 }).withMessage('Order must be a whole number from 1 to 999').toInt();

const categoryRules = [
  body('title').isString().trim().isLength({ min: 3, max: 100 }).withMessage('Title must be 3–100 characters'),
  optionalSlug,
  body('description').optional().isString().trim().isLength({ max: 500 }).withMessage('Description can be at most 500 characters'),
  body('level').optional().isIn(['Beginner', 'Intermediate', 'Advanced']).withMessage('Level must be Beginner, Intermediate or Advanced'),
  body('color').optional().matches(/^#[0-9a-fA-F]{6}$/).withMessage('Colour must look like #0b7a4b'),
  orderRule,
  publishedRule,
];
const lessonRules = [
  body('categoryId').isMongoId().withMessage('Choose a category'),
  body('title').isString().trim().isLength({ min: 3, max: 150 }).withMessage('Title must be 3–150 characters'),
  optionalSlug,
  body('summary').isString().trim().isLength({ min: 10, max: 400 }).withMessage('Summary must be 10–400 characters'),
  body('estimatedMinutes').optional().isInt({ min: 1, max: 120 }).withMessage('Reading time must be 1–120 minutes').toInt(),
  orderRule,
  publishedRule,
  body('blocks').isArray({ min: 1 }).withMessage('A lesson needs at least one content block'),
  body('keyTerms').optional().isArray().withMessage('keyTerms must be a list'),
  body('keyTakeaways').optional().isArray().withMessage('keyTakeaways must be a list'),
  body('relatedLessons').optional().isArray().withMessage('relatedLessons must be a list'),
];

router.get('/learning', learning.getOverview);
router.post('/categories', categoryRules, validate, learning.createCategory);
router.put('/categories/:id', idParam, categoryRules, validate, learning.updateCategory);
router.delete('/categories/:id', idParam, validate, learning.deleteCategory);
router.get('/lessons/:id', idParam, validate, learning.getLesson);
router.post('/lessons', lessonRules, validate, learning.createLesson);
router.put('/lessons/:id', idParam, lessonRules, validate, learning.updateLesson);
router.patch(
  '/lessons/:id/publish',
  idParam,
  body('isPublished').isBoolean().withMessage('isPublished must be true or false').toBoolean(),
  validate,
  learning.setLessonPublished,
);
router.delete('/lessons/:id', idParam, validate, learning.deleteLesson);

// ---------------- Companies and market data (Phase 11 part B) ----------------
const symbolParam = param('symbol').matches(/^[A-Za-z0-9]{2,10}$/).withMessage('Invalid symbol');
const companyRules = [
  body('name').isString().trim().isLength({ min: 2, max: 150 }).withMessage('Company name must be 2–150 characters'),
  body('sector').isIn(SECTORS).withMessage('Choose a sector'),
  body('description').optional().isString().trim().isLength({ max: 1000 }).withMessage('Description can be at most 1000 characters'),
  body('website')
    .optional({ values: 'falsy' })
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Website must be a full address starting with https://'),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
];
// A financial figure: a number, or null / empty for "not available".
const amount = (field, { min } = {}) =>
  body(field)
    .optional({ values: 'null' })
    .custom((v) => v === '' || (typeof v === 'number' && Number.isFinite(v) && (min === undefined || v >= min)))
    .withMessage(min === undefined ? `${field} must be a number or empty` : `${field} must be a number of at least ${min}, or empty`);

router.get(
  '/companies',
  query('sector').optional().isIn(SECTORS).withMessage('Unknown sector'),
  query('type').optional().isIn(['sample', 'real']).withMessage('Type must be sample or real'),
  query('status').optional().isIn(['active', 'inactive']).withMessage('Unknown status'),
  validate,
  market.listCompanies,
);
router.post(
  '/companies',
  body('symbol').isString().trim().toUpperCase().matches(/^[A-Z0-9]{2,10}$/).withMessage('Symbol must be 2–10 letters or digits'),
  companyRules,
  validate,
  market.createCompany,
);
router.put('/companies/:symbol', symbolParam, companyRules, validate, market.updateCompany);
router.delete('/companies/:symbol', symbolParam, validate, market.deleteCompany);

router.get('/companies/:symbol/prices', symbolParam, validate, market.getPriceSummary);
router.post(
  '/companies/:symbol/prices',
  express.json({ limit: '2mb' }), // CSV text can be large; app.js skips its 100 KB parser for this route only
  sanitizeRequest,
  symbolParam,
  body('csvText').isString().isLength({ min: 1, max: 2_000_000 }).withMessage('Choose a CSV file (maximum 2 MB)'),
  body('dryRun').optional().isBoolean().withMessage('dryRun must be true or false').toBoolean(),
  body('source')
    .if((value, { req }) => !req.body.dryRun)
    .isString()
    .trim()
    .isLength({ min: 3, max: 300 })
    .withMessage('Say where the data came from (3–300 characters), e.g. "NEPSE website, downloaded 2026-11-27"'),
  validate,
  market.uploadPrices,
);
router.delete('/companies/:symbol/prices', symbolParam, validate, market.deletePrices);

router.get('/companies/:symbol/financials', symbolParam, validate, market.listFinancials);
router.put(
  '/companies/:symbol/financials',
  symbolParam,
  body('fiscalYear').matches(/^\d{4}\/\d{2}$/).withMessage('Fiscal year must look like 2081/82'),
  body('period').optional().isIn(['Annual', 'Q1', 'Q2', 'Q3', 'Q4']).withMessage('Unknown period'),
  amount('netProfit'),
  amount('totalEquity'),
  amount('totalAssets', { min: 0 }),
  amount('sharesOutstanding', { min: 0 }),
  amount('cashDividendPct', { min: 0 }),
  amount('bonusSharePct', { min: 0 }),
  body('reportDate').optional({ values: 'falsy' }).isISO8601().withMessage('Report date must be YYYY-MM-DD').toDate(),
  body('source').optional({ values: 'falsy' }).isString().trim().isLength({ max: 300 }).withMessage('Source can be at most 300 characters'),
  validate,
  market.saveFinancials,
);
router.delete(
  '/companies/:symbol/financials/:reportId',
  symbolParam,
  param('reportId').isMongoId().withMessage('Invalid id'),
  validate,
  market.deleteFinancials,
);

module.exports = router;
