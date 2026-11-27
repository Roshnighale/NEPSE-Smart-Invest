/*
 * Learning-module logic shared by the learn controller and the dashboard.
 */
const LearningCategory = require('../models/LearningCategory');
const Lesson = require('../models/Lesson');
const LearningProgress = require('../models/LearningProgress');

const lessonPath = (categorySlug, lessonSlug) => `/learn/${categorySlug}/${lessonSlug}`;

/**
 * All published categories in order, each with its published lessons in order.
 * If userId is given, each lesson has completed: true/false.
 */
async function getCurriculum(userId) {
  const [categories, lessons, progress] = await Promise.all([
    LearningCategory.find({ isPublished: true }).sort({ order: 1 }).lean(),
    Lesson.find({ isPublished: true })
      .sort({ order: 1 })
      .select('category title slug order summary estimatedMinutes')
      .lean(),
    userId ? LearningProgress.find({ user: userId }).select('lesson').lean() : [],
  ]);

  const completed = new Set(progress.map((p) => p.lesson.toString()));

  return categories.map((category) => {
    const own = lessons
      .filter((lesson) => lesson.category.toString() === category._id.toString())
      .map((lesson) => ({
        id: lesson._id.toString(),
        title: lesson.title,
        slug: lesson.slug,
        order: lesson.order,
        summary: lesson.summary,
        estimatedMinutes: lesson.estimatedMinutes,
        path: lessonPath(category.slug, lesson.slug),
        ...(userId && { completed: completed.has(lesson._id.toString()) }),
      }));

    return {
      id: category._id.toString(),
      title: category.title,
      slug: category.slug,
      description: category.description,
      level: category.level,
      order: category.order,
      color: category.color,
      lessons: own,
      ...(userId && { completedCount: own.filter((l) => l.completed).length }),
    };
  });
}

/** Lessons in reading order across all categories (used for Previous / Next). */
function flattenCurriculum(curriculum) {
  return curriculum.flatMap((category) =>
    category.lessons.map((lesson) => ({ ...lesson, categorySlug: category.slug, categoryTitle: category.title })),
  );
}

/** Progress summary for one user: totals, per-category numbers and the next lesson to read. */
async function getLearningSummary(userId) {
  const curriculum = await getCurriculum(userId);
  const flat = flattenCurriculum(curriculum);
  const completedCount = flat.filter((l) => l.completed).length;
  const next = flat.find((l) => !l.completed) || null;

  const recent = await LearningProgress.find({ user: userId })
    .sort({ completedAt: -1 })
    .limit(5)
    .populate({ path: 'lesson', select: 'title slug', populate: { path: 'category', select: 'slug' } })
    .lean();

  return {
    totalLessons: flat.length,
    completedCount,
    percent: flat.length ? Math.round((completedCount / flat.length) * 100) : 0,
    byCategory: curriculum.map((c) => ({
      slug: c.slug,
      title: c.title,
      color: c.color,
      total: c.lessons.length,
      completed: c.completedCount,
    })),
    nextLesson: next && { title: next.title, path: next.path, categoryTitle: next.categoryTitle },
    recentlyCompleted: recent
      .filter((r) => r.lesson && r.lesson.category) // skip lessons that were deleted
      .map((r) => ({
        title: r.lesson.title,
        path: lessonPath(r.lesson.category.slug, r.lesson.slug),
        completedAt: r.completedAt,
      })),
  };
}

module.exports = { getCurriculum, flattenCurriculum, getLearningSummary, lessonPath };
