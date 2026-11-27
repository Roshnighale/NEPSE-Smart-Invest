/*
 * Describes where a set of market data came from.
 * Every price row and financial report points to a dataset, so the website can
 * always show "Source · coverage · last updated" and whether it is SAMPLE data.
 */
const mongoose = require('mongoose');

const datasetSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true, match: /^[a-z0-9-]+$/ }, // e.g. "sample-prices"
    name: { type: String, required: true, trim: true, maxlength: 150 },
    type: { type: String, enum: ['prices', 'financials'], required: true },
    source: { type: String, required: true, trim: true, maxlength: 300 },
    isSample: { type: Boolean, default: false }, // true = generated for learning, NOT real NEPSE data
    coverageFrom: Date,
    coverageTo: Date,
    lastUpdated: { type: Date, default: Date.now },
    notes: { type: String, maxlength: 1000, default: '' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Dataset', datasetSchema);
