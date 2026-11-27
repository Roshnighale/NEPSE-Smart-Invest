/*
 * Personal dashboard summary for the logged-in user.
 *
 * Phase 4 returns account information and the user's own recent activity.
 * Later phases add more sections here:
 *   Phase 5  -> learning progress
 *   Phase 9+ -> virtual portfolio, watchlist and journal statistics
 *
 * Ownership: everything is filtered by req.user._id from the verified token.
 */
const { ActivityLog } = require('../models/ActivityLog');

const RECENT_ACTIVITY_LIMIT = 8;

// GET /api/dashboard
async function getDashboard(req, res) {
  const userId = req.user._id;

  const [recentActivity, loginCount] = await Promise.all([
    ActivityLog.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(RECENT_ACTIVITY_LIMIT)
      .select('action details createdAt -_id') // IP address is not sent back
      .lean(),
    // Registering signs the user in too, so it counts as a sign-in.
    ActivityLog.countDocuments({ user: userId, action: { $in: ['LOGIN', 'REGISTER'] } }),
  ]);

  res.json({
    success: true,
    dashboard: {
      account: {
        fullName: req.user.fullName,
        role: req.user.role,
        memberSince: req.user.createdAt,
        lastLoginAt: req.user.lastLoginAt || null,
        loginCount,
        profileComplete: Boolean(req.user.phone),
      },
      recentActivity,
    },
  });
}

module.exports = { getDashboard };
