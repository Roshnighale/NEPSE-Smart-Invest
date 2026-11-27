/*
 * Limits how many requests one IP address can make.
 * Protects login and password-reset from password-guessing attacks.
 */
const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');

const json429 = (message) => ({ success: false, message });

// Login / register: 20 attempts per 15 minutes per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => env.isTest,
  message: json429('Too many attempts. Please wait 15 minutes and try again.'),
});

// Forgot password: 5 requests per hour per IP
const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => env.isTest,
  message: json429('Too many password reset requests. Please try again in an hour.'),
});

// Whole API: 300 requests per 15 minutes per IP
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => env.isTest,
  message: json429('Too many requests. Please slow down.'),
});

module.exports = { authLimiter, passwordResetLimiter, apiLimiter };
