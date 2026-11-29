/*
 * Phase 10 tests: portfolio performance and reset, watchlist and trading journal.
 * Focus: correct data, validation, and that users can never see or change
 * another user's portfolio, watchlist or journal.
 */
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { startTestDB, stopTestDB } = require('./setup');
const request = require('supertest');
const app = require('../src/app');
const seedMarket = require('../src/seed/seedMarket');
const User = require('../src/models/User');
const Portfolio = require('../src/models/Portfolio');
const Holding = require('../src/models/Holding');
const Transaction = require('../src/models/Transaction');
const PortfolioSnapshot = require('../src/models/PortfolioSnapshot');
const WatchlistItem = require('../src/models/WatchlistItem');
const JournalEntry = require('../src/models/JournalEntry');

before(async () => {
  await startTestDB();
  await seedMarket({ log: () => {} });
});
after(stopTestDB);
beforeEach(async () => {
  await Promise.all(
    [User, Portfolio, Holding, Transaction, PortfolioSnapshot, WatchlistItem, JournalEntry].map((M) => M.deleteMany({})),
  );
});

let n = 0;
async function newUser() {
  n += 1;
  const res = await request(app).post('/api/auth/register').send({ fullName: 'Phase Ten', email: `p10_${n}@example.com`, password: 'nepse2024' });
  return { Authorization: `Bearer ${res.body.token}` };
}
const buy = (auth, symbol, quantity) => request(app).post('/api/trading/orders').set(auth).send({ symbol, type: 'BUY', quantity });

describe('Portfolio performance and allocation', () => {
  test('starts with one start point; each trade adds a point', async () => {
    const auth = await newUser();
    const first = (await request(app).get('/api/trading/performance').set(auth)).body;
    assert.equal(first.performance.points[0].reason, 'start');
    assert.equal(first.performance.points[0].totalValue, 100000);

    await buy(auth, 'ECBL', 20);
    await buy(auth, 'HHL', 30);
    const res = (await request(app).get('/api/trading/performance').set(auth)).body;
    const reasons = res.performance.points.map((p) => p.reason);
    assert.equal(reasons.filter((r) => r === 'trade').length, 2);
    assert.equal(reasons.filter((r) => r === 'start').length, 1);
    // viewing again on the same day does not add another daily point
    const again = (await request(app).get('/api/trading/performance').set(auth)).body;
    assert.equal(again.performance.points.length, res.performance.points.length);
  });

  test('allocation by sector plus cash adds up to 100%', async () => {
    const auth = await newUser();
    await buy(auth, 'ECBL', 20);
    await buy(auth, 'HHL', 30);
    const { allocation } = (await request(app).get('/api/trading/performance').set(auth)).body;
    const total = allocation.sectors.reduce((s, x) => s + x.pct, 0) + allocation.cash.pct;
    assert.ok(Math.abs(total - 100) < 0.05, `total ${total}`);
    assert.deepEqual(allocation.sectors.map((s) => s.name).sort(), ['Commercial Banks', 'Hydropower']);
  });

  test('reset needs the word RESET and restores the starting capital', async () => {
    const auth = await newUser();
    await buy(auth, 'ECBL', 20);
    assert.equal((await request(app).post('/api/trading/reset').set(auth).send({ confirm: 'yes' })).status, 400);
    const res = await request(app).post('/api/trading/reset').set(auth).send({ confirm: 'RESET' });
    assert.equal(res.status, 200);
    assert.equal(res.body.account.cash, 100000);
    assert.equal(res.body.account.holdings.length, 0);
    assert.equal(await Transaction.countDocuments(), 0);
    assert.equal((await Portfolio.findOne()).resetCount, 1);
    const perf = (await request(app).get('/api/trading/performance').set(auth)).body.performance.points;
    assert.deepEqual(perf.map((p) => p.reason), ['start']);
  });

  test('reset only affects the requesting user', async () => {
    const alice = await newUser();
    const bob = await newUser();
    await buy(alice, 'ECBL', 10);
    await buy(bob, 'ECBL', 10);
    await request(app).post('/api/trading/reset').set(alice).send({ confirm: 'RESET' });
    const bobAccount = (await request(app).get('/api/trading/account').set(bob)).body.account;
    assert.equal(bobAccount.holdings.length, 1);
  });
});

