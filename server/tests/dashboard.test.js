/*
 * Tests for the personal dashboard endpoint.
 */
const { describe, test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { startTestDB, clearTestDB, stopTestDB } = require('./setup');
const request = require('supertest');
const app = require('../src/app');
const { ActivityLog } = require('../src/models/ActivityLog');

before(startTestDB);
afterEach(clearTestDB);
after(stopTestDB);

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

async function register(email, phone = '') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ fullName: 'Sita Gurung', email, password: 'nepse2024', phone });
  return res.body.token;
}

// Activity logs are saved in the background; wait until they exist.
async function waitForLogs(count) {
  for (let i = 0; i < 50; i += 1) {
    if ((await ActivityLog.countDocuments()) >= count) return;
    await new Promise((r) => setTimeout(r, 20));
  }
}

describe('GET /api/dashboard', () => {
  test('requires login', async () => {
    const res = await request(app).get('/api/dashboard');
    assert.equal(res.status, 401);
  });

  test('returns account summary and own recent activity', async () => {
    const token = await register('sita@example.com', '9841000000');
    await request(app).post('/api/auth/login').send({ email: 'sita@example.com', password: 'nepse2024' });
    await waitForLogs(2);

    const res = await request(app).get('/api/dashboard').set(bearer(token));
    assert.equal(res.status, 200);

    const { account, recentActivity } = res.body.dashboard;
    assert.equal(account.fullName, 'Sita Gurung');
    assert.equal(account.loginCount, 2); // register + login
    assert.equal(account.profileComplete, true);
    assert.ok(account.lastLoginAt);

    assert.equal(recentActivity.length, 2);
    assert.equal(recentActivity[0].action, 'LOGIN'); // newest first
    assert.equal(recentActivity[1].action, 'REGISTER');
    assert.equal(recentActivity[0].ip, undefined); // IP is never returned
  });

  test('never shows another user’s activity', async () => {
    const tokenA = await register('a@example.com');
    await register('b@example.com');
    await request(app).post('/api/auth/login').send({ email: 'b@example.com', password: 'nepse2024' });
    await waitForLogs(3);

    const res = await request(app).get('/api/dashboard').set(bearer(tokenA));
    const actions = res.body.dashboard.recentActivity.map((a) => a.action);
    assert.deepEqual(actions, ['REGISTER']); // only user A's own registration
    assert.equal(res.body.dashboard.account.profileComplete, false);
  });
});
