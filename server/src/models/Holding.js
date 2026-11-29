/*
 * Shares of one company held in a virtual portfolio.
 *   totalCost   = what the shares cost, INCLUDING buy commission and SEBON fee
 *   averageCost = totalCost ÷ quantity  (like WACC on Mero Share)
 * A holding is deleted when its quantity reaches 0.
 */
const mongoose = require('mongoose');

const holdingSchema = new mongoose.Schema(
  {
    portfolio: { type: mongoose.Schema.Types.ObjectId, ref: 'Portfolio', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    quantity: {
      type: Number,
      required: true,
      min: [0, 'Quantity cannot be negative'],
      validate: { validator: Number.isInteger, message: 'Quantity must be a whole number' },
    },
    totalCost: { type: Number, required: true, min: 0 },
    firstBoughtAt: { type: Date, required: true }, // used to decide the capital-gains tax rate
  },
  { timestamps: true },
);

holdingSchema.index({ portfolio: 1, company: 1 }, { unique: true });
holdingSchema.index({ user: 1 });

holdingSchema.virtual('averageCost').get(function averageCost() {
  return this.quantity > 0 ? this.totalCost / this.quantity : 0;
});

module.exports = mongoose.model('Holding', holdingSchema);
