/*
 * Admin content management (Phase 11 part B):
 * learning categories and lessons, companies, price CSV upload and financial figures.
 */
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { startTestDB, clearTestDB, stopTestDB } = require('./setup');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Lesson = require('../src/models/Lesson');
const LearningCategory = require('../src/models/LearningCategory');
const LearningProgress = require('../src/models/LearningProgress');
const GlossaryTerm = require('../src/models/GlossaryTerm');
const Company = require('../src/models/Company');
const Dataset = require('../src/models/Dataset');
const PriceHistory = require('../src/models/PriceHistory');
const FinancialReport = require('../src/models/FinancialReport');
const { ActivityLog } = require('../src/models/ActivityLog');
const seedLearning = require('../src/seed/seedLearning');

before(startTestDB);
after(stopTestDB);
beforeEach(clearTestDB);

const bearer = (token) => ({ Authorization: `Bearer ${token}` });
const FAKE_ID = '507f1f77bcf86cd799439011';

async function login(email, password) {
  return (await request(app).post('/api/auth/login').send({ email, password })).body.token;
}
async function makeAdmin() {
  await User.create({ fullName: 'Admin One', email: 'admin@example.com', password: 'admin1234', role: 'admin' });
  return bearer(await login('admin@example.com', 'admin1234'));
}
async function makeUser(email = 'user@example.com') {
  const res = await request(app).post('/api/auth/register').send({ fullName: 'Normal User', email, password: 'nepse2024' });
  return { auth: bearer(res.body.token), id: res.body.user.id };
}

/** A small valid CSV with `days` consecutive weekdays starting 2025-01-01. */
function priceCsv(days, start = Date.UTC(2025, 0, 1)) {
  const lines = ['Date,Open,High,Low,Close,Volume'];
  for (let i = 0; i < days; i += 1) {
    const date = new Date(start + i * 86400000).toISOString().slice(0, 10);
    const close = 500 + (i % 7);
    lines.push(`${date},${close - 2},${close + 5},${close - 6},${close},${1000 + i}`);
  }
  return lines.join('\n');
}

const lessonBody = (categoryId, extra = {}) => ({
  categoryId,
  title: 'Reading a Share Certificate!',
  summary: 'What the details on a share certificate mean.',
  estimatedMinutes: 4,
  isPublished: false,
  blocks: [
    { type: 'heading', text: '  What is it?  ', items: ['dropped'] },
    { type: 'paragraph', text: 'A **certificate** proves ownership.', hacker: '<script>' },
    { type: 'list', items: ['Name', '', '  Number of shares  '], ordered: 'yes' },
    { type: 'table', headers: ['Field', 'Meaning'], rows: [['Kitta', 'Number of shares', 'extra'], ['', ''], ['Folio']] },
  ],
  keyTerms: [{ term: 'Kitta', definition: 'Number of shares' }, { term: '', definition: '' }],
  keyTakeaways: ['Keep it safe', ''],
  ...extra,
});

describe('Access control', () => {
  test('every new admin route rejects guests (401) and normal users (403)', async () => {
    const { auth } = await makeUser();
    const routes = [
      ['get', '/api/admin/learning'],
      ['post', '/api/admin/categories'],
      ['put', `/api/admin/categories/${FAKE_ID}`],
      ['delete', `/api/admin/categories/${FAKE_ID}`],
      ['get', `/api/admin/lessons/${FAKE_ID}`],
      ['post', '/api/admin/lessons'],
      ['put', `/api/admin/lessons/${FAKE_ID}`],
      ['patch', `/api/admin/lessons/${FAKE_ID}/publish`],
      ['delete', `/api/admin/lessons/${FAKE_ID}`],
      ['get', '/api/admin/companies'],
      ['post', '/api/admin/companies'],
      ['put', '/api/admin/companies/ABC'],
      ['delete', '/api/admin/companies/ABC'],
      ['get', '/api/admin/companies/ABC/prices'],
      ['post', '/api/admin/companies/ABC/prices'],
      ['delete', '/api/admin/companies/ABC/prices'],
      ['get', '/api/admin/companies/ABC/financials'],
      ['put', '/api/admin/companies/ABC/financials'],
      ['delete', `/api/admin/companies/ABC/financials/${FAKE_ID}`],
    ];
    for (const [method, url] of routes) {
      assert.equal((await request(app)[method](url)).status, 401, `${method} ${url} guest`);
      assert.equal((await request(app)[method](url).set(auth)).status, 403, `${method} ${url} user`);
    }
  });
});

