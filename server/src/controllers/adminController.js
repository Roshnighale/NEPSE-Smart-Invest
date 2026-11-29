/*
 * Administrator endpoints (every route is protected by protect + authorize('admin')).
 *  - overview: platform statistics and recent activity
 *  - users: search, activate/deactivate, change role
 *  - activity: the full activity log ("monitor system activities")
 * Learning-content and company-data management are in Phase 11 part B.
 */
const User = require('../models/User');
const Lesson = require('../models/Lesson');
const LearningProgress = require('../models/LearningProgress');
const Company = require('../models/Company');
const PriceHistory = require('../models/PriceHistory');
const Portfolio = require('../models/Portfolio');
const Transaction = require('../models/Transaction');
const WatchlistItem = require('../models/WatchlistItem');
const JournalEntry = require('../models/JournalEntry');
const Announcement = require('../models/Announcement');
const { ActivityLog, ACTIONS, logActivity } = require('../models/ActivityLog');
const ApiError = require('../utils/ApiError');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

const activityRow = (a) => ({
  id: a._id.toString(),
  action: a.action,
  details: a.details,
  ip: a.ip,
  createdAt: a.createdAt,
  user: a.user ? { id: a.user._id.toString(), fullName: a.user.fullName, email: a.user.email } : null,
});

// GET /api/admin/overview
async function getOverview(req, res) {
  const weekAgo = daysAgo(7);
  const [
    totalUsers,
    admins,
    activeUsers,
    newUsers7d,
    activeToday,
    lessons,
    publishedLessons,
    completions,
    companies,
    companiesWithPrices,
    priceRows,
    portfolios,
    trades,
    trades7d,
    watchlistItems,
    journalEntries,
    announcements,
    recent,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'admin' }),
    User.countDocuments({ isActive: true }),
    User.countDocuments({ createdAt: { $gte: weekAgo } }),
    User.countDocuments({ lastLoginAt: { $gte: daysAgo(1) } }),
    Lesson.countDocuments(),
    Lesson.countDocuments({ isPublished: true }),
    LearningProgress.countDocuments(),
    Company.countDocuments({ isActive: true }),
    PriceHistory.distinct('company').then((ids) => ids.length),
    PriceHistory.estimatedDocumentCount(),
    Portfolio.countDocuments(),
    Transaction.countDocuments(),
    Transaction.countDocuments({ createdAt: { $gte: weekAgo } }),
    WatchlistItem.countDocuments(),
    JournalEntry.countDocuments(),
    Announcement.countDocuments({ isPublished: true }),
    ActivityLog.find().sort({ createdAt: -1 }).limit(10).populate('user', 'fullName email').lean(),
  ]);

  res.json({
    success: true,
    stats: { totalUsers, admins, activeUsers, newUsers7d, activeToday },
    learning: { lessons, publishedLessons, completions },
    market: { companies, companiesWithPrices, priceRows },
    trading: { portfolios, trades, trades7d },
    community: { watchlistItems, journalEntries, announcements },
    recentActivity: recent.map(activityRow),
  });
}

// GET /api/admin/users?q=&role=&status=&page=
async function listUsers(req, res) {
  const filter = {};
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 50) : '';
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ fullName: pattern }, { email: pattern }];
  }
  if (req.query.role) filter.role = req.query.role;
  if (req.query.status) filter.isActive = req.query.status === 'active';
  const page = Number(req.query.page) || 1;
  const limit = 20;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  const ids = users.map((u) => u._id);
  const [tradeCounts, lessonCounts] = await Promise.all([
    Transaction.aggregate([{ $match: { user: { $in: ids } } }, { $group: { _id: '$user', n: { $sum: 1 } } }]),
    LearningProgress.aggregate([{ $match: { user: { $in: ids } } }, { $group: { _id: '$user', n: { $sum: 1 } } }]),
  ]);
  const countOf = (rows, id) => rows.find((r) => r._id.equals(id))?.n || 0;

  res.json({
    success: true,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    users: users.map((u) => ({
      id: u._id.toString(),
      fullName: u.fullName,
      email: u.email,
      phone: u.phone,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt,
      lastLoginAt: u.lastLoginAt || null,
      trades: countOf(tradeCounts, u._id),
      lessonsCompleted: countOf(lessonCounts, u._id),
      isYou: u._id.equals(req.user._id),
    })),
  });
}

// PATCH /api/admin/users/:id  { role?, isActive? }
async function updateUser(req, res) {
  const target = await User.findById(req.params.id);
  if (!target) throw new ApiError(404, 'User not found');
  const { role, isActive } = req.body;

  if (target._id.equals(req.user._id)) {
    throw new ApiError(400, 'You cannot change your own role or status — ask another administrator');
  }

  // Safety net: never leave the platform without an active administrator.
  // (With the self-change rule above, the acting admin always remains, so this
  // only matters if that rule is ever relaxed — it is kept as defence in depth.)
  const losingAdmin = target.role === 'admin' && target.isActive && (role === 'user' || isActive === false);
  if (losingAdmin) {
    const otherActiveAdmins = await User.countDocuments({ role: 'admin', isActive: true, _id: { $ne: target._id } });
    if (otherActiveAdmins === 0) throw new ApiError(400, 'There must always be at least one active administrator');
  }

  const changes = [];
  if (role !== undefined && role !== target.role) {
    changes.push(`role ${target.role} → ${role}`);
    target.role = role;
  }
  if (isActive !== undefined && isActive !== target.isActive) {
    changes.push(isActive ? 'activated' : 'deactivated');
    target.isActive = isActive;
  }
  if (changes.length === 0) throw new ApiError(400, 'Nothing to change');

  await target.save({ validateModifiedOnly: true });
  logActivity(req, 'ADMIN_USER_UPDATE', req.user._id, `${target.email}: ${changes.join(', ')}`);
  res.json({ success: true, message: `${target.fullName}: ${changes.join(', ')}`, user: { id: target._id.toString(), role: target.role, isActive: target.isActive } });
}

// GET /api/admin/activity?action=&q=&page=
async function listActivity(req, res) {
  const filter = {};
  if (req.query.action) filter.action = req.query.action;
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 50) : '';
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    const users = await User.find({ $or: [{ email: pattern }, { fullName: pattern }] }).select('_id').lean();
    filter.$or = [{ user: { $in: users.map((u) => u._id) } }, { details: pattern }];
  }
  const page = Number(req.query.page) || 1;
  const limit = 25;
  const [items, total] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('user', 'fullName email').lean(),
    ActivityLog.countDocuments(filter),
  ]);
  res.json({ success: true, total, page, pages: Math.max(1, Math.ceil(total / limit)), actions: ACTIONS, items: items.map(activityRow) });
}

module.exports = { getOverview, listUsers, updateUser, listActivity };
