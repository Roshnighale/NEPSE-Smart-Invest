/*
 * Personal dashboard summary for the logged-in user.
 *
 * Returns account information, the user's own recent activity and their
 * learning progress, virtual portfolio summary, watchlist and journal counts.
 * Later phases add more sections here:
 *
 * Ownership: everything is filtered by req.user._id from the verified token.
 */
const { ActivityLog } = require('../models/ActivityLog');
const { getLearningSummary } = require('../services/learningService');
const { getAccount } = require('../services/tradingService');
const Transaction = require('../models/Transaction');
const WatchlistItem = require('../models/WatchlistItem');
const JournalEntry = require('../models/JournalEntry');

const RECENT_ACTIVITY_LIMIT = 8;

// GET /api/dashboard
async function getDashboard(req, res) {
  const userId = req.user._id;

  const [recentActivity, loginCount, learning, account, tradeCount, watchlistCount, journalCount, latestJournal] = await Promise.all([
    ActivityLog.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(RECENT_ACTIVITY_LIMIT)
      .select('action details createdAt -_id') // IP address is not sent back
      .lean(),
    // Registering signs the user in too, so it counts as a sign-in.
    ActivityLog.countDocuments({ user: userId, action: { $in: ['LOGIN', 'REGISTER'] } }),
    getLearningSummary(userId),
    getAccount(userId),
    Transaction.countDocuments({ user: userId }),
    WatchlistItem.countDocuments({ user: userId }),
    JournalEntry.countDocuments({ user: userId }),
    JournalEntry.find({ user: userId }).sort({ createdAt: -1 }).limit(2).select('title entryType createdAt').lean(),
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
      learning,
      trading: {
        cash: account.cash,
        marketValue: account.marketValue,
        totalValue: account.totalValue,
        initialCapital: account.initialCapital,
        totalReturn: account.totalReturn,
        totalReturnPct: account.totalReturnPct,
        realizedPL: account.realizedPL,
        unrealizedPL: account.unrealizedPL,
        holdingsCount: account.holdings.length,
        topHoldings: account.holdings.slice(0, 3).map((h) => ({ symbol: h.symbol, quantity: h.quantity, marketValue: h.marketValue, unrealizedPct: h.unrealizedPct })),
        tradeCount,
      },
      watchlistCount,
      journal: {
        count: journalCount,
        latest: latestJournal.map((j) => ({ id: j._id.toString(), title: j.title, entryType: j.entryType, createdAt: j.createdAt })),
      },
    },
  });
}

module.exports = { getDashboard };
