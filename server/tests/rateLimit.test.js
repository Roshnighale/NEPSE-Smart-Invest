/*
 * QA fix H1: the general API limit counts per logged-in account (not per IP),
 * so many users on one shared network (a lab, a viva room) do not block each other.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_that_is_long_enough_for_hs256_signing_123456';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { requesterKey, LIMITS } = require('../src/middleware/rateLimiters');
const { signToken } = require('../src/utils/token');

const req = (authorization) => ({ headers: authorization ? { authorization } : {}, ip: '203.0.113.7' });

test('logged-in requests are counted per account, guests per IP', () => {
  const a = signToken({ _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', role: 'user' });
  const b = signToken({ _id: 'bbbbbbbbbbbbbbbbbbbbbbbb', role: 'user' });
  assert.equal(requesterKey(req(`Bearer ${a}`)), 'user:aaaaaaaaaaaaaaaaaaaaaaaa');
  assert.notEqual(requesterKey(req(`Bearer ${a}`)), requesterKey(req(`Bearer ${b}`))); // same IP, different counters
  assert.match(requesterKey(req()), /^ip:/);
  assert.match(requesterKey(req('Bearer not-a-real-token')), /^ip:/); // invalid token counts as a guest
});

test('limits leave room for normal use and shared networks', () => {
  assert.ok(LIMITS.userRequests >= 1000);
  assert.ok(LIMITS.guestRequests >= LIMITS.userRequests);
  assert.ok(LIMITS.loginFailuresPerEmail <= 20); // brute-force protection kept
});
