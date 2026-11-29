/*
 * Unit tests for trading costs. The first block reproduces the worked example
 * in the "How to Buy and Sell Shares" lesson exactly.
 */
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const f = require('../src/utils/fees');

describe('Lesson example: buy 100 at NPR 400, sell 100 at NPR 460 within a year', () => {
  const buy = f.buyCost(100, 400);
  test('buy: commission 144, SEBON 6, total cost 40,150', () => {
    assert.equal(buy.amount, 40000);
    assert.equal(buy.brokerage, 144);
    assert.equal(buy.sebon, 6);
    assert.equal(buy.total, 40150);
  });

  const sell = f.sellProceeds(100, 460, buy.total, 240);
  test('sell: commission 165.60, SEBON 6.90, DP 25', () => {
    assert.equal(sell.amount, 46000);
    assert.equal(sell.brokerage, 165.6);
    assert.equal(sell.sebon, 6.9);
    assert.equal(sell.dp, 25);
  });
  test('profit before tax 5,652.50, CGT 7.5% = 423.94, net profit 5,228.56', () => {
    assert.equal(sell.profitBeforeTax, 5652.5);
    assert.equal(sell.cgtRate, 0.075);
    assert.equal(sell.cgt, 423.94);
    assert.equal(sell.realizedPL, 5228.56);
    assert.equal(sell.total, 45378.56); // cash received
  });
});

describe('Brokerage slabs', () => {
  test('one rate for the whole amount, chosen by slab', () => {
    assert.equal(f.brokerageRate(50000), 0.0036);
    assert.equal(f.brokerageRate(50000.01), 0.0033);
    assert.equal(f.brokerageRate(500000), 0.0033);
    assert.equal(f.brokerageRate(2000000), 0.0031);
    assert.equal(f.brokerageRate(10000000), 0.0027);
    assert.equal(f.brokerageRate(10000001), 0.0024);
  });
  test('minimum commission is NPR 10', () => {
    assert.equal(f.brokerage(1000), 10); // 0.36% would be 3.60
    assert.equal(f.brokerage(0), 0);
  });
});

describe('Capital-gains tax', () => {
  test('5% after more than 365 days', () => {
    const sell = f.sellProceeds(100, 460, 40150, 400);
    assert.equal(sell.cgtRate, 0.05);
    assert.equal(sell.cgt, 282.63); // 5% of 5,652.50 = 282.625
  });
  test('no tax on a loss; realized P/L is negative', () => {
    const sell = f.sellProceeds(100, 380, 40150, 30);
    assert.equal(sell.cgt, 0);
    assert.ok(sell.realizedPL < 0);
    assert.equal(sell.realizedPL, sell.profitBeforeTax);
  });
});

describe('Maximum affordable quantity', () => {
  test('includes fees', () => {
    // 1,00,000 cash at NPR 500: 200 shares cost 1,00,000 + fees -> only 199 fit
    const q = f.maxAffordableQuantity(100000, 500);
    assert.equal(q, 199);
    assert.ok(f.buyCost(q, 500).total <= 100000);
    assert.ok(f.buyCost(q + 1, 500).total > 100000);
  });
  test('zero when cash is too small or price invalid', () => {
    assert.equal(f.maxAffordableQuantity(5, 500), 0);
    assert.equal(f.maxAffordableQuantity(1000, 0), 0);
  });
  test('respects an upper limit', () => {
    assert.equal(f.maxAffordableQuantity(1e9, 10, undefined, 100000), 100000);
  });
});
