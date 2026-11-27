/*
 * One trading day of price data (OHLCV) for one company.
 * The unique index stops the same day being stored twice.
 */
const mongoose = require('mongoose');

const priceHistorySchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    dataset: { type: mongoose.Schema.Types.ObjectId, ref: 'Dataset', required: true },
    date: { type: Date, required: true }, // trading day (stored at 00:00 UTC)
    open: { type: Number, required: true, min: 0 },
    high: { type: Number, required: true, min: 0 },
    low: { type: Number, required: true, min: 0 },
    close: { type: Number, required: true, min: 0 },
    volume: { type: Number, required: true, min: 0 },
  },
  { timestamps: false, versionKey: false },
);

priceHistorySchema.index({ company: 1, date: 1 }, { unique: true });
priceHistorySchema.index({ date: -1 });

// High must be the highest price of the day and low the lowest.
priceHistorySchema.pre('validate', function checkRange() {
  if (this.high < Math.max(this.open, this.close, this.low) || this.low > Math.min(this.open, this.close, this.high)) {
    this.invalidate('high', 'High/low must contain the open and close prices');
  }
});

module.exports = mongoose.model('PriceHistory', priceHistorySchema);
