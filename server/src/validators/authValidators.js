/*
 * Input validation rules (express-validator).
 * These run on the server even though the React forms also validate,
 * because browser checks can always be bypassed.
 */
const { body, param } = require('express-validator');

const fullNameRule = body('fullName')
  .trim()
  .notEmpty().withMessage('Full name is required')
  .isLength({ min: 2, max: 100 }).withMessage('Full name must be 2–100 characters')
  .matches(/^[\p{L} .'-]+$/u).withMessage('Full name can contain letters, spaces, dots, hyphens and apostrophes only');

const emailRule = body('email')
  .trim()
  .notEmpty().withMessage('Email is required')
  .isEmail().withMessage('Please enter a valid email address')
  .isLength({ max: 100 }).withMessage('Email is too long')
  .toLowerCase();

/** Strong password: 8–128 chars with at least one letter and one number. */
const strongPassword = (field) =>
  body(field)
    .isString().withMessage('Password is required')
    .isLength({ min: 8, max: 128 }).withMessage('Password must be 8–128 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain at least one letter')
    .matches(/\d/).withMessage('Password must contain at least one number');

const phoneRule = body('phone')
  .optional({ values: 'falsy' })
  .trim()
  .matches(/^9\d{9}$/).withMessage('Phone must be a 10-digit Nepali mobile number starting with 9');

const registerRules = [fullNameRule, emailRule, strongPassword('password'), phoneRule];

const loginRules = [
  emailRule,
  body('password').isString().notEmpty().withMessage('Password is required'),
];

const forgotPasswordRules = [emailRule];

const resetPasswordRules = [
  param('token').isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('Invalid or expired reset link'),
  strongPassword('password'),
];

const updateProfileRules = [fullNameRule.optional(), phoneRule];

const changePasswordRules = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
  strongPassword('newPassword'),
  body('newPassword')
    .custom((value, { req }) => value !== req.body.currentPassword)
    .withMessage('New password must be different from the current password'),
];

module.exports = {
  registerRules,
  loginRules,
  forgotPasswordRules,
  resetPasswordRules,
  updateProfileRules,
  changePasswordRules,
};
