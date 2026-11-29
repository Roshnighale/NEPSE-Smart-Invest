const express = require('express');
const { query } = require('express-validator');
const announcements = require('../controllers/announcementController');
const validate = require('../middleware/validate');

const router = express.Router();

// Public: published announcements only
router.get(
  '/',
  query('page').optional().isInt({ min: 1, max: 10000 }).withMessage('Invalid page'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be 1–50'),
  validate,
  announcements.listPublished,
);

module.exports = router;
