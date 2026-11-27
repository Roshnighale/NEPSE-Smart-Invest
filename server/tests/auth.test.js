/*
 * Integration tests for authentication, profile and role-based access.
 * Uses Node's built-in test runner (node:test) + Supertest.
 * Run with:  npm test
 */
const { describe, test, before, after, afterEach, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { startTestDB, clearTestDB, stopTestDB } = require('./setup');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');

before(startTestDB);
afterEach(clearTestDB);
after(stopTestDB);

const validUser = {
  fullName: 'Ram Bahadur Thapa',
  email: 'ram@example.com',
  password: 'nepse2024',
  phone: '9841234567',
};

async function registerAndGetToken(data = validUser) {
  const res = await request(app).post('/api/auth/register').send(data);
  return res.body.token;
}

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

describe('POST /api/auth/register', () => {
  test('creates a user, hashes the password and returns a token', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.email, 'ram@example.com');
    assert.equal(res.body.user.password, undefined); // never sent to the browser

    const saved = await User.findOne({ email: 'ram@example.com' }).select('+password');
    assert.notEqual(saved.password, 'nepse2024'); // stored as a bcrypt hash
    assert.ok(saved.password.startsWith('$2'));
  });

  test('ignores a "role" sent by the client (cannot self-register as admin)', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...validUser, role: 'admin' });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'user');
  });

  test('rejects a duplicate email (case-insensitive)', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).post('/api/auth/register').send({ ...validUser, email: 'RAM@example.com' });
    assert.equal(res.status, 409);
  });

  const invalidCases = [
    ['password too short', { ...validUser, password: 'short1' }, 'password'],
    ['password without number', { ...validUser, password: 'onlyletters' }, 'password'],
    ['password without letter', { ...validUser, password: '12345678' }, 'password'],
    ['invalid email', { ...validUser, email: 'not-an-email' }, 'email'],
    ['empty name', { ...validUser, fullName: '' }, 'fullName'],
    ['invalid phone', { ...validUser, phone: '12345' }, 'phone'],
  ];
  for (const [name, data, field] of invalidCases) {
    test(`rejects invalid input: ${name}`, async () => {
      const res = await request(app).post('/api/auth/register').send(data);
      assert.equal(res.status, 400);
      assert.ok(res.body.errors.map((e) => e.field).includes(field));
    });
  }
});

describe('POST /api/auth/login', () => {
  beforeEach(() => registerAndGetToken());

  test('logs in with correct credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'ram@example.com', password: 'nepse2024' });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
  });

  test('gives the same error for wrong password and unknown email', async () => {
    const wrongPass = await request(app).post('/api/auth/login').send({ email: 'ram@example.com', password: 'wrong1234' });
    const noUser = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'nepse2024' });
    assert.equal(wrongPass.status, 401);
    assert.equal(noUser.status, 401);
    assert.equal(wrongPass.body.message, noUser.body.message);
  });

  test('blocks NoSQL injection in the email field', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: { $ne: null }, password: 'x' });
    assert.equal(res.status, 400);
    assert.equal(res.body.token, undefined);
  });

  test('refuses deactivated accounts', async () => {
    await User.updateOne({ email: 'ram@example.com' }, { isActive: false });
    const res = await request(app).post('/api/auth/login').send({ email: 'ram@example.com', password: 'nepse2024' });
    assert.equal(res.status, 403);
  });
});

