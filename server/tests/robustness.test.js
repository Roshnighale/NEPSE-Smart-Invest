/*
 * Phase 12 security review: malformed or hostile input must never crash an
 * endpoint (HTTP 500). Every request below should get a 2xx or a clear 4xx.
 */
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestDB, stopTestDB } = require('./setup');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const seedMarket = require('../src/seed/seedMarket');

let userAuth;
let adminAuth;

before(async () => {
  await startTestDB();
  await seedMarket({ log: () => {} });
  const reg = await request(app).post('/api/auth/register').send({ fullName: 'Fuzz User', email: 'fuzz@example.com', password: 'nepse2024' });
  userAuth = { Authorization: `Bearer ${reg.body.token}` };
  await User.create({ fullName: 'Fuzz Admin', email: 'fuzzadmin@example.com', password: 'admin1234', role: 'admin' });
  const login = await request(app).post('/api/auth/login').send({ email: 'fuzzadmin@example.com', password: 'admin1234' });
  adminAuth = { Authorization: `Bearer ${login.body.token}` };
});
after(stopTestDB);

const LONG = 'a'.repeat(5000);
const REGEX_BOMB = '(a+)+$'.repeat(20);

// [method, url, body?, auth?]  auth: 'user' | 'admin'
const cases = [
  ['get', '/api/companies?page=-5&q=' + encodeURIComponent(REGEX_BOMB)],
  ['get', '/api/companies?sector=Nope&sector=Other&q=x&q=y'],
  ['get', '/api/companies/compare?symbols=' + encodeURIComponent('A,B,C,D,E,F,G,$where')],
  ['get', '/api/companies/compare?symbols=&range=forever'],
  ['get', '/api/companies/ECBL/prices?range=' + LONG],
  ['get', '/api/companies/%24ne'],
  ['get', '/api/glossary?q=' + encodeURIComponent(REGEX_BOMB) + '&letter=ZZ'],
  ['get', '/api/glossary?letter=1&letter=2'],
  ['get', '/api/search?q=' + LONG],
  ['get', '/api/search?q=' + encodeURIComponent('[](){}*+?.\\^$|')],
  ['get', '/api/announcements?page=-5&limit=-1'],
  ['get', '/api/announcements?page=abc&limit=99999'],
  ['get', '/api/announcements?page=1e9'],
  ['get', '/api/analysis/technical/ECBL?smaPeriod=-1&range=x'],
  ['get', '/api/analysis/fundamental/ZZZZ'],
  ['get', '/api/learn/lessons/' + encodeURIComponent('../../etc') + '/x'],
  ['post', '/api/learn/progress/not-an-id', {}, 'user'],
  ['post', '/api/calculators/fees', { side: 'BUY', quantity: '1e309', price: -1 }],
  ['post', '/api/calculators/profit-loss', { quantity: [], buyPrice: {}, sellPrice: null }],
  ['post', '/api/calculators/affordable', { amount: 'lots', price: 0 }],
  ['post', '/api/auth/login', { email: { $ne: null }, password: { $gt: '' } }],
  ['post', '/api/auth/login', { email: ['a@b.com'], password: ['x'] }],
  ['post', '/api/auth/register', { fullName: LONG, email: LONG, password: LONG }],
  ['post', '/api/auth/forgot-password', { email: { $regex: '.*' } }],
  ['post', '/api/auth/reset-password/' + LONG.slice(0, 300), { password: 'nepse2024', confirmPassword: 'nepse2024' }],
  ['patch', '/api/users/me', { fullName: { $set: 'x' }, role: 'admin', phone: LONG }, 'user'],
  ['get', '/api/trading/transactions?page=-1&limit=-9&type=HACK&symbol=' + LONG.slice(0, 20), null, 'user'],
  ['get', '/api/trading/transactions?page=abc&limit=abc', null, 'user'],
  ['post', '/api/trading/orders', { symbol: 'ECBL', type: 'BUY', quantity: 1.5 }, 'user'],
  ['post', '/api/trading/orders', { symbol: { $ne: 'x' }, type: 'BUY', quantity: 10 }, 'user'],
  ['post', '/api/trading/preview', { symbol: 'ECBL', type: 'SELL', quantity: '999999999999' }, 'user'],
  ['get', '/api/journal?page=-3&q=' + encodeURIComponent(REGEX_BOMB) + '&symbol=$$', null, 'user'],
  ['get', '/api/journal/not-an-id', null, 'user'],
  ['post', '/api/journal', { title: LONG, content: { a: 1 }, tags: 'x' }, 'user'],
  ['post', '/api/watchlist', { symbol: ['ECBL', 'AJLI'] }, 'user'],
  ['delete', '/api/watchlist/' + encodeURIComponent('E C'), null, 'user'],
  ['get', '/api/admin/users?q=' + encodeURIComponent(REGEX_BOMB) + '&page=-1', null, 'admin'],
  ['get', '/api/admin/activity?q=' + encodeURIComponent(REGEX_BOMB) + '&page=0', null, 'admin'],
  ['get', '/api/admin/companies?q=' + encodeURIComponent(REGEX_BOMB), null, 'admin'],
  ['post', '/api/admin/lessons', { categoryId: '507f1f77bcf86cd799439011', title: 'Abc', summary: 'Long enough summary', blocks: [null, 5, 'x', { type: { $ne: 1 } }] }, 'admin'],
  ['post', '/api/admin/companies/ECBL/prices', { csvText: '"unclosed,quote\n1,2', dryRun: true }, 'admin'],
  ['put', '/api/admin/companies/ECBL/financials', { fiscalYear: '2081/82', netProfit: '12', totalAssets: -5 }, 'admin'],
];

describe('No endpoint returns HTTP 500 for malformed input', () => {
  for (const [method, url, body, who] of cases) {
    test(`${method.toUpperCase()} ${url.slice(0, 90)}`, async () => {
      let req = request(app)[method](url);
      if (who === 'user') req = req.set(userAuth);
      if (who === 'admin') req = req.set(adminAuth);
      if (body) req = req.send(body);
      const res = await req;
      assert.ok(res.status < 500, `got ${res.status}: ${JSON.stringify(res.body).slice(0, 300)}`);
    });
  }

  test('a profile update cannot change the role', async () => {
    const me = await request(app).get('/api/auth/me').set(userAuth);
    assert.equal(me.body.user.role, 'user');
  });

  test('an unknown email takes about as long to reject as a wrong password (no account probing)', async () => {
    const time = async (email) => {
      const start = process.hrtime.bigint();
      const res = await request(app).post('/api/auth/login').send({ email, password: 'wrongpass1' });
      assert.equal(res.status, 401);
      return Number(process.hrtime.bigint() - start) / 1e6;
    };
    await time('fuzz@example.com'); // warm-up
    const known = await time('fuzz@example.com');
    const unknown = await time('nobody-here@example.com');
    assert.ok(unknown > known * 0.5, `unknown ${unknown.toFixed(0)} ms vs known ${known.toFixed(0)} ms`);
  });

  test('login with operator objects does not log anyone in', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: { $ne: null }, password: { $gt: '' } });
    assert.ok(res.status === 400 || res.status === 401);
    assert.equal(res.body.token, undefined);
  });
});
