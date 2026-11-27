/*
 * Admin-only endpoints.
 * Phase 3: a basic overview used to prove role-based access works.
 * Phase 11: full user, content and company management will be added.
 */
const User = require('../models/User');

// GET /api/admin/overview
async function getOverview(req, res) {
  const [totalUsers, admins, activeUsers] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'admin' }),
    User.countDocuments({ isActive: true }),
  ]);
  res.json({ success: true, stats: { totalUsers, admins, activeUsers } });
}

module.exports = { getOverview };
