/*
 * A learning category, e.g. "Stock Market Basics".
 * Lessons belong to exactly one category.
 */
const mongoose = require('mongoose');

const learningCategorySchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 100 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9-]+$/, 'Slug can contain lowercase letters, numbers and hyphens only'],
    },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    level: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
    order: { type: Number, required: true, min: 1 },
    color: { type: String, match: /^#[0-9a-fA-F]{6}$/, default: '#0b7a4b' },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true },
);

learningCategorySchema.index({ order: 1 });

module.exports = mongoose.model('LearningCategory', learningCategorySchema);
