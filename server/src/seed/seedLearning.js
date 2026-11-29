/*
 * Loads learning categories, lessons and glossary terms into MongoDB.
 *
 * Safe to run many times: records are matched by slug/term and never
 * duplicated, and users' learning progress is never deleted.
 *
 * By default the seed is INSERT-ONLY: it adds missing categories, lessons and
 * glossary terms but never overwrites existing ones, so lessons edited by an
 * administrator in the admin panel are kept. To reset the built-in content
 * back to the versions in these files, run with --update:
 *
 *   npm run seed:learning                 (insert missing content only)
 *   npm run seed:learning -- --update     (overwrite with the file versions)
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

const UPSERT = { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true };

/*
 * Writes one record. update=true overwrites it with the file version;
 * otherwise it is only created when missing ($setOnInsert).
 * Returns { doc, created }.
 */
async function writeOne(Model, filter, data, update) {
  const existed = await Model.exists(filter);
  const change = update ? data : { $setOnInsert: data };
  const doc = await Model.findOneAndUpdate(filter, change, UPSERT);
  return { doc, created: !existed };
}

async function seedLearning({ log = console.log, update = false } = {}) {
  const added = { categories: 0, lessons: 0, glossaryTerms: 0 };

  // 1. Categories
  const categoryIds = {};
  for (const data of categories) {
    const { doc, created } = await writeOne(LearningCategory, { slug: data.slug }, data, update);
    categoryIds[data.slug] = doc._id;
    if (created) added.categories += 1;
  }

  // 2. Lessons (without related links first, because those need every lesson's id)
  const lessonIds = {};
  const touchedLessons = new Set(); // lessons whose related links this run may set
  let lessonCount = 0;
  for (const [categorySlug, lessons] of Object.entries(lessonFiles)) {
    for (const { related, ...data } of lessons) {
      const { doc, created } = await writeOne(Lesson, { slug: data.slug }, { ...data, category: categoryIds[categorySlug] }, update);
      lessonIds[data.slug] = doc._id;
      lessonCount += 1;
      if (created) added.lessons += 1;
      if (created || update) touchedLessons.add(data.slug);
    }
  }

  // 3. Related-lesson links (slugs -> ids; unknown slugs are skipped)
  for (const lessons of Object.values(lessonFiles)) {
    for (const lesson of lessons) {
      if (!touchedLessons.has(lesson.slug)) continue;
      const relatedIds = (lesson.related || []).map((slug) => lessonIds[slug]).filter(Boolean);
      await Lesson.updateOne({ slug: lesson.slug }, { relatedLessons: relatedIds });
    }
  }

  // 4. Glossary
  for (const { lesson, ...data } of glossary) {
    const relatedLesson = lesson ? lessonIds[lesson] || (await Lesson.findOne({ slug: lesson }).select('_id'))?._id : undefined;
    const doc = await GlossaryTerm.findOne({ term: data.term });
    if (!doc) {
      await GlossaryTerm.create({ ...data, relatedLesson });
      added.glossaryTerms += 1;
    } else if (update) {
      Object.assign(doc, data, { relatedLesson });
      await doc.save();
    }
  }

  const summary = {
    categories: categories.length,
    lessons: lessonCount,
    glossaryTerms: glossary.length,
    added,
    mode: update ? 'update' : 'insert-only',
  };
  log(
    `[seed] Learning content (${summary.mode}): ${summary.categories} categories, ${summary.lessons} lessons, ` +
      `${summary.glossaryTerms} glossary terms — newly added ${added.categories}/${added.lessons}/${added.glossaryTerms}`,
  );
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
      await seedLearning({ update: process.argv.includes('--update') });
    } catch (err) {
      console.error('[seed] Failed:', err.message);
      process.exitCode = 1;
    } finally {
      await disconnectDB();
    }
  })();
}
