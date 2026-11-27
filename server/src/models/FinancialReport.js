/*
 * Key financial figures for one company and one fiscal year (or quarter).
 * Ratios (EPS, P/E, ROE, ROA, BVPS, dividend yield) are CALCULATED from these
 * figures in Phase 8 — they are not stored, so they can never go out of date.
 * Any figure may be null when it is not available in the source.
 */
const mongoose = require('mongoose');

const nullableAmount = { type: Number, default: null };

const financialReportSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    dataset: { type: mongoose.Schema.Types.ObjectId, ref: 'Dataset', required: true },
    fiscalYear: { type: String, required: true, match: [/^\d{4}\/\d{2}$/, 'Fiscal year must look like 2081/82'] },
    period: { type: String, enum: ['Annual', 'Q1', 'Q2', 'Q3', 'Q4'], default: 'Annual' },
    netProfit: nullableAmount, // NPR
    totalEquity: nullableAmount, // NPR (shareholders' equity / net worth)
    totalAssets: nullableAmount, // NPR
    sharesOutstanding: nullableAmount, // number of ordinary shares
    cashDividendPct: nullableAmount, // % of NPR 100 face value
    bonusSharePct: nullableAmount, // % bonus shares
    reportDate: Date,
  },
  { timestamps: true },
);

financialReportSchema.index({ company: 1, fiscalYear: 1, period: 1 }, { unique: true });

module.exports = mongoose.model('FinancialReport', financialReportSchema);
