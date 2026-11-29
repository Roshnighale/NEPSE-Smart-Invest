/*
 * A company saved to a user's watchlist.
 * priceWhenAdded lets the page show "change since you added it".
 */
const mongoose = require('mongoose');

const watchlistItemSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    note: { type: String, trim: true, maxlength: [200, 'Note cannot exceed 200 characters'], default: '' },
    priceWhenAdded: { type: Number, default: null }, // null if the company had no price data
  },
  { timestamps: true },
);

// A company can be on a user's watchlist only once
watchlistItemSchema.index({ user: 1, company: 1 }, { unique: true });

module.exports = mongoose.model('WatchlistItem', watchlistItemSchema);
