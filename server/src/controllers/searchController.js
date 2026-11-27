/*
 * Site-wide search across learning categories, lessons and glossary terms.
 * Phase 6 will add companies (name / symbol) to the same endpoint.
 */
const LearningCategory = require('../models/LearningCategory');
const Lesson = require('../models/Lesson');
const GlossaryTerm = require('../models/GlossaryTerm');
const ApiError = require('../utils/ApiError');
const { lessonPath } = require('../services/learningService');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/search?q=dividend
async function search(req, res) {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length < 2) throw new ApiError(400, 'Please enter at least 2 characters to search');
  if (q.length > 50) throw new ApiError(400, 'Search text is too long (maximum 50 characters)');

  // Match at the start of any word, case-insensitive.
  const pattern = new RegExp(`\\b${escapeRegex(q)}`, 'i');

  const [categories, lessons, terms] = await Promise.all([
    LearningCategory.find({ isPublished: true, $or: [{ title: pattern }, { description: pattern }] })
      .sort({ order: 1 })
      .select('title slug description level')
      .lean(),
    Lesson.find({ isPublished: true, $or: [{ title: pattern }, { summary: pattern }, { 'keyTerms.term': pattern }] })
      .populate({ path: 'category', select: 'title slug order isPublished' })
      .select('title slug summary category order')
      .lean(),
    GlossaryTerm.find({ term: pattern }).select('term definition').limit(10).lean(),
  ]);

  // Lessons whose title matches come first, then by curriculum order.
  const ranked = lessons
    .filter((l) => l.category?.isPublished)
    .map((l) => ({ ...l, titleMatch: pattern.test(l.title) }))
    .sort((a, b) => Number(b.titleMatch) - Number(a.titleMatch) || a.category.order - b.category.order || a.order - b.order)
    .slice(0, 20);

  res.json({
    success: true,
    query: q,
    categories: categories.map((c) => ({ title: c.title, description: c.description, level: c.level, path: `/learn/${c.slug}` })),
    lessons: ranked.map((l) => ({ title: l.title, summary: l.summary, categoryTitle: l.category.title, path: lessonPath(l.category.slug, l.slug) })),
    glossary: terms
      .sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' }))
      .map((t) => ({ term: t.term, definition: t.definition, path: `/glossary?q=${encodeURIComponent(t.term.split(' (')[0])}` })),
  });
}

module.exports = { search };
