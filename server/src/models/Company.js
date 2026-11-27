/*
 * A company listed on NEPSE (or a clearly marked sample company used for learning).
 */
const mongoose = require('mongoose');

const SECTORS = [
  'Commercial Banks',
  'Development Banks',
  'Finance',
  'Microfinance',
  'Life Insurance',
  'Non-Life Insurance',
  'Hydropower',
  'Manufacturing and Processing',
  'Hotels and Tourism',
  'Trading',
  'Investment',
  'Mutual Funds',
  'Others',
];

const companySchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      required: [true, 'Symbol is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9]{2,10}$/, 'Symbol must be 2–10 letters or digits'],
    },
    name: { type: String, required: [true, 'Company name is required'], trim: true, maxlength: 150 },
    sector: { type: String, enum: { values: SECTORS, message: 'Unknown sector' }, required: true },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    website: { type: String, trim: true, maxlength: 200, default: '' },
    isSample: { type: Boolean, default: false }, // fictional company created for learning
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

companySchema.index({ sector: 1 });
companySchema.index({ name: 'text', symbol: 'text' });

module.exports = mongoose.model('Company', companySchema);
module.exports.SECTORS = SECTORS;
