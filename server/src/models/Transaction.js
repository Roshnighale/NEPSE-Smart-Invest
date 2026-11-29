/*
 * A completed virtual BUY or SELL. Transactions are never edited — they are the
 * permanent record (ledger) of everything that happened in a portfolio.
 */
const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    portfolio: { type: mongoose.Schema.Types.ObjectId, ref: 'Portfolio', required: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    symbol: { type: String, required: true }, // copied for easy display and filtering
    type: { type: String, enum: ['BUY', 'SELL'], required: true },
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    price: { type: Number, required: true, min: 0 }, // price per share used
    priceDate: { type: Date, required: true }, // dataset day the price came from
    amount: { type: Number, required: true }, // quantity × price
    fees: {
      brokerage: { type: Number, default: 0 },
      brokerageRate: { type: Number, default: 0 },
      sebon: { type: Number, default: 0 },
      dp: { type: Number, default: 0 },
      cgt: { type: Number, default: 0 },
    },
    totalFees: { type: Number, required: true },
    netAmount: { type: Number, required: true }, // BUY: cash paid; SELL: cash received
    costBasis: { type: Number, default: null }, // SELL only: cost of the shares sold
    realizedPL: { type: Number, default: null }, // SELL only: profit/loss after fees and tax
    cashAfter: { type: Number, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

transactionSchema.index({ user: 1, createdAt: -1 });
transactionSchema.index({ portfolio: 1, createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
