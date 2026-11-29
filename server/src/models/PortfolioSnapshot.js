/*
 * A point-in-time record of a portfolio's value, used for the
 * "portfolio performance" chart. Recorded:
 *   - at the start (and after a reset)  reason: 'start'
 *   - after every completed trade        reason: 'trade'
 *   - once per day when the portfolio is viewed   reason: 'daily'
 * Values use the latest stored dataset prices at that moment.
 */
const mongoose = require('mongoose');

const portfolioSnapshotSchema = new mongoose.Schema(
  {
    portfolio: { type: mongoose.Schema.Types.ObjectId, ref: 'Portfolio', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    at: { type: Date, required: true, default: Date.now },
    totalValue: { type: Number, required: true },
    cash: { type: Number, required: true },
    marketValue: { type: Number, required: true },
    reason: { type: String, enum: ['start', 'trade', 'daily'], required: true },
  },
  { versionKey: false },
);

portfolioSnapshotSchema.index({ portfolio: 1, at: 1 });

module.exports = mongoose.model('PortfolioSnapshot', portfolioSnapshotSchema);
