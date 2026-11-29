/*
 * Admin panel API and announcements.
 */
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { startTestDB, clearTestDB, stopTestDB } = require('./setup');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const { ActivityLog } = require('../src/models/ActivityLog');

before(startTestDB);
after(stopTestDB);
beforeEach(clearTestDB);

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

async function login(email, password) {
  return (await request(app).post('/api/auth/login').send({ email, password })).body.token;
}
async function makeAdmin(email = 'admin@example.com') {
  await User.create({ fullName: 'Admin One', email, password: 'admin1234', role: 'admin' });
  return bearer(await login(email, 'admin1234'));
}
async function makeUser(email = 'user@example.com') {
  const res = await request(app).post('/api/auth/register').send({ fullName: 'Normal User', email, password: 'nepse2024' });
  return { auth: bearer(res.body.token), id: res.body.user.id };
}

describe('Access control', () => {
  test('every admin route rejects guests (401) and normal users (403)', async () => {
    const { auth } = await makeUser();
    const routes = [
      ['get', '/api/admin/overview'],
      ['get', '/api/admin/users'],
      ['patch', '/api/admin/users/507f1f77bcf86cd799439011'],
      ['get', '/api/admin/activity'],
      ['get', '/api/admin/announcements'],
      ['post', '/api/admin/announcements'],
      ['put', '/api/admin/announcements/507f1f77bcf86cd799439011'],
      ['delete', '/api/admin/announcements/507f1f77bcf86cd799439011'],
    ];
    for (const [method, url] of routes) {
      assert.equal((await request(app)[method](url)).status, 401, `${method} ${url} guest`);
      assert.equal((await request(app)[method](url).set(auth)).status, 403, `${method} ${url} user`);
    }
  });
});

describe('Overview', () => {
  test('returns platform statistics and recent activity', async () => {
    const adminAuth = await makeAdmin();
    await makeUser();
    const res = await request(app).get('/api/admin/overview').set(adminAuth);
    assert.equal(res.status, 200);
    assert.equal(res.body.stats.totalUsers, 2);
    assert.equal(res.body.stats.admins, 1);
    assert.equal(res.body.stats.newUsers7d, 2);
    for (const section of ['learning', 'market', 'trading', 'community']) assert.ok(res.body[section]);
    assert.ok(Array.isArray(res.body.recentActivity));
  });
});

describe('User management', () => {
  test('lists and searches users without exposing passwords', async () => {
    const adminAuth = await makeAdmin();
    await makeUser('sita@example.com');
    await makeUser('ram@example.com');
    const all = (await request(app).get('/api/admin/users').set(adminAuth)).body;
    assert.equal(all.total, 3);
    assert.ok(all.users.every((u) => u.password === undefined));
    assert.equal(all.users.find((u) => u.email === 'admin@example.com').isYou, true);
    const search = (await request(app).get('/api/admin/users?q=sita').set(adminAuth)).body;
    assert.deepEqual(search.users.map((u) => u.email), ['sita@example.com']);
    const admins = (await request(app).get('/api/admin/users?role=admin').set(adminAuth)).body;
    assert.equal(admins.total, 1);
  });

  test('deactivating a user blocks login AND their existing session', async () => {
    const adminAuth = await makeAdmin();
    const { auth, id } = await makeUser();
    const res = await request(app).patch(`/api/admin/users/${id}`).set(adminAuth).send({ isActive: false });
    assert.equal(res.status, 200);
    assert.equal((await request(app).get('/api/auth/me').set(auth)).status, 403);
    assert.equal((await request(app).post('/api/auth/login').send({ email: 'user@example.com', password: 'nepse2024' })).status, 403);

    await request(app).patch(`/api/admin/users/${id}`).set(adminAuth).send({ isActive: true });
    assert.equal((await request(app).get('/api/auth/me').set(auth)).status, 200);
  });

  test('promoting a user gives admin access', async () => {
    const adminAuth = await makeAdmin();
    const { auth, id } = await makeUser();
    await request(app).patch(`/api/admin/users/${id}`).set(adminAuth).send({ role: 'admin' });
    assert.equal((await request(app).get('/api/admin/overview').set(auth)).status, 200);
  });

  test('admins cannot change their own role or status', async () => {
    const adminAuth = await makeAdmin();
    const me = await User.findOne({ email: 'admin@example.com' });
    for (const body of [{ role: 'user' }, { isActive: false }]) {
      const res = await request(app).patch(`/api/admin/users/${me._id}`).set(adminAuth).send(body);
      assert.equal(res.status, 400);
      assert.match(res.body.message, /own role or status/);
    }
  });

  test('another admin can be demoted or deactivated (the acting admin always remains)', async () => {
    const adminA = await makeAdmin('a@example.com');
    await makeAdmin('b@example.com');
    const b = await User.findOne({ email: 'b@example.com' });
    assert.equal((await request(app).patch(`/api/admin/users/${b._id}`).set(adminA).send({ role: 'user' })).status, 200);
    assert.equal(await User.countDocuments({ role: 'admin', isActive: true }), 1); // A is still an admin
  });

  test('validates input and logs changes', async () => {
    const adminAuth = await makeAdmin();
    const { id } = await makeUser();
    assert.equal((await request(app).patch(`/api/admin/users/${id}`).set(adminAuth).send({ role: 'superuser' })).status, 400);
    assert.equal((await request(app).patch('/api/admin/users/not-an-id').set(adminAuth).send({ isActive: false })).status, 400);
    assert.equal((await request(app).patch('/api/admin/users/507f1f77bcf86cd799439011').set(adminAuth).send({ isActive: false })).status, 404);
    assert.equal((await request(app).patch(`/api/admin/users/${id}`).set(adminAuth).send({})).status, 400);
    await request(app).patch(`/api/admin/users/${id}`).set(adminAuth).send({ isActive: false });
    for (let i = 0; i < 20 && !(await ActivityLog.exists({ action: 'ADMIN_USER_UPDATE' })); i += 1) await new Promise((r) => setTimeout(r, 20));
    const log = (await request(app).get('/api/admin/activity?action=ADMIN_USER_UPDATE').set(adminAuth)).body;
    assert.equal(log.total, 1);
    assert.match(log.items[0].details, /deactivated/);
    assert.equal(log.items[0].user.email, 'admin@example.com');
  });
});