describe('Watchlist', () => {
  test('add, list with prices, update note, remove', async () => {
    const auth = await newUser();
    const added = await request(app).post('/api/watchlist').set(auth).send({ symbol: 'hhl', note: 'Watch the flood season' });
    assert.equal(added.status, 201);

    const list = (await request(app).get('/api/watchlist').set(auth)).body;
    assert.equal(list.count, 1);
    const item = list.items[0];
    assert.equal(item.symbol, 'HHL');
    assert.equal(item.price, 310);
    assert.equal(item.priceWhenAdded, 310);
    assert.equal(item.changeSinceAddedPct, 0);
    assert.equal(item.note, 'Watch the flood season');

    assert.equal((await request(app).patch('/api/watchlist/HHL').set(auth).send({ note: 'Updated' })).status, 200);
    assert.equal((await request(app).get('/api/watchlist').set(auth)).body.items[0].note, 'Updated');

    assert.equal((await request(app).delete('/api/watchlist/HHL').set(auth)).status, 200);
    assert.equal((await request(app).get('/api/watchlist').set(auth)).body.count, 0);
  });

  test('rejects duplicates, unknown companies and long notes; profile-only companies are allowed', async () => {
    const auth = await newUser();
    await request(app).post('/api/watchlist').set(auth).send({ symbol: 'ECBL' });
    assert.equal((await request(app).post('/api/watchlist').set(auth).send({ symbol: 'ECBL' })).status, 409);
    assert.equal((await request(app).post('/api/watchlist').set(auth).send({ symbol: 'NOPE' })).status, 404);
    assert.equal((await request(app).post('/api/watchlist').set(auth).send({ symbol: 'HHL', note: 'x'.repeat(201) })).status, 400);
    const real = await request(app).post('/api/watchlist').set(auth).send({ symbol: 'NABIL' });
    assert.equal(real.status, 201);
    const nabil = (await request(app).get('/api/watchlist').set(auth)).body.items.find((i) => i.symbol === 'NABIL');
    assert.equal(nabil.price, null); // no price data yet
  });

  test('simultaneous adds of the same company create only one item', async () => {
    const auth = await newUser();
    const results = await Promise.all([1, 2, 3].map(() => request(app).post('/api/watchlist').set(auth).send({ symbol: 'KTCL' })));
    assert.equal(results.filter((r) => r.status === 201).length, 1);
    assert.ok(results.filter((r) => r.status !== 201).every((r) => r.status === 409));
    assert.equal(await WatchlistItem.countDocuments(), 1);
  });

  test('each user has a private watchlist', async () => {
    const alice = await newUser();
    const bob = await newUser();
    await request(app).post('/api/watchlist').set(alice).send({ symbol: 'ECBL' });
    assert.equal((await request(app).get('/api/watchlist').set(bob)).body.count, 0);
    assert.equal((await request(app).delete('/api/watchlist/ECBL').set(bob)).status, 404);
    assert.equal(await WatchlistItem.countDocuments(), 1);
    assert.equal((await request(app).get('/api/watchlist')).status, 401);
  });
});

