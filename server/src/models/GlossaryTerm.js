/*
 * Financial glossary entry, e.g. "Book Closure".
 */
const mongoose = require('mongoose');

const glossaryTermSchema = new mongoose.Schema(
  {
    term: { type: String, required: true, unique: true, trim: true, maxlength: 100 },
    letter: { type: String, required: true, match: /^[A-Z#]$/ }, // first letter, for A–Z filtering
    definition: { type: String, required: true, trim: true, maxlength: 1000 },
    example: { type: String, trim: true, maxlength: 1000, default: '' },
    relatedLesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson' },
  },
  { timestamps: true },
);

// Keep the A–Z letter in sync with the term automatically.
glossaryTermSchema.pre('validate', function setLetter() {
  if (this.term) {
    const first = this.term.trim().charAt(0).toUpperCase();
    this.letter = /[A-Z]/.test(first) ? first : '#';
  }
});

glossaryTermSchema.index({ letter: 1, term: 1 });

module.exports = mongoose.model('GlossaryTerm', glossaryTermSchema);
