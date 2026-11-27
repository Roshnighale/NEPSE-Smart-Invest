/*
 * Unit tests for fundamental ratios.
 * The main case is the lesson example bank, "Everest Commercial Bank":
 * profit 50 crore, equity 400 crore, assets 5,000 crore, 2 crore shares,
 * price NPR 500, 15% cash dividend.
 */
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const r = require('../src/utils/ratios');

const CRORE = 1e7;
const bank = {
  netProfit: 50 * CRORE,
  totalEquity: 400 * CRORE,
  totalAssets: 5000 * CRORE,
  sharesOutstanding: 2 * CRORE,
  cashDividendPct: 15,
};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

describe('Lesson example bank (all lessons must agree)', () => {
  const all = r.allRatios(bank, 500);
  test('EPS = 25', () => close(all.eps.value, 25));
  test('P/E = 20', () => close(all.pe.value, 20));
  test('ROE = 12.5%', () => close(all.roe.value, 12.5));
  test('ROA = 1%', () => close(all.roa.value, 1));
  test('ROE = ROA × equity multiplier (1% × 12.5)', () => close(all.roe.value, all.roa.value * (bank.totalAssets / bank.totalEquity)));
  test('BVPS = 200 and P/B = 2.5', () => {
    close(all.bvps.value, 200);
    close(all.pb.value, 2.5);
  });
  test('15% dividend = NPR 15 per share, yield 3%, payout 60%', () => {
    close(all.dividendPerShare.value, 15);
    close(all.dividendYield.value, 3);
    close(all.payoutRatio.value, 60);
  });
  test('every ratio has status ok', () => {
    assert.ok(Object.values(all).every((x) => x.status === 'ok'));
  });
});

describe('Other lesson numbers', () => {
  test('EPS after a 10% bonus falls to 22.73 (dilution)', () => {
    close(Math.round(r.eps({ netProfit: 50 * CRORE, sharesOutstanding: 2.2 * CRORE }).value * 100) / 100, 22.73);
  });
  test('P/E lesson comparison: Bank B price 400, EPS 32 -> 12.5', () => {
    close(r.pe({ price: 400, eps: 32 }).value, 12.5);
  });
});

describe('Missing data is explained, never guessed', () => {
  test('missing total assets -> ROA not available, other ratios still work', () => {
    const all = r.allRatios({ ...bank, totalAssets: null }, 500);
    assert.equal(all.roa.status, 'missing');
    assert.deepEqual(all.roa.missing, ['totalAssets']);
    assert.match(all.roa.reason, /total assets is missing/);
    assert.equal(all.roe.status, 'ok');
  });

  test('missing price -> P/E, P/B and yield not available', () => {
    const all = r.allRatios(bank, null);
    for (const key of ['pe', 'pb', 'dividendYield']) assert.equal(all[key].status, 'missing');
    assert.equal(all.eps.status, 'ok');
  });

  test('missing dividend -> yield and payout not available', () => {
    const all = r.allRatios({ ...bank, cashDividendPct: null }, 500);
    assert.equal(all.dividendYield.status, 'missing');
    assert.equal(all.payoutRatio.status, 'missing');
  });

  test('several missing inputs are all listed', () => {
    const res = r.roe({ netProfit: undefined, totalEquity: null });
    assert.deepEqual(res.missing, ['netProfit', 'totalEquity']);
    assert.match(res.reason, /net profit and shareholders’ equity are missing/);
  });
});

describe('Not meaningful cases', () => {
  test('loss-making company: EPS negative, P/E and payout not meaningful', () => {
    const all = r.allRatios({ ...bank, netProfit: -2 * CRORE, cashDividendPct: 0 }, 255);
    assert.ok(all.eps.value < 0);
    assert.equal(all.pe.status, 'not_meaningful');
    assert.match(all.pe.reason, /loss/);
    assert.equal(all.payoutRatio.status, 'not_meaningful');
    assert.ok(all.roe.value < 0); // a negative ROE is still meaningful
  });

  test('zero dividend gives a 0% yield (not "missing")', () => {
    const res = r.dividendYield({ cashDividendPct: 0, price: 500 });
    assert.equal(res.status, 'ok');
    assert.equal(res.value, 0);
  });

  test('zero or negative denominators are not meaningful', () => {
    assert.equal(r.eps({ netProfit: 10, sharesOutstanding: 0 }).status, 'not_meaningful');
    assert.equal(r.roe({ netProfit: 10, totalEquity: -5 }).status, 'not_meaningful');
    assert.equal(r.pb({ price: 100, bvps: 0 }).status, 'not_meaningful');
  });
});
