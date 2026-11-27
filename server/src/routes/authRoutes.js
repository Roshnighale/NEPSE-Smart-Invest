const express = require('express');
const auth = require('../controllers/authController');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { authLimiter, passwordResetLimiter } = require('../middleware/rateLimiters');
const rules = require('../validators/authValidators');

const router = express.Router();

router.post('/register', authLimiter, rules.registerRules, validate, auth.register);
router.post('/login', authLimiter, rules.loginRules, validate, auth.login);
router.get('/me', protect, auth.getMe);
router.post('/forgot-password', passwordResetLimiter, rules.forgotPasswordRules, validate, auth.forgotPassword);
router.post('/reset-password/:token', passwordResetLimiter, rules.resetPasswordRules, validate, auth.resetPassword);

module.exports = router;
