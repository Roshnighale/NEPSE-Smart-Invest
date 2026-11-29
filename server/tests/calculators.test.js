/*
 * Calculator API tests (no database needed for the maths, but the app is shared).
 */
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
process.env.NODE_ENV = 'test';
const app = require('../src/app');
const { sellProceeds } = require('../src/utils/fees');

describe('POST /api/calculators/profit-loss', () => {
  test('reproduces the lesson example: buy 100 @ 400, sell @ 460 within a year', async () => {
    const res = await request(app).post('/api/calculators/profit-loss').send({ quantity: 100, buyPrice: 400, sellPrice: 460, holdingDays: 240 });
    assert.equal(res.status, 200);
    const r = res.body.result;
    assert.equal(r.buy.total, 40150);
    assert.equal(r.sell.cgt, 423.94);
    assert.equal(r.netProfit, 5228.56);
    assert.equal(r.grossChange, 6000);
    assert.equal(r.returnPct, 13.02);
  });

  test('break-even price is the lowest price that does not lose money', async () => {
    const res = await request(app).post('/api/calculators/profit-loss').send({ quantity: 100, buyPrice: 400, sellPrice: 400 });
    const { breakEvenPrice, buy } = res.body.result;
    assert.ok(breakEvenPrice > 400); // fees must be recovered
    assert.ok(sellProceeds(100, breakEvenPrice, buy.total, 0).total >= buy.total);
    assert.ok(sellProceeds(100, breakEvenPrice - 0.1, buy.total, 0).total < buy.total);
  });

  test('validates input', async () => {
    const post = (b) => request(app).post('/api/calculators/profit-loss').send(b);
    assert.equal((await post({ quantity: 0, buyPrice: 400, sellPrice: 460 })).status, 400);
    assert.equal((await post({ quantity: 10, buyPrice: -1, sellPrice: 460 })).status, 400);
    assert.equal((await post({ quantity: 10, buyPrice: 400 })).status, 400);
    assert.equal((await post({ quantity: 1.5, buyPrice: 400, sellPrice: 460 })).status, 400);
  });
});

describe('POST /api/calculators/fees', () => {
  test('buy side', async () => {
    const res = await request(app).post('/api/calculators/fees').send({ side: 'BUY', quantity: 10, price: 500 });
    assert.equal(res.body.result.total, 5018.75);
  });
  test('sell side with a known purchase cost and long holding (5% tax)', async () => {
    const res = await request(app).post('/api/calculators/fees').send({ side: 'SELL', quantity: 100, price: 460, buyCostTotal: 40150, holdingDays: 400 });
    assert.equal(res.body.result.cgtRate, 0.05);
    assert.equal(res.body.result.cgt, 282.63);
  });
  test('rejects an unknown side', async () => {
    assert.equal((await request(app).post('/api/calculators/fees').send({ side: 'HOLD', quantity: 1, price: 1 })).status, 400);
  });
});

describe('POST /api/calculators/affordable', () => {
  test('NPR 1,00,000 at NPR 500 buys 199 shares (fees included)', async () => {
    const res = await request(app).post('/api/calculators/affordable').send({ amount: 100000, price: 500 });
    assert.equal(res.body.result.quantity, 199);
    assert.ok(res.body.result.cost.total <= 100000);
    assert.equal(res.body.result.leftover, Math.round((100000 - res.body.result.cost.total) * 100) / 100);
  });
  test('too little money buys nothing', async () => {
    const res = await request(app).post('/api/calculators/affordable').send({ amount: 100, price: 500 });
    assert.equal(res.body.result.quantity, 0);
    assert.equal(res.body.result.cost, null);
    assert.equal(res.body.result.leftover, 100);
  });
});
