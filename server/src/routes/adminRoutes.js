const express = require('express');
const { body, param, query } = require('express-validator');
const admin = require('../controllers/adminController');
const announcements = require('../controllers/announcementController');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { TYPES } = require('../models/Announcement');
const { ACTIONS } = require('../models/ActivityLog');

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

module.exports = router;
