/*
 * Trading journal entry — the user's own notes about a trade or an
 * observation: why they traded, what they saw, and what they learned.
 */
const mongoose = require('mongoose');

const ENTRY_TYPES = ['Trade', 'Observation', 'Lesson learned'];

const journalEntrySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: 3, maxlength: 100 },
    entryType: { type: String, enum: ENTRY_TYPES, default: 'Trade' },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', default: null }, // optional
    transaction: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', default: null }, // optional, must be the user's own
    tradeReason: { type: String, trim: true, maxlength: 2000, default: '' },
    observations: { type: String, trim: true, maxlength: 2000, default: '' },
    lessonsLearned: { type: String, trim: true, maxlength: 2000, default: '' },
    tags: {
      type: [{ type: String, trim: true, lowercase: true, maxlength: 20 }],
      validate: [(v) => v.length <= 5, 'Use at most 5 tags'],
    },
  },
  { timestamps: true },
);

journalEntrySchema.index({ user: 1, createdAt: -1 });

// Each entry needs at least one written section.
journalEntrySchema.pre('validate', function requireContent() {
  if (!this.tradeReason && !this.observations && !this.lessonsLearned) {
    this.invalidate('tradeReason', 'Write at least one of: reason, observations or lessons learned');
  }
});

module.exports = mongoose.model('JournalEntry', journalEntrySchema);
module.exports.ENTRY_TYPES = ENTRY_TYPES;
