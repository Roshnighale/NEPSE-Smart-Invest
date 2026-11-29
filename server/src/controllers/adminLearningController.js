/*
 * Admin: manage learning categories and lessons (Phase 11 part B).
 *
 * Lessons are edited as typed content blocks (see models/Lesson.js) and every
 * block is cleaned and checked by utils/lessonInput.js before saving.
 * Drafts (isPublished: false) are hidden from learners everywhere.
 */
const mongoose = require('mongoose');
const LearningCategory = require('../models/LearningCategory');
const Lesson = require('../models/Lesson');
const LearningProgress = require('../models/LearningProgress');
const GlossaryTerm = require('../models/GlossaryTerm');
const ApiError = require('../utils/ApiError');
const { logActivity } = require('../models/ActivityLog');
const { lessonPath } = require('../services/learningService');
const { normaliseBlocks, normaliseKeyTerms, normaliseTakeaways, slugify, LIMITS } = require('../utils/lessonInput');

const { BLOCK_TYPES } = Lesson;

const categoryOut = (c) => ({
  id: c._id.toString(),
  title: c.title,
  slug: c.slug,
  description: c.description,
  level: c.level,
  order: c.order,
  color: c.color,
  isPublished: c.isPublished,
});

// GET /api/admin/learning — every category and lesson, drafts included
async function getOverview(req, res) {
  const [categories, lessons, completions] = await Promise.all([
    LearningCategory.find().sort({ order: 1 }).lean(),
    Lesson.find().sort({ order: 1, createdAt: 1 }).select('category title slug order isPublished estimatedMinutes updatedAt').lean(),
    LearningProgress.aggregate([{ $group: { _id: '$lesson', count: { $sum: 1 } } }]),
  ]);
  const doneBy = new Map(completions.map((c) => [c._id.toString(), c.count]));

  res.json({
    success: true,
    blockTypes: BLOCK_TYPES,
    limits: LIMITS,
    categories: categories.map((c) => ({
      ...categoryOut(c),
      lessons: lessons
        .filter((l) => l.category.toString() === c._id.toString())
        .map((l) => ({
          id: l._id.toString(),
          title: l.title,
          slug: l.slug,
          order: l.order,
          isPublished: l.isPublished,
          estimatedMinutes: l.estimatedMinutes,
          updatedAt: l.updatedAt,
          completions: doneBy.get(l._id.toString()) || 0,
          path: lessonPath(c.slug, l.slug),
        })),
    })),
  });
}

/* ---------------- Categories ---------------- */

// The slug (web address) is only re-made from the title for new records, so
// editing a title never breaks existing links unless the admin changes the slug.
function categoryFields(body, currentSlug) {
  const fields = {};
  for (const key of ['title', 'description', 'level', 'order', 'color', 'isPublished']) {
    if (body[key] !== undefined) fields[key] = body[key];
  }
  fields.slug = body.slug ? slugify(body.slug) : currentSlug || slugify(body.title);
  if (!fields.slug) throw new ApiError(400, 'Slug cannot be empty', [{ field: 'slug', message: 'Slug cannot be empty' }]);
  return fields;
}

// POST /api/admin/categories
async function createCategory(req, res) {
  const fields = categoryFields(req.body);
  if (fields.order === undefined) {
    const last = await LearningCategory.findOne().sort({ order: -1 }).select('order').lean();
    fields.order = (last?.order || 0) + 1;
  }
  const category = await LearningCategory.create(fields);
  logActivity(req, 'ADMIN_CATEGORY_SAVE', req.user._id, `Created category "${category.title}"`);
  res.status(201).json({ success: true, message: 'Category created', category: categoryOut(category) });
}

// PUT /api/admin/categories/:id
async function updateCategory(req, res) {
  const category = await LearningCategory.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  Object.assign(category, categoryFields(req.body, category.slug));
  await category.save();
  logActivity(req, 'ADMIN_CATEGORY_SAVE', req.user._id, `Updated category "${category.title}"`);
  res.json({ success: true, message: 'Category saved', category: categoryOut(category) });
}

// DELETE /api/admin/categories/:id — only when it has no lessons
async function deleteCategory(req, res) {
  const category = await LearningCategory.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  const lessonCount = await Lesson.countDocuments({ category: category._id });
  if (lessonCount > 0) {
    throw new ApiError(409, `This category still has ${lessonCount} lesson(s). Move or delete them first, or unpublish the category.`);
  }
  await category.deleteOne();
  logActivity(req, 'ADMIN_CATEGORY_DELETE', req.user._id, `Deleted category "${category.title}"`);
  res.json({ success: true, message: 'Category deleted' });
}

/* ---------------- Lessons ---------------- */

function lessonOut(lesson, category) {
  return {
    id: lesson._id.toString(),
    categoryId: lesson.category.toString(),
    title: lesson.title,
    slug: lesson.slug,
    order: lesson.order,
    summary: lesson.summary,
    estimatedMinutes: lesson.estimatedMinutes,
    isPublished: lesson.isPublished,
    blocks: lesson.blocks,
    keyTerms: lesson.keyTerms,
    keyTakeaways: lesson.keyTakeaways,
    relatedLessons: (lesson.relatedLessons || []).map(String),
    createdAt: lesson.createdAt,
    updatedAt: lesson.updatedAt,
    path: category ? lessonPath(category.slug, lesson.slug) : null,
  };
}

/**
 * Turns the editor's request body into clean lesson fields.
 * Collects every problem so the editor can show them all at once.
 */
