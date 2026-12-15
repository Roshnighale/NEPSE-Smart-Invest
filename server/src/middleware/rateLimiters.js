/*
 * Limits how many requests can be made in a time window.
 * Protects login and password-reset from password-guessing attacks, and the
 * whole API from floods.
 *
 * Classrooms, labs and offices often share ONE public IP address, so limits
 * that count only by IP would block every user at once. Therefore:
 *  - the general API limit counts per logged-in ACCOUNT (guests per IP, with a
 *    higher allowance because a lab of guests shares that IP);
 *  - login/register count only FAILED attempts, per IP + email address, with a
 *    separate, higher per-IP cap on failures to stop password spraying.
 * Limits can be changed with the environment variables named below.
 */
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { env } = require('../config/env');
const { verifyToken } = require('../utils/token');

const FIFTEEN_MIN = 15 * 60 * 1000;
const num = (value, fallback) => (Number(value) > 0 ? Number(value) : fallback);

const LIMITS = {
  userRequests: num(process.env.RATE_LIMIT_USER, 1000), // per account per 15 min
  guestRequests: num(process.env.RATE_LIMIT_GUEST, 3000), // per IP per 15 min (shared networks)
  loginFailuresPerEmail: 10, // per IP + email per 15 min
  loginFailuresPerIp: 100, // per IP per 15 min, all emails together
  resetRequests: 5, // per IP per hour
};

/** "Too many requests" response that says how long to wait. */
function tooMany(message) {
  return (req, res, next, options) => {
    const resetTime = req.rateLimit?.resetTime;
    const minutes = resetTime ? Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 60000)) : null;
    res.status(options.statusCode).json({
      success: false,
      message: minutes ? `${message} Please try again in ${minutes} minute${minutes === 1 ? '' : 's'}.` : message,
    });
  };
}

/** Who a request is counted against: the logged-in account, otherwise the IP address. */
function requesterKey(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    try {
      return `user:${verifyToken(header.slice(7).trim()).sub}`;
    } catch {
      // invalid or expired token: count as a guest
    }
  }
  return `ip:${ipKeyGenerator(req.ip)}`;
}

const common = { standardHeaders: 'draft-8', legacyHeaders: false, skip: () => env.isTest };

// Whole API: per account when logged in, per IP for guests.
const apiLimiter = rateLimit({
  ...common,
  windowMs: FIFTEEN_MIN,
  keyGenerator: requesterKey,
  limit: (req) => (requesterKey(req).startsWith('user:') ? LIMITS.userRequests : LIMITS.guestRequests),
  handler: tooMany('Too many requests.'),
});

// Login / register, per IP + email: only failed attempts count.
const authAccountLimiter = rateLimit({
  ...common,
  windowMs: FIFTEEN_MIN,
  limit: LIMITS.loginFailuresPerEmail,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email || '').trim().toLowerCase().slice(0, 254)}`,
  handler: tooMany('Too many failed attempts for this account.'),
});

// Login / register, per IP for all emails together: only failed attempts count.
const authIpLimiter = rateLimit({
  ...common,
  windowMs: FIFTEEN_MIN,
  limit: LIMITS.loginFailuresPerIp,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => ipKeyGenerator(req.ip),
  handler: tooMany('Too many failed attempts from this network.'),
});

const authLimiter = [authIpLimiter, authAccountLimiter];

// Forgot / reset password: 5 requests per hour per IP
const passwordResetLimiter = rateLimit({
  ...common,
  windowMs: 60 * 60 * 1000,
  limit: LIMITS.resetRequests,
  handler: tooMany('Too many password reset requests.'),
});

module.exports = { authLimiter, passwordResetLimiter, apiLimiter, requesterKey, LIMITS };