describe('Protected routes', () => {
  test('GET /api/auth/me needs a valid token', async () => {
    assert.equal((await request(app).get('/api/auth/me')).status, 401);
    assert.equal((await request(app).get('/api/auth/me').set(bearer('abc.def.ghi'))).status, 401);

    const token = await registerAndGetToken();
    const res = await request(app).get('/api/auth/me').set(bearer(token));
    assert.equal(res.status, 200);
    assert.equal(res.body.user.fullName, 'Ram Bahadur Thapa');
  });

  test('admin route: 403 for normal users, 200 for admins', async () => {
    const userToken = await registerAndGetToken();
    assert.equal((await request(app).get('/api/admin/overview').set(bearer(userToken))).status, 403);

    await User.create({ fullName: 'Admin', email: 'admin@example.com', password: 'admin1234', role: 'admin' });
    const login = await request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: 'admin1234' });
    const res = await request(app).get('/api/admin/overview').set(bearer(login.body.token));
    assert.equal(res.status, 200);
    assert.equal(res.body.stats.totalUsers, 2);
  });
});

describe('Profile', () => {
  test('updates own name and phone but not email or role', async () => {
    const token = await registerAndGetToken();
    const res = await request(app)
      .patch('/api/users/me')
      .set(bearer(token))
      .send({ fullName: 'Ram B. Thapa', phone: '9801112233', email: 'hacker@example.com', role: 'admin' });

    assert.equal(res.status, 200);
    assert.equal(res.body.user.fullName, 'Ram B. Thapa');
    assert.equal(res.body.user.phone, '9801112233');
    assert.equal(res.body.user.email, 'ram@example.com');
    assert.equal(res.body.user.role, 'user');
  });

  test('changes password, invalidates the old token and returns a new one', async () => {
    const oldToken = await registerAndGetToken();

    const wrong = await request(app)
      .patch('/api/users/me/password')
      .set(bearer(oldToken))
      .send({ currentPassword: 'wrongpass1', newPassword: 'newpass123' });
    assert.equal(wrong.status, 400);

    // Wait so the change happens in a later second than the old token was issued.
    await new Promise((r) => setTimeout(r, 1100));
    const res = await request(app)
      .patch('/api/users/me/password')
      .set(bearer(oldToken))
      .send({ currentPassword: 'nepse2024', newPassword: 'newpass123' });
    assert.equal(res.status, 200);

    assert.equal((await request(app).get('/api/auth/me').set(bearer(oldToken))).status, 401);
    assert.equal((await request(app).get('/api/auth/me').set(bearer(res.body.token))).status, 200);

    const login = await request(app).post('/api/auth/login').send({ email: 'ram@example.com', password: 'newpass123' });
    assert.equal(login.status, 200);
  });
});

describe('Password reset', () => {
  test('same response for known and unknown emails', async () => {
    await registerAndGetToken();
    const known = await request(app).post('/api/auth/forgot-password').send({ email: 'ram@example.com' });
    const unknown = await request(app).post('/api/auth/forgot-password').send({ email: 'nobody@example.com' });
    assert.equal(known.status, 200);
    assert.equal(unknown.status, 200);
    assert.equal(known.body.message, unknown.body.message);
  });

  test('resets the password with a valid token, and the token works only once', async () => {
    await registerAndGetToken();
    const user = await User.findOne({ email: 'ram@example.com' });
    const plainToken = user.createPasswordResetToken();
    await user.save({ validateModifiedOnly: true });

    const res = await request(app).post(`/api/auth/reset-password/${plainToken}`).send({ password: 'reset1234' });
    assert.equal(res.status, 200);

    const again = await request(app).post(`/api/auth/reset-password/${plainToken}`).send({ password: 'another123' });
    assert.equal(again.status, 400);

    const login = await request(app).post('/api/auth/login').send({ email: 'ram@example.com', password: 'reset1234' });
    assert.equal(login.status, 200);
  });

  test('rejects an expired token', async () => {
    await registerAndGetToken();
    const user = await User.findOne({ email: 'ram@example.com' });
    const plainToken = user.createPasswordResetToken();
    user.resetPasswordExpires = new Date(Date.now() - 1000);
    await user.save({ validateModifiedOnly: true });

    const res = await request(app).post(`/api/auth/reset-password/${plainToken}`).send({ password: 'reset1234' });
    assert.equal(res.status, 400);
  });
});
