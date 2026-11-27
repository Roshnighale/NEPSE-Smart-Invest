const express = require('express');
const { param } = require('express-validator');
const learn = require('../controllers/learnController');
const validate = require('../middleware/validate');
const { protect, optionalAuth } = require('../middleware/auth');

const router = express.Router();

const slugRule = (name) => param(name).matches(/^[a-z0-9-]{1,100}$/).withMessage('Invalid address');
const lessonIdRule = param('lessonId').isMongoId().withMessage('Invalid lesson id');

// Public (with extra info for logged-in users)
router.get('/categories', optionalAuth, learn.getCategories);
router.get('/lessons/:categorySlug/:lessonSlug', optionalAuth, slugRule('categorySlug'), slugRule('lessonSlug'), validate, learn.getLesson);

// Logged-in users only
router.get('/progress', protect, learn.getProgress);
router.post('/progress/:lessonId', protect, lessonIdRule, validate, learn.markComplete);
router.delete('/progress/:lessonId', protect, lessonIdRule, validate, learn.unmarkComplete);

module.exports = router;
