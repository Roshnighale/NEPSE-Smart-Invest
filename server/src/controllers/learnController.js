/*
 * Learning module: curriculum, lessons and progress tracking.
 */
const LearningCategory = require('../models/LearningCategory');
const Lesson = require('../models/Lesson');
const LearningProgress = require('../models/LearningProgress');
const ApiError = require('../utils/ApiError');
const { logActivity } = require('../models/ActivityLog');
const { getCurriculum, flattenCurriculum, getLearningSummary, lessonPath } = require('../services/learningService');

// GET /api/learn/categories   (public; adds "completed" flags when logged in)
async function getCategories(req, res) {
  const categories = await getCurriculum(req.user?._id);
  const totalLessons = categories.reduce((sum, c) => sum + c.lessons.length, 0);
  res.json({ success: true, totalLessons, categories });
}

// GET /api/learn/lessons/:categorySlug/:lessonSlug   (public)
async function getLesson(req, res) {
  const { categorySlug, lessonSlug } = req.params;

  const category = await LearningCategory.findOne({ slug: categorySlug, isPublished: true }).lean();
  if (!category) throw new ApiError(404, 'Learning category not found');

  const lesson = await Lesson.findOne({ slug: lessonSlug, category: category._id, isPublished: true })
    .populate({ path: 'relatedLessons', select: 'title slug summary isPublished', populate: { path: 'category', select: 'slug title' } })
    .lean();
  if (!lesson) throw new ApiError(404, 'Lesson not found');

  // Previous / Next follow the whole curriculum, crossing into the next category.
  const flat = flattenCurriculum(await getCurriculum());
  const index = flat.findIndex((l) => l.id === lesson._id.toString());
  const toNav = (l) => (l ? { title: l.title, path: l.path, categoryTitle: l.categoryTitle } : null);

  const isCompleted = req.user
    ? Boolean(await LearningProgress.exists({ user: req.user._id, lesson: lesson._id }))
    : null; // null = not logged in

  res.json({
    success: true,
    lesson: {
      id: lesson._id.toString(),
      title: lesson.title,
      slug: lesson.slug,
      summary: lesson.summary,
      estimatedMinutes: lesson.estimatedMinutes,
      blocks: lesson.blocks,
      keyTerms: lesson.keyTerms,
      keyTakeaways: lesson.keyTakeaways,
      updatedAt: lesson.updatedAt,
      position: index + 1,
      related: lesson.relatedLessons
        .filter((r) => r.isPublished && r.category)
        .map((r) => ({ title: r.title, summary: r.summary, path: lessonPath(r.category.slug, r.slug), categoryTitle: r.category.title })),
    },
    category: { title: category.title, slug: category.slug, level: category.level, color: category.color },
    prev: toNav(flat[index - 1]),
    next: toNav(flat[index + 1]),
    totalLessons: flat.length,
    isCompleted,
  });
}

// GET /api/learn/progress   (logged in)
async function getProgress(req, res) {
  res.json({ success: true, progress: await getLearningSummary(req.user._id) });
}

// POST /api/learn/progress/:lessonId   (logged in) — mark as completed
async function markComplete(req, res) {
  const lesson = await Lesson.findOne({ _id: req.params.lessonId, isPublished: true }).select('category title');
  if (!lesson) throw new ApiError(404, 'Lesson not found');

  // upsert = create if missing, do nothing if it already exists (no duplicates)
  const result = await LearningProgress.updateOne(
    { user: req.user._id, lesson: lesson._id },
    { $setOnInsert: { category: lesson.category, completedAt: new Date() } },
    { upsert: true },
  );
  if (result.upsertedCount) logActivity(req, 'LESSON_COMPLETE', req.user._id, lesson.title);

  res.json({ success: true, message: 'Lesson marked as completed', completed: true, progress: await getLearningSummary(req.user._id) });
}

// DELETE /api/learn/progress/:lessonId   (logged in) — undo
async function unmarkComplete(req, res) {
  await LearningProgress.deleteOne({ user: req.user._id, lesson: req.params.lessonId });
  res.json({ success: true, message: 'Lesson marked as not completed', completed: false, progress: await getLearningSummary(req.user._id) });
}

module.exports = { getCategories, getLesson, getProgress, markComplete, unmarkComplete };
