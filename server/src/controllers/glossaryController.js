/*
 * Public financial glossary with search and A–Z filtering.
 */
const GlossaryTerm = require('../models/GlossaryTerm');
const { lessonPath } = require('../services/learningService');

/** Escape characters that have a special meaning in regular expressions. */
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/glossary?q=dividend&letter=D
async function listTerms(req, res) {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 50) : '';
  const letter = typeof req.query.letter === 'string' ? req.query.letter.trim().toUpperCase() : '';

  const filter = {};
  if (q) {
    // \b = match at the start of a word, so "rsi" finds "RSI" but not "diveRSIfication".
    const pattern = new RegExp(`\\b${escapeRegex(q)}`, 'i');
    filter.$or = [{ term: pattern }, { definition: pattern }];
  }
  if (/^[A-Z#]$/.test(letter)) filter.letter = letter;

  const [terms, letters] = await Promise.all([
    GlossaryTerm.find(filter)
      .populate({ path: 'relatedLesson', select: 'title slug isPublished', populate: { path: 'category', select: 'slug' } })
      .lean(),
    GlossaryTerm.distinct('letter'),
  ]);

  // Sort like a dictionary (ignores case and punctuation, e.g. "C-ASBA" near "Capital").
  terms.sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base', ignorePunctuation: true }));

  res.json({
    success: true,
    count: terms.length,
    lettersWithTerms: letters.sort(),
    terms: terms.map((t) => ({
      id: t._id.toString(),
      term: t.term,
      letter: t.letter,
      definition: t.definition,
      example: t.example,
      relatedLesson:
        t.relatedLesson?.isPublished && t.relatedLesson.category
          ? { title: t.relatedLesson.title, path: lessonPath(t.relatedLesson.category.slug, t.relatedLesson.slug) }
          : null,
    })),
  });
}

module.exports = { listTerms };