describe('Learning content', () => {
  async function setup() {
    const adminAuth = await makeAdmin();
    const cat = await request(app).post('/api/admin/categories').set(adminAuth).send({ title: 'Share Basics', level: 'Beginner' });
    assert.equal(cat.status, 201);
    return { adminAuth, categoryId: cat.body.category.id, categorySlug: cat.body.category.slug };
  }

  test('creates a category with an automatic slug and order', async () => {
    const { adminAuth, categorySlug } = await setup();
    assert.equal(categorySlug, 'share-basics');
    const second = await request(app).post('/api/admin/categories').set(adminAuth).send({ title: 'Second One' });
    assert.equal(second.body.category.order, 2);
    const dup = await request(app).post('/api/admin/categories').set(adminAuth).send({ title: 'Share Basics' });
    assert.equal(dup.status, 409);
    const bad = await request(app).post('/api/admin/categories').set(adminAuth).send({ title: 'OK title', color: 'red' });
    assert.equal(bad.status, 400);
  });

  test('cleans lesson blocks: drops unknown fields, empty items and extra cells', async () => {
    const { adminAuth, categoryId } = await setup();
    const res = await request(app).post('/api/admin/lessons').set(adminAuth).send(lessonBody(categoryId));
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const { lesson } = res.body;
    assert.equal(lesson.slug, 'reading-a-share-certificate');
    assert.equal(lesson.order, 1);
    assert.deepEqual(lesson.blocks[0], { type: 'heading', text: 'What is it?' });
    assert.equal(lesson.blocks[1].hacker, undefined);
    assert.deepEqual(lesson.blocks[2], { type: 'list', items: ['Name', 'Number of shares'], ordered: true });
    assert.deepEqual(lesson.blocks[3].rows, [['Kitta', 'Number of shares'], ['Folio', '']]);
    assert.equal(lesson.keyTerms.length, 1);
    assert.deepEqual(lesson.keyTakeaways, ['Keep it safe']);
  });

  test('reports every block problem with its position', async () => {
    const { adminAuth, categoryId } = await setup();
    const res = await request(app)
      .post('/api/admin/lessons')
      .set(adminAuth)
      .send(lessonBody(categoryId, { blocks: [{ type: 'paragraph', text: 'ok' }, { type: 'list', items: ['', ' '] }, { type: 'video', text: 'x' }, { type: 'table', headers: [], rows: [] }] }));
    assert.equal(res.status, 400);
    const messages = res.body.errors.map((e) => e.message);
    assert.ok(messages.some((m) => m.startsWith('Block 2 (list): add at least one item')), messages.join(' | '));
    assert.ok(messages.some((m) => m.startsWith('Block 3 (video): unknown block type')));
    assert.ok(messages.some((m) => m.startsWith('Block 4 (table)')));
    assert.equal(await Lesson.countDocuments(), 0);
  });

  test('drafts are hidden from learners until published', async () => {
    const { adminAuth, categoryId } = await setup();
    const { lesson } = (await request(app).post('/api/admin/lessons').set(adminAuth).send(lessonBody(categoryId))).body;

    const cats = (await request(app).get('/api/learn/categories')).body.categories;
    assert.equal(cats[0].lessons.length, 0);
    assert.equal((await request(app).get(`/api/learn/lessons/share-basics/${lesson.slug}`)).status, 404);
    assert.equal((await request(app).get(`/api/search?q=certificate`)).body.lessons?.length || 0, 0);

    // The admin can still open the draft for editing.
    assert.equal((await request(app).get(`/api/admin/lessons/${lesson.id}`).set(adminAuth)).status, 200);

    const pub = await request(app).patch(`/api/admin/lessons/${lesson.id}/publish`).set(adminAuth).send({ isPublished: true });
    assert.equal(pub.status, 200);
    const page = await request(app).get(`/api/learn/lessons/share-basics/${lesson.slug}`);
    assert.equal(page.status, 200);
    assert.equal(page.body.lesson.blocks.length, 4);
  });

  test('editing keeps learners’ progress and moves it with the lesson', async () => {
    const { adminAuth, categoryId } = await setup();
    const other = (await request(app).post('/api/admin/categories').set(adminAuth).send({ title: 'Other Topic' })).body.category;
    const { lesson } = (await request(app).post('/api/admin/lessons').set(adminAuth).send(lessonBody(categoryId, { isPublished: true }))).body;
    const { auth } = await makeUser();
    assert.equal((await request(app).post(`/api/learn/progress/${lesson.id}`).set(auth)).status, 200);

    const res = await request(app)
      .put(`/api/admin/lessons/${lesson.id}`)
      .set(adminAuth)
      .send(lessonBody(other.id, { title: 'Share Certificates', slug: 'share-certificates', isPublished: true }));
    assert.equal(res.status, 200);
    assert.equal(res.body.lesson.path, '/learn/other-topic/share-certificates');
    const progress = await LearningProgress.findOne({ lesson: lesson.id });
    assert.equal(progress.category.toString(), other.id);
  });

  test('duplicate slugs are refused and a lesson cannot relate to itself', async () => {
    const { adminAuth, categoryId } = await setup();
    const a = (await request(app).post('/api/admin/lessons').set(adminAuth).send(lessonBody(categoryId))).body.lesson;
    const dup = await request(app).post('/api/admin/lessons').set(adminAuth).send(lessonBody(categoryId));
    assert.equal(dup.status, 409);
    const b = (await request(app).post('/api/admin/lessons').set(adminAuth).send(lessonBody(categoryId, { title: 'Second lesson', relatedLessons: [a.id, FAKE_ID] }))).body.lesson;
    assert.deepEqual(b.relatedLessons, [a.id]); // unknown id dropped
    const self = await request(app).put(`/api/admin/lessons/${b.id}`).set(adminAuth).send(lessonBody(categoryId, { title: 'Second lesson', relatedLessons: [b.id, a.id] }));
    assert.deepEqual(self.body.lesson.relatedLessons, [a.id]);
  });

  test('deleting a lesson removes progress, related links and glossary links', async () => {
    const { adminAuth, categoryId } = await setup();
    const a = (await request(app).post('/api/admin/lessons').set(adminAuth).send(lessonBody(categoryId, { isPublished: true }))).body.lesson;
    const b = (await request(app).post('/api/admin/lessons').set(adminAuth).send(lessonBody(categoryId, { title: 'Other lesson', relatedLessons: [a.id] }))).body.lesson;
    await GlossaryTerm.create({ term: 'Kitta', definition: 'Number of shares in a holding.', relatedLesson: a.id });
    const { auth } = await makeUser();
    await request(app).post(`/api/learn/progress/${a.id}`).set(auth);

    const del = await request(app).delete(`/api/admin/lessons/${a.id}`).set(adminAuth);
    assert.equal(del.status, 200);
    assert.equal(del.body.removedProgress, 1);
    assert.equal(await LearningProgress.countDocuments(), 0);
    assert.deepEqual((await Lesson.findById(b.id)).relatedLessons, []);
    assert.equal((await GlossaryTerm.findOne({ term: 'Kitta' })).relatedLesson, undefined);
    assert.ok(await ActivityLog.exists({ action: 'ADMIN_LESSON_DELETE' }));
  });

  test('a category with lessons cannot be deleted', async () => {
    const { adminAuth, categoryId } = await setup();
    const { lesson } = (await request(app).post('/api/admin/lessons').set(adminAuth).send(lessonBody(categoryId))).body;
    assert.equal((await request(app).delete(`/api/admin/categories/${categoryId}`).set(adminAuth)).status, 409);
    await request(app).delete(`/api/admin/lessons/${lesson.id}`).set(adminAuth);
    assert.equal((await request(app).delete(`/api/admin/categories/${categoryId}`).set(adminAuth)).status, 200);
    assert.equal(await LearningCategory.countDocuments(), 0);
  });

  test('the learning seed keeps admin edits unless run with update', async () => {
    await seedLearning({ log: () => {} });
    const adminAuth = await makeAdmin();
    const original = await Lesson.findOne({ slug: 'introduction-to-nepse' }).lean();
    const edited = {
      categoryId: original.category.toString(),
      title: 'NEPSE explained (edited)',
      summary: original.summary,
      isPublished: true,
      blocks: [{ type: 'paragraph', text: 'Edited by an admin.' }],
    };
    assert.equal((await request(app).put(`/api/admin/lessons/${original._id}`).set(adminAuth).send(edited)).status, 200);

    const summary = await seedLearning({ log: () => {} });
    assert.equal(summary.added.lessons, 0);
    assert.equal((await Lesson.findById(original._id)).title, 'NEPSE explained (edited)');

    await seedLearning({ log: () => {}, update: true });
    assert.equal((await Lesson.findById(original._id)).title, original.title);
  });
});