describe('Announcements', () => {
  const ann = { title: 'New lessons added', body: 'All 33 lessons are now available to read.', type: 'update' };

  test('drafts are hidden from the public; published ones appear newest first', async () => {
    const adminAuth = await makeAdmin();
    await request(app).post('/api/admin/announcements').set(adminAuth).send({ ...ann, isPublished: false });
    assert.equal((await request(app).get('/api/announcements')).body.total, 0);

    await request(app).post('/api/admin/announcements').set(adminAuth).send({ ...ann, title: 'First', isPublished: true });
    await new Promise((r) => setTimeout(r, 10));
    await request(app).post('/api/admin/announcements').set(adminAuth).send({ ...ann, title: 'Second', isPublished: true });
    const pub = (await request(app).get('/api/announcements')).body;
    assert.deepEqual(pub.announcements.map((a) => a.title), ['Second', 'First']);
    assert.equal(pub.announcements[0].isPublished, undefined); // admin-only fields hidden
    assert.ok(pub.announcements[0].publishedAt);

    const all = (await request(app).get('/api/admin/announcements').set(adminAuth)).body;
    assert.equal(all.announcements.length, 3);
    assert.equal(all.announcements[0].author, 'Admin One');
  });

  test('edit (publish a draft), delete and validation', async () => {
    const adminAuth = await makeAdmin();
    const id = (await request(app).post('/api/admin/announcements').set(adminAuth).send({ ...ann, isPublished: false })).body.announcement.id;
    const upd = await request(app).put(`/api/admin/announcements/${id}`).set(adminAuth).send({ ...ann, isPublished: true });
    assert.equal(upd.body.announcement.isPublished, true);
    assert.ok(upd.body.announcement.publishedAt);
    assert.equal((await request(app).get('/api/announcements')).body.total, 1);

    assert.equal((await request(app).delete(`/api/admin/announcements/${id}`).set(adminAuth)).status, 200);
    assert.equal((await request(app).delete(`/api/admin/announcements/${id}`).set(adminAuth)).status, 404);

    const post = (b) => request(app).post('/api/admin/announcements').set(adminAuth).send(b);
    assert.equal((await post({ ...ann, title: 'ab' })).status, 400);
    assert.equal((await post({ ...ann, body: 'too short' })).status, 400);
    assert.equal((await post({ ...ann, type: 'gossip' })).status, 400);
  });
});
