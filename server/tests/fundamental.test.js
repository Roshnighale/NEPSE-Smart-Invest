/*
 * Tests for the fundamental-analysis API and the ratios added to /compare.
 */
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestDB, clearTestDB, stopTestDB } = require('./setup');
const request = require('supertest');
const app = require('../src/app');
const seedMarket = require('../src/seed/seedMarket');
const { median, growthPct } = require('../src/services/fundamentalService');

before(async () => {
  await startTestDB();
  await clearTestDB();
  await seedMarket({ log: () => {} });
});
after(stopTestDB);

describe('helpers', () => {
  test('median ignores missing values', () => {
    assert.equal(median([3, null, 1, 2]), 2);
    assert.equal(median([4, 1, 3, 2]), 2.5);
    assert.equal(median([null, undefined]), null);
  });
  test('growth is only calculated from a positive base', () => {
    assert.equal(growthPct(50, 40), 25);
    assert.equal(growthPct(5, -2), null);
    assert.equal(growthPct(null, 10), null);
  });
});

describe('GET /api/analysis/fundamental/:symbol', () => {
  test('ECBL reproduces the lesson numbers exactly', async () => {
    const res = await request(app).get('/api/analysis/fundamental/ECBL');
    assert.equal(res.status, 200);
    const r = res.body.ratios;
    assert.equal(res.body.latestFiscalYear, '2081/82');
    assert.equal(res.body.price.close, 500);
    assert.equal(r.eps.value, 25);
    assert.equal(r.pe.value, 20);
    assert.equal(r.roe.value, 12.5);
    assert.equal(r.roa.value, 1);
    assert.equal(r.bvps.value, 200);
    assert.equal(r.pb.value, 2.5);
    assert.equal(r.dividendPerShare.value, 15);
    assert.equal(r.dividendYield.value, 3);
    assert.equal(r.payoutRatio.value, 60);
    assert.ok(res.body.notes.pe.includes('NPR 20.00'));
  });

  test('earlier years show price-based ratios as "latest year only" and growth is calculated', async () => {
    const res = await request(app).get('/api/analysis/fundamental/ECBL');
    const older = res.body.years[1];
    assert.equal(older.fiscalYear, '2080/81');
    assert.equal(older.ratios.eps.value, 22.5); // 45 crore / 2 crore
    assert.equal(older.ratios.pe.status, 'not_applicable');
    assert.equal(res.body.growth.epsPct, 11.1); // 22.5 -> 25
    assert.equal(res.body.growth.netProfitPct, 11.1);
  });

  test('missing total assets (KTCL) -> ROA not available, others calculated', async () => {
    const res = await request(app).get('/api/analysis/fundamental/KTCL');
    assert.equal(res.body.ratios.roa.status, 'missing');
    assert.match(res.body.ratios.roa.reason, /total assets/);
    assert.equal(res.body.ratios.eps.status, 'ok');
    assert.equal(res.body.notes.roa, undefined);
  });

  test('loss-making company (SHPL) -> negative EPS, P/E not meaningful', async () => {
    const res = await request(app).get('/api/analysis/fundamental/SHPL');
    assert.ok(res.body.ratios.eps.value < 0);
    assert.equal(res.body.ratios.pe.status, 'not_meaningful');
    assert.match(res.body.notes.eps, /loss/);
  });

  test('missing dividend (BFCL) -> dividend yield not available', async () => {
    const res = await request(app).get('/api/analysis/fundamental/BFCL');
    assert.equal(res.body.ratios.dividendYield.status, 'missing');
  });

  test('sector peers are used when available (HHL vs SHPL in Hydropower)', async () => {
    const res = await request(app).get('/api/analysis/fundamental/HHL');
    assert.deepEqual(res.body.peers.map((p) => p.symbol), ['SHPL']);
    assert.equal(res.body.benchmarks.roe.basis, 'sector');
    // SHPL has a loss, so there is no sector P/E -> fall back to the whole dataset
    assert.equal(res.body.benchmarks.pe.basis, 'dataset');
    assert.match(res.body.notes.pe, /all \d+ other companies/);
  });

  test('companies without sector peers fall back to dataset medians', async () => {
    const res = await request(app).get('/api/analysis/fundamental/ECBL');
    assert.equal(res.body.peers.length, 0); // real bank profiles have no financials
    assert.equal(res.body.benchmarks.pe.basis, 'dataset');
    assert.equal(res.body.benchmarks.pe.count, 10); // 11 others, minus SHPL (loss)
  });

  test('404 unknown or hidden company, 422 when a listed company has no financial figures', async () => {
    assert.equal((await request(app).get('/api/analysis/fundamental/NOPE')).status, 404);
    assert.equal((await request(app).get('/api/analysis/fundamental/NABIL')).status, 404); // hidden: no prices

    // Give NABIL prices (so it is listed) but no financial figures -> 422
    const { importPrices } = require('../src/services/priceImportService');
    const PriceHistory = require('../src/models/PriceHistory');
    const Company = require('../src/models/Company');
    await importPrices({ symbol: 'NABIL', csvText: 'Date,Open,High,Low,Close,Volume\n2026-11-02,500,510,495,505,1000\n', dataset: { key: 'real-prices-test', name: 'Test', source: 'Unit test', isSample: false } });
    try {
      const res = await request(app).get('/api/analysis/fundamental/NABIL');
      assert.equal(res.status, 422);
      assert.match(res.body.message, /No financial figures/);
    } finally {
      await PriceHistory.deleteMany({ company: (await Company.findOne({ symbol: 'NABIL' }))._id });
    }
  });
});

describe('Ratios on the comparison API', () => {
  test('compare includes latest ratios with statuses', async () => {
    const res = await request(app).get('/api/companies/compare?symbols=ECBL,SHPL');
    const [ecbl, shpl] = res.body.companies;
    assert.equal(ecbl.latestRatios.pe.value, 20);
    assert.equal(shpl.latestRatios.pe.status, 'not_meaningful');
  });
});