describe('Trading journal', () => {
  const entry = { title: 'Bought ECBL after results', entryType: 'Trade', symbol: 'ECBL', tradeReason: 'EPS grew 11% and P/E is 20.', tags: ['banking', 'fundamentals'] };

  test('create, read, update, delete own entries', async () => {
    const auth = await newUser();
    const created = await request(app).post('/api/journal').set(auth).send(entry);
    assert.equal(created.status, 201);
    const id = created.body.entry.id;
    assert.equal(created.body.entry.symbol, 'ECBL');

    const one = await request(app).get(`/api/journal/${id}`).set(auth);
    assert.equal(one.body.entry.title, entry.title);

    const updated = await request(app).put(`/api/journal/${id}`).set(auth).send({ ...entry, title: 'Bought ECBL (edited)', lessonsLearned: 'Wait for confirmation.' });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.entry.lessonsLearned, 'Wait for confirmation.');

    const list = (await request(app).get('/api/journal').set(auth)).body;
    assert.equal(list.total, 1);
    assert.equal(list.entries[0].title, 'Bought ECBL (edited)');

    assert.equal((await request(app).delete(`/api/journal/${id}`).set(auth)).status, 200);
    assert.equal((await request(app).get(`/api/journal/${id}`).set(auth)).status, 404);
  });

  test('can link the user’s own transaction (company filled in automatically)', async () => {
    const auth = await newUser();
    const tx = (await buy(auth, 'HHL', 10)).body.transaction;
    const res = await request(app).post('/api/journal').set(auth).send({ title: 'First hydro trade', transactionId: tx._id, tradeReason: 'Uptrend above 20-day SMA.' });
    assert.equal(res.status, 201);
    assert.equal(res.body.entry.symbol, 'HHL');
    assert.equal(res.body.entry.transaction.quantity, 10);
  });

  test('validation: title, content, tags, type, unknown company', async () => {
    const auth = await newUser();
    const post = (body) => request(app).post('/api/journal').set(auth).send(body);
    assert.equal((await post({ ...entry, title: 'ab' })).status, 400);
    assert.equal((await post({ title: 'No content at all' })).status, 400);
    assert.equal((await post({ ...entry, tags: ['a', 'b', 'c', 'd', 'e', 'f'] })).status, 400);
    assert.equal((await post({ ...entry, entryType: 'Gossip' })).status, 400);
    assert.equal((await post({ ...entry, symbol: 'NOPE' })).status, 400);
    assert.equal((await post({ ...entry, tradeReason: 'x'.repeat(2001) })).status, 400);
  });

  test('search and filters', async () => {
    const auth = await newUser();
    await request(app).post('/api/journal').set(auth).send(entry);
    await request(app).post('/api/journal').set(auth).send({ title: 'Market fell 3%', entryType: 'Observation', observations: 'Most banks down; hydro stable.' });
    assert.equal((await request(app).get('/api/journal?q=hydro').set(auth)).body.total, 1);
    assert.equal((await request(app).get('/api/journal?type=Observation').set(auth)).body.total, 1);
    assert.equal((await request(app).get('/api/journal?symbol=ECBL').set(auth)).body.total, 1);
    assert.equal((await request(app).get('/api/journal?q=' + encodeURIComponent('.*')).set(auth)).body.total, 0);
  });

  test('users cannot read, edit, delete or link another user’s data', async () => {
    const alice = await newUser();
    const bob = await newUser();
    const id = (await request(app).post('/api/journal').set(alice).send(entry)).body.entry.id;
    const aliceTx = (await buy(alice, 'ECBL', 5)).body.transaction;

    assert.equal((await request(app).get(`/api/journal/${id}`).set(bob)).status, 404);
    assert.equal((await request(app).put(`/api/journal/${id}`).set(bob).send(entry)).status, 404);
    assert.equal((await request(app).delete(`/api/journal/${id}`).set(bob)).status, 404);
    assert.equal((await request(app).get('/api/journal').set(bob)).body.total, 0);
    const link = await request(app).post('/api/journal').set(bob).send({ ...entry, transactionId: aliceTx._id });
    assert.equal(link.status, 400);
    assert.equal(await JournalEntry.countDocuments(), 1);
  });

  test('dashboard shows watchlist and journal counts', async () => {
    const auth = await newUser();
    await request(app).post('/api/watchlist').set(auth).send({ symbol: 'ECBL' });
    await request(app).post('/api/journal').set(auth).send(entry);
    const d = (await request(app).get('/api/dashboard').set(auth)).body.dashboard;
    assert.equal(d.watchlistCount, 1);
    assert.equal(d.journal.count, 1);
    assert.equal(d.journal.latest[0].title, entry.title);
  });
});
