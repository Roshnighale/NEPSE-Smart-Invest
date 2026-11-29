/*
 * Tests for the learning module: seed data, curriculum, lessons,
 * progress tracking and the glossary.
 */
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { startTestDB, clearTestDB, stopTestDB } = require('./setup');
const request = require('supertest');
const app = require('../src/app');
const seedLearning = require('../src/seed/seedLearning');
const Lesson = require('../src/models/Lesson');
const LearningProgress = require('../src/models/LearningProgress');

before(startTestDB);
after(stopTestDB);
beforeEach(async () => {
  await clearTestDB();
  await seedLearning({ log: () => {} });
});

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

async function registerToken(email = 'learner@example.com') {
  const res = await request(app).post('/api/auth/register').send({ fullName: 'Learner One', email, password: 'nepse2024' });
  return res.body.token;
}

describe('Seed', () => {
  test('is safe to run twice (no duplicates)', async () => {
    const before = await Lesson.countDocuments();
    await seedLearning({ log: () => {} });
    assert.equal(await Lesson.countDocuments(), before);
    assert.ok(before >= 9);
  });

  test('every seeded lesson passes model validation and has takeaways', async () => {
    const lessons = await Lesson.find();
    for (const lesson of lessons) {
      await lesson.validate();
      assert.ok(lesson.keyTakeaways.length > 0, `${lesson.slug} has no key takeaways`);
      assert.ok(lesson.blocks.some((b) => b.type === 'heading'), `${lesson.slug} has no headings`);
    }
  });
});

describe('GET /api/learn/categories', () => {
  test('lists categories in order with their lessons (guest: no completed flags)', async () => {
    const res = await request(app).get('/api/learn/categories');
    assert.equal(res.status, 200);
    assert.equal(res.body.categories[0].slug, 'stock-market-basics');
    assert.equal(res.body.categories[0].lessons[0].slug, 'what-is-the-stock-market');
    assert.equal(res.body.categories[0].lessons[0].completed, undefined);
    assert.equal(res.body.categories.length, 5);
  });

  test('hides unpublished lessons', async () => {
    await Lesson.updateOne({ slug: 'mero-share' }, { isPublished: false });
    const res = await request(app).get('/api/learn/categories');
    const slugs = res.body.categories[0].lessons.map((l) => l.slug);
    assert.ok(!slugs.includes('mero-share'));
  });
});

describe('GET /api/learn/lessons/:category/:lesson', () => {
  test('returns content, navigation and related lessons', async () => {
    const res = await request(app).get('/api/learn/lessons/stock-market-basics/introduction-to-nepse');
    assert.equal(res.status, 200);
    assert.equal(res.body.lesson.title, 'Introduction to NEPSE');
    assert.ok(res.body.lesson.blocks.length > 5);
    assert.equal(res.body.prev.path, '/learn/stock-market-basics/what-is-the-stock-market');
    assert.equal(res.body.next.path, '/learn/stock-market-basics/what-are-shares');
    assert.ok(res.body.lesson.related.length > 0);
    assert.equal(res.body.isCompleted, null); // guest
  });

  test('Next / Previous cross from one category into the next', async () => {
    const last = await request(app).get('/api/learn/lessons/stock-market-basics/how-to-buy-and-sell-shares');
    assert.equal(last.body.next.path, '/learn/investment-fundamentals/types-of-investments');

    const first = await request(app).get('/api/learn/lessons/investment-fundamentals/types-of-investments');
    assert.equal(first.body.prev.path, '/learn/stock-market-basics/how-to-buy-and-sell-shares');
  });

  test('formula blocks are returned with their expression', async () => {
    const res = await request(app).get('/api/learn/lessons/technical-analysis/rsi');
    const formulaBlock = res.body.lesson.blocks.find((b) => b.type === 'formula');
    assert.ok(formulaBlock.text.includes('RSI = 100'));
  });

  test('first lesson has no previous lesson', async () => {
    const res = await request(app).get('/api/learn/lessons/stock-market-basics/what-is-the-stock-market');
    assert.equal(res.body.prev, null);
  });

  test('404 for unknown lesson or wrong category', async () => {
    assert.equal((await request(app).get('/api/learn/lessons/stock-market-basics/no-such-lesson')).status, 404);
    assert.equal((await request(app).get('/api/learn/lessons/risk-management/introduction-to-nepse')).status, 404);
  });

  test('400 for invalid slug characters', async () => {
    const res = await request(app).get('/api/learn/lessons/stock-market-basics/Bad$Slug');
    assert.equal(res.status, 400);
  });
});

