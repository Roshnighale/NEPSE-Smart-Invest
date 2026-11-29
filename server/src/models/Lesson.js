/*
 * A lesson. Content is stored as an ordered list of "blocks" instead of raw
 * HTML, so React renders it safely (no cross-site scripting) and the admin
 * panel can edit it with simple forms.
 *
 * Block types and the fields they use:
 *   heading    -> text                 (becomes an entry in the table of contents)
 *   paragraph  -> text                 (**bold** is supported)
 *   list       -> items, ordered
 *   steps      -> items                (numbered how-to steps)
 *   table      -> headers, rows, caption
 *   example    -> title, text          (Nepal-focused worked example)
 *   tip        -> text
 *   warning    -> text
 *   formula    -> title, text (the formula itself), caption (explanation)
 */
const mongoose = require('mongoose');

const BLOCK_TYPES = ['heading', 'paragraph', 'list', 'steps', 'table', 'example', 'tip', 'warning', 'formula'];

const blockSchema = new mongoose.Schema(
  {
    type: { type: String, enum: BLOCK_TYPES, required: true },
    text: { type: String, maxlength: 5000 },
    title: { type: String, maxlength: 200 },
    // default: undefined so blocks that do not use a list field do not store an empty one
    items: { type: [{ type: String, maxlength: 1000 }], default: undefined },
    ordered: Boolean,
    headers: { type: [{ type: String, maxlength: 200 }], default: undefined },
    rows: { type: [[{ type: String, maxlength: 500 }]], default: undefined },
    caption: { type: String, maxlength: 1000 },
  },
  { _id: false },
);

// Make sure each block has the fields its type needs.
blockSchema.path('type').validate(function validateBlock(type) {
  const needsText = ['heading', 'paragraph', 'tip', 'warning', 'example', 'formula'];
  if (needsText.includes(type)) return Boolean(this.text && this.text.trim());
  if (type === 'list' || type === 'steps') return Array.isArray(this.items) && this.items.length > 0;
  if (type === 'table') return this.headers?.length > 0 && this.rows?.length > 0;
  return true;
}, 'Block is missing required content for its type');

const keyTermSchema = new mongoose.Schema(
  {
    term: { type: String, required: true, maxlength: 100 },
    definition: { type: String, required: true, maxlength: 500 },
  },
  { _id: false },
);

const lessonSchema = new mongoose.Schema(
  {
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'LearningCategory', required: true },
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 150 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9-]+$/, 'Slug can contain lowercase letters, numbers and hyphens only'],
    },
    order: { type: Number, required: true, min: 1 },
    summary: { type: String, trim: true, maxlength: 400, required: true },
    estimatedMinutes: { type: Number, min: 1, max: 120, default: 5 },
    blocks: {
      type: [blockSchema],
      validate: [(v) => v.length > 0, 'A lesson needs at least one content block'],
    },
    keyTerms: [keyTermSchema],
    keyTakeaways: [{ type: String, maxlength: 500 }],
    relatedLessons: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Lesson' }],
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true },
);

lessonSchema.index({ category: 1, order: 1 });
lessonSchema.index({ title: 'text', summary: 'text' });

module.exports = mongoose.model('Lesson', lessonSchema);
module.exports.BLOCK_TYPES = BLOCK_TYPES;
