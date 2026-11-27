/*
 * One document per lesson a user has completed.
 * The unique index stops a lesson being counted twice for the same user.
 */
const mongoose = require('mongoose');

const learningProgressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'LearningCategory', required: true },
    completedAt: { type: Date, default: Date.now },
  },
  { timestamps: false },
);

learningProgressSchema.index({ user: 1, lesson: 1 }, { unique: true });
learningProgressSchema.index({ user: 1, completedAt: -1 });

module.exports = mongoose.model('LearningProgress', learningProgressSchema);