describe('Companies and market data', () => {
  async function setup() {
    const adminAuth = await makeAdmin();
    const res = await request(app)
      .post('/api/admin/companies')
      .set(adminAuth)
      .send({ symbol: 'tstb', name: 'Test Bank Limited', sector: 'Commercial Banks', website: 'https://example.com' });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    return { adminAuth };
  }

  test('creates real company profiles only, with validation', async () => {
    const { adminAuth } = await setup();
    const company = await Company.findOne({ symbol: 'TSTB' });
    assert.equal(company.isSample, false);
    assert.equal((await request(app).post('/api/admin/companies').set(adminAuth).send({ symbol: 'TSTB', name: 'Again', sector: 'Finance' })).status, 409);
    assert.equal((await request(app).post('/api/admin/companies').set(adminAuth).send({ symbol: 'NEW1', name: 'New', sector: 'Banks' })).status, 400);
    assert.equal(
      (await request(app).post('/api/admin/companies').set(adminAuth).send({ symbol: 'NEW1', name: 'New Co', sector: 'Finance', isSample: true })).status,
      201,
    );
    assert.equal((await Company.findOne({ symbol: 'NEW1' })).isSample, false); // isSample cannot be set by the admin

    const list = (await request(app).get('/api/admin/companies?type=real').set(adminAuth)).body;
    assert.equal(list.total, 2);
    assert.equal(list.companies[0].priceDays, 0);
  });

  test('a dry run checks the CSV without saving anything', async () => {
    const { adminAuth } = await setup();
    const csv = `${priceCsv(5)}\n2025-02-30,1,2,1,1,5\n2025-03-01,10,5,1,2,5`;
    const res = await request(app).post('/api/admin/companies/TSTB/prices').set(adminAuth).send({ csvText: csv, dryRun: true });
    assert.equal(res.status, 200);
    assert.equal(res.body.validRows, 5);
    assert.equal(res.body.newDays, 5);
    assert.equal(res.body.errorCount, 2);
    assert.match(res.body.errors[0].message, /Invalid date/);
    assert.equal(await PriceHistory.countDocuments(), 0);
  });

  test('uploading real prices needs a source and records it on a per-company dataset', async () => {
    const { adminAuth } = await setup();
    const noSource = await request(app).post('/api/admin/companies/TSTB/prices').set(adminAuth).send({ csvText: priceCsv(5) });
    assert.equal(noSource.status, 400);

    const res = await request(app)
      .post('/api/admin/companies/TSTB/prices')
      .set(adminAuth)
      .send({ csvText: priceCsv(5), source: 'Test fixture, typed by hand' });
    assert.equal(res.status, 200);
    assert.equal(res.body.inserted, 5);

    const dataset = await Dataset.findOne({ key: 'real-prices-tstb' });
    assert.equal(dataset.isSample, false);
    assert.equal(dataset.source, 'Test fixture, typed by hand');
    assert.equal(dataset.coverageFrom.toISOString().slice(0, 10), '2025-01-01');

    // The public company page shows the source of its data.
    const pub = (await request(app).get('/api/companies/TSTB')).body;
    assert.ok(pub.datasets.some((d) => d.source === 'Test fixture, typed by hand' && d.isSample === false));

    // Uploading again updates existing days instead of duplicating them.
    const again = await request(app).post('/api/admin/companies/TSTB/prices').set(adminAuth).send({ csvText: priceCsv(7), source: 'Test fixture v2' });
    assert.equal(again.body.inserted, 2);
    assert.equal(await PriceHistory.countDocuments(), 7);
    assert.ok(await ActivityLog.exists({ action: 'ADMIN_PRICES_IMPORT' }));
  });

  test('a CSV larger than 100 KB is accepted on the upload route only', async () => {
    const { adminAuth } = await setup();
    const csv = priceCsv(4000, Date.UTC(2010, 0, 1)); // 4,000 past days (future dates are rejected)
    assert.ok(csv.length > 100 * 1024);
    const res = await request(app).post('/api/admin/companies/TSTB/prices').set(adminAuth).send({ csvText: csv, dryRun: true });
    assert.equal(res.status, 200);
    assert.equal(res.body.validRows, 4000);

    const elsewhere = await request(app).post('/api/admin/announcements').set(adminAuth).send({ title: 'Big', body: csv });
    assert.equal(elsewhere.status, 413);
  });

  test('sample companies cannot receive uploaded prices or be deleted', async () => {
    const { adminAuth } = await setup();
    await Company.create({ symbol: 'SMPL', name: 'Sample Co (Sample)', sector: 'Finance', isSample: true });
    const up = await request(app).post('/api/admin/companies/SMPL/prices').set(adminAuth).send({ csvText: priceCsv(3), source: 'Anything' });
    assert.equal(up.status, 400);
    assert.equal((await request(app).delete('/api/admin/companies/SMPL').set(adminAuth)).status, 400);
  });

  test('financial figures: real data needs a source; sample data stays labelled SAMPLE', async () => {
    const { adminAuth } = await setup();
    const figures = { fiscalYear: '2081/82', netProfit: 1000000, totalEquity: 8000000, totalAssets: 90000000, sharesOutstanding: 40000, cashDividendPct: 10, bonusSharePct: '' };

    assert.equal((await request(app).put('/api/admin/companies/TSTB/financials').set(adminAuth).send(figures)).status, 400);
    assert.equal((await request(app).put('/api/admin/companies/TSTB/financials').set(adminAuth).send({ ...figures, sharesOutstanding: -5, source: 'x' })).status, 400);
    assert.equal((await request(app).put('/api/admin/companies/TSTB/financials').set(adminAuth).send({ ...figures, fiscalYear: '2081', source: 'x' })).status, 400);

    const saved = await request(app).put('/api/admin/companies/TSTB/financials').set(adminAuth).send({ ...figures, source: 'Annual report 2081/82' });
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    assert.equal(saved.body.report.bonusSharePct, null);
    assert.equal(saved.body.report.dataset.isSample, false);

    // Saving the same year again updates it (no duplicate).
    await request(app).put('/api/admin/companies/TSTB/financials').set(adminAuth).send({ ...figures, netProfit: 2000000, source: 'Annual report 2081/82' });
    assert.equal(await FinancialReport.countDocuments(), 1);

    // Fundamental analysis uses the new figures (EPS = 2,000,000 ÷ 40,000 = 50).
    // A company is only shown to users once it has prices, so upload some first.
    await request(app).post('/api/admin/companies/TSTB/prices').set(adminAuth).send({ csvText: priceCsv(5), source: 'Fixture' });
    const fa = (await request(app).get('/api/analysis/fundamental/TSTB')).body;
    assert.equal(fa.ratios.eps.value, 50);

    const list = (await request(app).get('/api/admin/companies/TSTB/financials').set(adminAuth)).body;
    const del = await request(app).delete(`/api/admin/companies/TSTB/financials/${list.reports[0].id}`).set(adminAuth);
    assert.equal(del.status, 200);
    assert.equal(await FinancialReport.countDocuments(), 0);

    // Sample company: no source needed, stored in the sample dataset.
    await Dataset.create({ key: 'sample-financials', name: 'Sample financials', type: 'financials', source: 'Generated', isSample: true });
    await Company.create({ symbol: 'SMPL', name: 'Sample Co (Sample)', sector: 'Finance', isSample: true });
    const sample = await request(app).put('/api/admin/companies/SMPL/financials').set(adminAuth).send({ ...figures, source: 'Pretend real source' });
    assert.equal(sample.body.report.dataset.isSample, true);
  });

  test('companies and prices that virtual trades depend on cannot be deleted', async () => {
    const { adminAuth } = await setup();
    await request(app).post('/api/admin/companies/TSTB/prices').set(adminAuth).send({ csvText: priceCsv(5), source: 'Fixture' });
    const { auth } = await makeUser();
    const order = await request(app).post('/api/trading/orders').set(auth).send({ symbol: 'TSTB', type: 'BUY', quantity: 10 });
    assert.equal(order.status, 201, JSON.stringify(order.body));

    assert.equal((await request(app).delete('/api/admin/companies/TSTB/prices').set(adminAuth)).status, 409);
    assert.equal((await request(app).delete('/api/admin/companies/TSTB').set(adminAuth)).status, 409);

    // Deactivating is allowed: the company disappears from public lists and trading.
    const off = await request(app).put('/api/admin/companies/TSTB').set(adminAuth).send({ name: 'Test Bank Limited', sector: 'Commercial Banks', isActive: false });
    assert.equal(off.status, 200);
    assert.equal((await request(app).get('/api/companies/TSTB')).status, 404);
  });

  test('an unused company is deleted together with its prices and financials', async () => {
    const { adminAuth } = await setup();
    await request(app).post('/api/admin/companies/TSTB/prices').set(adminAuth).send({ csvText: priceCsv(5), source: 'Fixture' });
    await request(app).put('/api/admin/companies/TSTB/financials').set(adminAuth).send({ fiscalYear: '2081/82', netProfit: 5, source: 'Fixture' });
    const del = await request(app).delete('/api/admin/companies/TSTB').set(adminAuth);
    assert.equal(del.status, 200);
    assert.equal(await Company.countDocuments(), 0);
    assert.equal(await PriceHistory.countDocuments(), 0);
    assert.equal(await FinancialReport.countDocuments(), 0);
    const dataset = await Dataset.findOne({ key: 'real-prices-tstb' });
    assert.equal(dataset.coverageFrom, null);
  });
});
