/*
 * One virtual portfolio per user (simulated money only).
 * Invested amount, market value and unrealized profit are CALCULATED from the
 * holdings each time, so they never go stale.
 */
const mongoose = require('mongoose');

const portfolioSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    initialCapital: { type: Number, required: true, min: 0 },
    cashBalance: { type: Number, required: true, min: [0, 'Virtual cash can never be negative'] },
    realizedPL: { type: Number, default: 0 }, // total profit/loss from completed sells (after fees and tax)
    totalFeesPaid: { type: Number, default: 0 },
    resetCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Portfolio', portfolioSchema);
