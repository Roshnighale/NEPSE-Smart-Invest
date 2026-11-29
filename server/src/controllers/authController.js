/*
 * Authentication: register, login, current user, forgot/reset password.
 */
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const sendEmail = require('../utils/sendEmail');
const { signToken } = require('../utils/token');
const { logActivity } = require('../models/ActivityLog');
const { env } = require('../config/env');
const bcrypt = require('bcryptjs');

// A bcrypt hash (cost 12) of a random value nobody knows; used for timing-safe logins.
const DUMMY_HASH = bcrypt.hashSync(require('crypto').randomBytes(16).toString('hex'), 12);

/** Standard success response containing a login token and the user. */
function sendAuthResponse(res, statusCode, user, message) {
  res.status(statusCode).json({ success: true, message, token: signToken(user), user });
}

// POST /api/auth/register
async function register(req, res) {
  const { fullName, email, password, phone } = req.body;

  // Role is NEVER taken from the request — every new account is a normal user.
  // Registering also logs the user in, so record it as their first login time.
  const user = await User.create({ fullName, email, password, phone, lastLoginAt: new Date() });

  logActivity(req, 'REGISTER', user._id);
  sendAuthResponse(res, 201, user, 'Account created successfully');
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');

  // Same message for wrong email and wrong password, so attackers cannot
  // find out which emails are registered. An unknown email is still checked
  // against a dummy hash, so both cases take the same time to answer.
  const passwordOk = user ? await user.comparePassword(password) : await bcrypt.compare(String(password), DUMMY_HASH).then(() => false);
  if (!user || !passwordOk) {
    if (user) logActivity(req, 'LOGIN_FAILED', user._id);
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated. Contact the administrator');

  user.lastLoginAt = new Date();
  await user.save({ validateModifiedOnly: true });

  logActivity(req, 'LOGIN', user._id);
  sendAuthResponse(res, 200, user, 'Logged in successfully');
}

// GET /api/auth/me
async function getMe(req, res) {
  res.json({ success: true, user: req.user });
}

const GENERIC_RESET_MESSAGE = 'If an account exists for this email, a password reset link has been sent.';

// POST /api/auth/forgot-password
async function forgotPassword(req, res) {
  const user = await User.findOne({ email: req.body.email, isActive: true });

  // Always give the same answer, whether or not the email exists.
  if (!user) return res.json({ success: true, message: GENERIC_RESET_MESSAGE });

  const plainToken = user.createPasswordResetToken();
  await user.save({ validateModifiedOnly: true });

  const resetUrl = `${env.clientUrl}/reset-password/${plainToken}`;
  const minutes = User.RESET_TOKEN_MINUTES;

  try {
    await sendEmail({
      to: user.email,
      subject: 'Reset your NEPSE Smart Invest password',
      text:
        `Hello ${user.fullName},\n\n` +
        `We received a request to reset your password. Open this link within ${minutes} minutes:\n\n${resetUrl}\n\n` +
        'If you did not request this, you can ignore this email — your password will not change.\n\nNEPSE Smart Invest',
      html:
        `<p>Hello ${escapeHtml(user.fullName)},</p>` +
        `<p>We received a request to reset your password. This link is valid for ${minutes} minutes:</p>` +
        `<p><a href="${resetUrl}">Reset my password</a></p>` +
        '<p>If you did not request this, you can ignore this email.</p><p>NEPSE Smart Invest</p>',
    });
  } catch (err) {
    // Undo the token so an unsent link cannot be used later.
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save({ validateModifiedOnly: true });
    console.error('[email] reset email failed:', err.message);
    throw new ApiError(500, 'Could not send the reset email. Please try again later');
  }

  logActivity(req, 'PASSWORD_RESET_REQUEST', user._id);
  res.json({ success: true, message: GENERIC_RESET_MESSAGE });
}

// POST /api/auth/reset-password/:token
async function resetPassword(req, res) {
  const hashed = User.hashResetToken(req.params.token);
  const user = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) throw new ApiError(400, 'This reset link is invalid or has expired. Please request a new one');

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  logActivity(req, 'PASSWORD_RESET', user._id);
  res.json({ success: true, message: 'Password has been reset. You can now log in with your new password' });
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

module.exports = { register, login, getMe, forgotPassword, resetPassword };
