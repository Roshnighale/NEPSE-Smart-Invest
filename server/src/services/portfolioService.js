/*
 * Portfolio management on top of the trading engine:
 * performance history (snapshots), allocation and resetting the portfolio.
 */
const mongoose = require('mongoose');
const Portfolio = require('../models/Portfolio');
const Holding = require('../models/Holding');
const Transaction = require('../models/Transaction');
const PortfolioSnapshot = require('../models/PortfolioSnapshot');
const config = require('../config/tradingConfig');
const { money } = require('../utils/fees');
const { getAccount, getOrCreatePortfolio } = require('./tradingService');

const sameUtcDay = (a, b) => a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);

/** Save a snapshot of the current account value. */
async function recordSnapshot(userId, reason, account) {
  const acc = account || (await getAccount(userId));
  const portfolio = await getOrCreatePortfolio(userId);
  return PortfolioSnapshot.create({
    portfolio: portfolio._id,
    user: userId,
    totalValue: acc.totalValue,
    cash: acc.cash,
    marketValue: acc.marketValue,
    reason,
  });
}

/**
 * Value history for the performance chart.
 * Adds a 'start' point if none exists, and one 'daily' point per day viewed.
 */
async function getPerformance(userId) {
  const portfolio = await getOrCreatePortfolio(userId);
  const account = await getAccount(userId);

  const hasStart = await PortfolioSnapshot.exists({ portfolio: portfolio._id, reason: 'start' });
  if (!hasStart) {
    await PortfolioSnapshot.create({
      portfolio: portfolio._id,
      user: userId,
      at: portfolio.createdAt,
      totalValue: portfolio.initialCapital,
      cash: portfolio.initialCapital,
      marketValue: 0,
      reason: 'start',
    });
  }

  const last = await PortfolioSnapshot.findOne({ portfolio: portfolio._id }).sort({ at: -1 }).lean();
  const now = new Date();
  // At most one automatic "daily" point per calendar day
  if (!last || !sameUtcDay(last.at, now)) await recordSnapshot(userId, 'daily', account);

  const points = await PortfolioSnapshot.find({ portfolio: portfolio._id }).sort({ at: 1 }).select('at totalValue cash marketValue reason -_id').lean();
  return { initialCapital: portfolio.initialCapital, points };
}

/** Allocation of the total value by sector (cash included) and by holding. */
function allocation(account) {
  const total = account.totalValue || 1;
  const bySector = new Map();
  for (const h of account.holdings) {
    const value = h.marketValue ?? h.totalCost;
    bySector.set(h.sector, (bySector.get(h.sector) || 0) + value);
  }
  const sectors = [...bySector.entries()]
    .map(([name, value]) => ({ name, value: money(value), pct: money((value / total) * 100) }))
    .sort((a, b) => b.value - a.value);
  return {
    sectors,
    cash: { value: account.cash, pct: money((account.cash / total) * 100) },
    holdings: account.holdings.map((h) => ({ symbol: h.symbol, value: h.marketValue ?? h.totalCost, pct: money(((h.marketValue ?? h.totalCost) / total) * 100) })),
  };
}

/**
 * Start again: remove holdings, transactions and history, restore the starting
 * capital. Done in one transaction so a failure cannot leave half a portfolio.
 */
async function resetPortfolio(userId) {
  const portfolio = await getOrCreatePortfolio(userId);
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await Holding.deleteMany({ portfolio: portfolio._id }, { session });
      await Transaction.deleteMany({ portfolio: portfolio._id }, { session });
      await PortfolioSnapshot.deleteMany({ portfolio: portfolio._id }, { session });
      await Portfolio.updateOne(
        { _id: portfolio._id },
        {
          $set: { initialCapital: config.initialCapital, cashBalance: config.initialCapital, realizedPL: 0, totalFeesPaid: 0 },
          $inc: { resetCount: 1 },
        },
        { session },
      );
      await PortfolioSnapshot.create(
        [{ portfolio: portfolio._id, user: userId, totalValue: config.initialCapital, cash: config.initialCapital, marketValue: 0, reason: 'start' }],
        { session },
      );
    });
  } finally {
    await session.endSession();
  }
  return getAccount(userId);
}

module.exports = { recordSnapshot, getPerformance, allocation, resetPortfolio };