async function lessonFields(body, lesson = null) {
  const errors = [];

  const category = await LearningCategory.findById(body.categoryId).lean();
  if (!category) errors.push({ field: 'categoryId', message: 'Choose a category' });

  const slug = body.slug ? slugify(body.slug) : lesson?.slug || slugify(body.title);
  if (!slug) errors.push({ field: 'slug', message: 'Slug cannot be empty' });

  const blocks = normaliseBlocks(body.blocks);
  const keyTerms = normaliseKeyTerms(body.keyTerms);
  const takeaways = normaliseTakeaways(body.keyTakeaways);
  errors.push(...blocks.errors, ...keyTerms.errors, ...takeaways.errors);

  // Related lessons: existing lessons only, never the lesson itself.
  const relatedInput = (Array.isArray(body.relatedLessons) ? body.relatedLessons : [])
    .map(String)
    .filter((id) => mongoose.isValidObjectId(id) && id !== String(lesson?._id || ''));
  const uniqueRelated = [...new Set(relatedInput)];
  if (uniqueRelated.length > LIMITS.related) errors.push({ field: 'relatedLessons', message: `At most ${LIMITS.related} related lessons` });
  const related = uniqueRelated.length ? await Lesson.find({ _id: { $in: uniqueRelated } }).select('_id').lean() : [];

  if (errors.length) throw new ApiError(400, errors[0].message, errors);

  const fields = {
    category: category._id,
    title: body.title,
    slug,
    summary: body.summary,
    estimatedMinutes: body.estimatedMinutes ?? 5,
    isPublished: Boolean(body.isPublished),
    blocks: blocks.blocks,
    keyTerms: keyTerms.keyTerms,
    keyTakeaways: takeaways.keyTakeaways,
    relatedLessons: uniqueRelated.filter((id) => related.some((r) => r._id.toString() === id)),
  };
  if (body.order !== undefined) fields.order = body.order;
  return { fields, category };
}

// GET /api/admin/lessons/:id — full lesson for the editor (drafts included)
async function getLesson(req, res) {
  const lesson = await Lesson.findById(req.params.id).lean();
  if (!lesson) throw new ApiError(404, 'Lesson not found');
  const category = await LearningCategory.findById(lesson.category).select('slug').lean();
  res.json({ success: true, lesson: lessonOut(lesson, category) });
}

// POST /api/admin/lessons
async function createLesson(req, res) {
  const { fields, category } = await lessonFields(req.body);
  if (fields.order === undefined) {
    const last = await Lesson.findOne({ category: category._id }).sort({ order: -1 }).select('order').lean();
    fields.order = (last?.order || 0) + 1;
  }
  const lesson = await Lesson.create(fields);
  logActivity(req, 'ADMIN_LESSON_CREATE', req.user._id, `"${lesson.title}" (${lesson.isPublished ? 'published' : 'draft'})`);
  res.status(201).json({
    success: true,
    message: lesson.isPublished ? 'Lesson published' : 'Draft saved',
    lesson: lessonOut(lesson, category),
  });
}

// PUT /api/admin/lessons/:id
async function updateLesson(req, res) {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) throw new ApiError(404, 'Lesson not found');
  const { fields, category } = await lessonFields(req.body, lesson);

  const movedCategory = lesson.category.toString() !== category._id.toString();
  if (movedCategory && fields.order === undefined) {
    const last = await Lesson.findOne({ category: category._id }).sort({ order: -1 }).select('order').lean();
    fields.order = (last?.order || 0) + 1;
  }
  Object.assign(lesson, fields);
  await lesson.save();

  // Keep learners' progress records pointing at the right category.
  if (movedCategory) await LearningProgress.updateMany({ lesson: lesson._id }, { category: category._id });

  logActivity(req, 'ADMIN_LESSON_UPDATE', req.user._id, `"${lesson.title}" (${lesson.isPublished ? 'published' : 'draft'})`);
  res.json({ success: true, message: 'Lesson saved', lesson: lessonOut(lesson, category) });
}

// PATCH /api/admin/lessons/:id/publish  { isPublished }
async function setLessonPublished(req, res) {
  const lesson = await Lesson.findByIdAndUpdate(
    req.params.id,
    { isPublished: req.body.isPublished },
    { returnDocument: 'after', runValidators: true },
  );
  if (!lesson) throw new ApiError(404, 'Lesson not found');
  logActivity(req, 'ADMIN_LESSON_UPDATE', req.user._id, `"${lesson.title}" ${lesson.isPublished ? 'published' : 'unpublished'}`);
  res.json({ success: true, message: lesson.isPublished ? 'Lesson published' : 'Lesson moved to drafts', isPublished: lesson.isPublished });
}

// DELETE /api/admin/lessons/:id
async function deleteLesson(req, res) {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) throw new ApiError(404, 'Lesson not found');

  // Remove everything that points at this lesson, then the lesson itself.
  const progress = await LearningProgress.deleteMany({ lesson: lesson._id });
  await Lesson.updateMany({ relatedLessons: lesson._id }, { $pull: { relatedLessons: lesson._id } });
  await GlossaryTerm.updateMany({ relatedLesson: lesson._id }, { $unset: { relatedLesson: 1 } });
  await lesson.deleteOne();

  logActivity(req, 'ADMIN_LESSON_DELETE', req.user._id, `"${lesson.title}" (${progress.deletedCount} completion record(s) removed)`);
  res.json({ success: true, message: 'Lesson deleted', removedProgress: progress.deletedCount });
}

module.exports = {
  getOverview,
  createCategory,
  updateCategory,
  deleteCategory,
  getLesson,
  createLesson,
  updateLesson,
  setLessonPublished,
  deleteLesson,
};
