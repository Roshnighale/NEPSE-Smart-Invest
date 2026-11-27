/*
 * Loads learning categories, lessons and glossary terms into MongoDB.
 *
 * Safe to run many times: records are matched by slug/term and updated,
 * never duplicated, and users' learning progress is never deleted.
 *
 * Run with:  npm run seed:learning
 */
const LearningCategory = require('../models/LearningCategory');
const Lesson = require('../models/Lesson');
const GlossaryTerm = require('../models/GlossaryTerm');

const categories = require('./learning/categories');
const glossary = require('./learning/glossary');

// Lesson files by category slug.
const lessonFiles = {
  'stock-market-basics': require('./learning/lessons/stockMarketBasics'),
  'investment-fundamentals': require('./learning/lessons/investmentFundamentals'),
  'technical-analysis': require('./learning/lessons/technicalAnalysis'),
  'fundamental-analysis': require('./learning/lessons/fundamentalAnalysis'),
  'risk-management': require('./learning/lessons/riskManagement'),
};

async function seedLearning({ log = console.log } = {}) {
  // 1. Categories
  const categoryIds = {};
  for (const data of categories) {
    const doc = await LearningCategory.findOneAndUpdate({ slug: data.slug }, data, {
      upsert: true,
      returnDocument: 'after',
      runValidators: true,
      setDefaultsOnInsert: true,
    });
    categoryIds[data.slug] = doc._id;
  }

  // 2. Lessons (without related links first, because those need every lesson's id)
  const lessonIds = {};
  let lessonCount = 0;
  for (const [categorySlug, lessons] of Object.entries(lessonFiles)) {
    for (const { related, ...data } of lessons) {
      const doc = await Lesson.findOneAndUpdate(
        { slug: data.slug },
        { ...data, category: categoryIds[categorySlug] },
        { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
      );
      lessonIds[data.slug] = doc._id;
      lessonCount += 1;
    }
  }

  // 3. Related-lesson links (slugs -> ids; unknown slugs are skipped)
  for (const lessons of Object.values(lessonFiles)) {
    for (const lesson of lessons) {
      const relatedIds = (lesson.related || []).map((slug) => lessonIds[slug]).filter(Boolean);
      await Lesson.updateOne({ slug: lesson.slug }, { relatedLessons: relatedIds });
    }
  }

  // 4. Glossary
  for (const { lesson, ...data } of glossary) {
    const relatedLesson = lesson ? lessonIds[lesson] || (await Lesson.findOne({ slug: lesson }).select('_id'))?._id : undefined;
    const doc = await GlossaryTerm.findOne({ term: data.term });
    if (doc) {
      Object.assign(doc, data, { relatedLesson });
      await doc.save();
    } else {
      await GlossaryTerm.create({ ...data, relatedLesson });
    }
  }

  const summary = { categories: categories.length, lessons: lessonCount, glossaryTerms: glossary.length };
  log(`[seed] Learning content loaded: ${summary.categories} categories, ${summary.lessons} lessons, ${summary.glossaryTerms} glossary terms`);
  return summary;
}

module.exports = seedLearning;

// Run directly from the command line.
if (require.main === module) {
  const { env, assertRequiredEnv } = require('../config/env');
  const { connectDB, disconnectDB } = require('../config/db');
  (async () => {
    assertRequiredEnv();
    try {
      await connectDB(env.mongoUri);
      await seedLearning();
    } catch (err) {
      console.error('[seed] Failed:', err.message);
      process.exitCode = 1;
    } finally {
      await disconnectDB();
    }
  })();
}