describe('Progress tracking', () => {
  test('requires login', async () => {
    const lesson = await Lesson.findOne({ slug: 'mero-share' });
    assert.equal((await request(app).post(`/api/learn/progress/${lesson._id}`)).status, 401);
    assert.equal((await request(app).get('/api/learn/progress')).status, 401);
  });

  test('marks a lesson complete once (no duplicates) and can undo it', async () => {
    const token = await registerToken();
    const lesson = await Lesson.findOne({ slug: 'what-is-the-stock-market' });

    const first = await request(app).post(`/api/learn/progress/${lesson._id}`).set(bearer(token));
    assert.equal(first.status, 200);
    assert.equal(first.body.progress.completedCount, 1);

    const again = await request(app).post(`/api/learn/progress/${lesson._id}`).set(bearer(token));
    assert.equal(again.body.progress.completedCount, 1);
    assert.equal(await LearningProgress.countDocuments(), 1);

    // Next lesson suggestion moves forward
    assert.equal(again.body.progress.nextLesson.path, '/learn/stock-market-basics/introduction-to-nepse');

    const lessonRes = await request(app).get('/api/learn/lessons/stock-market-basics/what-is-the-stock-market').set(bearer(token));
    assert.equal(lessonRes.body.isCompleted, true);

    const undo = await request(app).delete(`/api/learn/progress/${lesson._id}`).set(bearer(token));
    assert.equal(undo.body.progress.completedCount, 0);
  });

  test('progress is private to each user', async () => {
    const tokenA = await registerToken('a@example.com');
    const tokenB = await registerToken('b@example.com');
    const lesson = await Lesson.findOne({ slug: 'demat-account' });
    await request(app).post(`/api/learn/progress/${lesson._id}`).set(bearer(tokenA));

    const b = await request(app).get('/api/learn/progress').set(bearer(tokenB));
    assert.equal(b.body.progress.completedCount, 0);

    const cats = await request(app).get('/api/learn/categories').set(bearer(tokenA));
    const demat = cats.body.categories[0].lessons.find((l) => l.slug === 'demat-account');
    assert.equal(demat.completed, true);
  });

  test('rejects invalid and unknown lesson ids', async () => {
    const token = await registerToken();
    assert.equal((await request(app).post('/api/learn/progress/not-an-id').set(bearer(token))).status, 400);
    assert.equal((await request(app).post('/api/learn/progress/507f1f77bcf86cd799439011').set(bearer(token))).status, 404);
  });

  test('dashboard includes learning summary', async () => {
    const token = await registerToken();
    const res = await request(app).get('/api/dashboard').set(bearer(token));
    assert.equal(res.body.dashboard.learning.completedCount, 0);
    assert.ok(res.body.dashboard.learning.totalLessons >= 9);
    assert.equal(res.body.dashboard.learning.byCategory.length, 5);
    assert.equal(res.body.dashboard.trading.cash, 100000);
    assert.equal(res.body.dashboard.trading.tradeCount, 0);
  });
});

describe('GET /api/glossary', () => {
  test('lists all terms alphabetically with available letters', async () => {
    const res = await request(app).get('/api/glossary');
    assert.equal(res.status, 200);
    assert.ok(res.body.count >= 40);
    const terms = res.body.terms.map((t) => t.term);
    assert.deepEqual(terms, [...terms].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base', ignorePunctuation: true })));
    assert.ok(res.body.lettersWithTerms.includes('N'));
  });

  test('filters by search text and by letter, and links related lessons', async () => {
    const search = await request(app).get('/api/glossary?q=dividend');
    assert.ok(search.body.terms.some((t) => t.term === 'Dividend'));

    const letter = await request(app).get('/api/glossary?letter=m');
    assert.ok(letter.body.terms.every((t) => t.letter === 'M'));
    const mero = letter.body.terms.find((t) => t.term === 'Mero Share');
    assert.equal(mero.relatedLesson.path, '/learn/stock-market-basics/mero-share');
  });

  test('matches the start of words only', async () => {
    const res = await request(app).get('/api/glossary?q=rsi');
    const terms = res.body.terms.map((t) => t.term);
    assert.ok(terms.includes('RSI (Relative Strength Index)'));
    assert.ok(!terms.includes('Diversification'));
  });

  test('treats regex characters in search as plain text', async () => {
    const res = await request(app).get('/api/glossary?q=.*');
    assert.equal(res.status, 200);
    assert.equal(res.body.count, 0);
  });
});

describe('Complete curriculum', () => {
  test('all 5 categories have lessons (33 in total)', async () => {
    const res = await request(app).get('/api/learn/categories');
    assert.equal(res.body.totalLessons, 33);
    assert.deepEqual(res.body.categories.map((c) => c.lessons.length), [9, 5, 8, 7, 4]);
  });

  test('the last lesson of the curriculum has no next lesson', async () => {
    const res = await request(app).get('/api/learn/lessons/risk-management/common-beginner-mistakes');
    assert.equal(res.body.next, null);
    assert.equal(res.body.prev.path, '/learn/risk-management/capital-management');
  });
});

describe('GET /api/search', () => {
  test('finds lessons, categories and glossary terms', async () => {
    const res = await request(app).get('/api/search?q=dividend');
    assert.equal(res.status, 200);
    assert.equal(res.body.lessons[0].title, 'Dividend Yield'); // title matches rank first
    assert.ok(res.body.glossary.some((t) => t.term === 'Dividend'));
  });

  test('finds lessons through their key terms', async () => {
    const res = await request(app).get('/api/search?q=boid');
    assert.ok(res.body.lessons.some((l) => l.path === '/learn/stock-market-basics/demat-account'));
  });

  test('matches categories', async () => {
    const res = await request(app).get('/api/search?q=risk');
    assert.ok(res.body.categories.some((c) => c.path === '/learn/risk-management'));
  });

  test('validates the query length', async () => {
    assert.equal((await request(app).get('/api/search?q=a')).status, 400);
    assert.equal((await request(app).get(`/api/search?q=${'x'.repeat(51)}`)).status, 400);
    assert.equal((await request(app).get('/api/search')).status, 400);
  });

  test('treats special characters as plain text', async () => {
    const res = await request(app).get('/api/search?q=' + encodeURIComponent('(.*'));
    assert.equal(res.status, 200);
    assert.equal(res.body.lessons.length, 0);
  });
});
