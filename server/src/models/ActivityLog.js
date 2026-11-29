/*
 * Activity log — records important actions so administrators can
 * "monitor system activities" (proposal requirement).
 */
const mongoose = require('mongoose');

const ACTIONS = [
  'REGISTER',
  'LOGIN',
  'LOGIN_FAILED',
  'PASSWORD_RESET_REQUEST',
  'PASSWORD_RESET',
  'PASSWORD_CHANGE',
  'PROFILE_UPDATE',
  'LESSON_COMPLETE',
  'TRADE_BUY',
  'TRADE_SELL',
  'PORTFOLIO_RESET',
  'WATCHLIST_ADD',
  'JOURNAL_CREATE',
  'ADMIN_USER_UPDATE',
  'ADMIN_ANNOUNCEMENT_CREATE',
  'ADMIN_ANNOUNCEMENT_UPDATE',
  'ADMIN_ANNOUNCEMENT_DELETE',
  'ADMIN_CATEGORY_SAVE',
  'ADMIN_CATEGORY_DELETE',
  'ADMIN_LESSON_CREATE',
  'ADMIN_LESSON_UPDATE',
  'ADMIN_LESSON_DELETE',
  'ADMIN_COMPANY_SAVE',
  'ADMIN_COMPANY_DELETE',
  'ADMIN_PRICES_IMPORT',
  'ADMIN_PRICES_DELETE',
  'ADMIN_FINANCIALS_SAVE',
  'ADMIN_FINANCIALS_DELETE',
];

const activityLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    action: { type: String, enum: ACTIONS, required: true, index: true },
    details: { type: String, maxlength: 300, default: '' },
    ip: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// Automatically delete log entries older than 180 days.
activityLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 180 * 24 * 60 * 60 });

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

/**
 * Save a log entry without slowing down or breaking the request.
 * logActivity(req, 'LOGIN', userId, 'optional details')
 */
function logActivity(req, action, userId, details = '') {
  ActivityLog.create({ user: userId, action, details, ip: req.ip }).catch((err) =>
    console.error('[activity-log] could not save:', err.message),
  );
}

module.exports = { ActivityLog, logActivity, ACTIONS };
