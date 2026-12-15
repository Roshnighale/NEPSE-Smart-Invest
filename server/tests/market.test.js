/*
 * Tests for the CSV importer, company explorer, price history, comparison,
 * market summary and company search.
 */
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestDB, clearTestDB, stopTestDB } = require('./setup');
const request = require('supertest');
const app = require('../src/app');
const seedMarket = require('../src/seed/seedMarket');
const Company = require('../src/models/Company');
const PriceHistory = require('../src/models/PriceHistory');
const Dataset = require('../src/models/Dataset');
const { parsePriceCsv, importPrices } = require('../src/services/priceImportService');

before(async () => {
  await startTestDB();
  await clearTestDB();
  await seedMarket({ log: () => {} });
});
after(stopTestDB);

describe('CSV parser', () => {
  test('reads standard columns, thousands separators and sorts by date', () => {
    const csv = 'Date,Open,High,Low,Close,Volume\n2025-01-02,"1,010",1020,1000,1015,"12,500"\n2025-01-01,1000,1012,995,1005,9000\n';
    const { rows, errors } = parsePriceCsv(csv);
    assert.equal(errors.length, 0);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].close, 1005); // sorted oldest first
    assert.equal(rows[1].open, 1010);
    assert.equal(rows[1].volume, 12500);
  });

  test('accepts alternative header names (LTP, Qty, Business Date)', () => {
    const csv = 'Business Date,Open Price,High Price,Low Price,LTP,Qty\n2025/03/05,200,210,195,205,1000\n';
    const { rows, errors } = parsePriceCsv(csv);
    assert.equal(errors.length, 0);
    assert.equal(rows[0].close, 205);
  });

  test('reports missing columns', () => {
    const { rows, errors } = parsePriceCsv('Date,Open,Close\n2025-01-01,1,2\n');
    assert.equal(rows.length, 0);
    assert.match(errors[0].message, /Missing column/);
  });

  test('skips invalid rows with line numbers and keeps valid ones', () => {
    const csv = [
      'Date,Open,High,Low,Close,Volume',
      '2025-01-01,100,110,95,105,500', // ok (line 2)
      '01-02-2025,100,110,95,105,500', // bad date format (line 3)
      '2025-01-03,100,90,95,105,500', // high below low/close (line 4)
      '2025-01-04,abc,110,95,105,500', // not a number (line 5)
      '2025-01-01,100,110,95,105,500', // duplicate date (line 6)
      '2025-02-30,100,110,95,105,500', // impossible date (line 7)
    ].join('\n');
    const { rows, errors } = parsePriceCsv(csv);
    assert.equal(rows.length, 1);
    assert.deepEqual(errors.map((e) => e.line), [3, 4, 5, 6, 7]);
  });
});

describe('Importer', () => {
  test('imports for an existing company, then updates instead of duplicating', async () => {
    const csv = 'Date,Open,High,Low,Close,Volume\n2026-11-01,500,510,495,505,1000\n2026-11-02,505,515,500,512,1200\n';
    const dataset = { key: 'real-prices-test', name: 'Test real data', source: 'Unit test', isSample: false };

    const first = await importPrices({ symbol: 'NABIL', csvText: csv, dataset });
    assert.equal(first.inserted, 2);

    const second = await importPrices({ symbol: 'nabil', csvText: csv.replace('512', '513'), dataset });
    assert.equal(second.inserted, 0);
    assert.equal(second.updated, 1);

    const nabil = await Company.findOne({ symbol: 'NABIL' });
    assert.equal(await PriceHistory.countDocuments({ company: nabil._id }), 2);

    const ds = await Dataset.findOne({ key: 'real-prices-test' });
    assert.equal(ds.isSample, false);
    assert.equal(ds.coverageTo.toISOString().slice(0, 10), '2026-11-02');

    // A company becomes visible as soon as it has prices…
    assert.equal((await request(app).get('/api/companies/NABIL')).status, 200);
    assert.ok((await request(app).get('/api/companies?q=nabil')).body.companies.some((c) => c.symbol === 'NABIL'));

    // …and is hidden again without them (profile page, list, search, compare).
    await PriceHistory.deleteMany({ company: nabil._id });
    assert.equal((await request(app).get('/api/companies/NABIL')).status, 404);
    assert.equal((await request(app).get('/api/companies?q=nabil')).body.count, 0);
    assert.equal((await request(app).get('/api/search?q=nabil')).body.companies.length, 0);
    assert.equal((await request(app).get('/api/companies/compare?symbols=ECBL,NABIL')).status, 404);
  });

  test('refuses unknown companies', async () => {
    await assert.rejects(importPrices({ symbol: 'NOPE', csvText: 'x', dataset: { key: 'k', name: 'n', source: 's' } }), /not found/);
  });
});

describe('GET /api/companies', () => {
  test('lists only companies that have price data (profiles without prices are hidden)', async () => {
    const res = await request(app).get('/api/companies');
    assert.equal(res.status, 200);
    const ecbl = res.body.companies.find((c) => c.symbol === 'ECBL');
    assert.equal(ecbl.isSample, true);
    assert.equal(ecbl.quote.close, 500);
    assert.equal(typeof ecbl.quote.changePct, 'number');

    assert.equal(res.body.companies.find((c) => c.symbol === 'NABIL'), undefined); // real profile, no prices
    assert.ok(res.body.companies.every((c) => c.hasPrices && c.quote));
    assert.equal(res.body.count, 12);

    assert.ok(res.body.datasets.some((d) => d.isSample));
  });

  test('filters by search text and sector', async () => {
    const bySymbol = await request(app).get('/api/companies?q=hh');
    assert.deepEqual(bySymbol.body.companies.map((c) => c.symbol), ['HHL']);

    const byName = await request(app).get('/api/companies?q=himal');
    assert.ok(byName.body.companies.some((c) => c.symbol === 'HHL'));

    const hydro = await request(app).get('/api/companies?sector=Hydropower');
    assert.ok(hydro.body.companies.every((c) => c.sector === 'Hydropower'));
    assert.equal((await request(app).get('/api/companies?sector=Bananas')).status, 400);
  });

  test('lists sectors with counts', async () => {
    const res = await request(app).get('/api/companies/sectors');
    const hydro = res.body.sectors.find((s) => s.name === 'Hydropower');
    assert.equal(hydro.count, 2); // HHL, SHPL — UPPER and CHCL have no prices, so they are not counted
  });
});

describe('GET /api/companies/:symbol', () => {
  test('returns profile, stats, financials and dataset labels', async () => {
    const res = await request(app).get('/api/companies/ecbl');
    assert.equal(res.status, 200);
    assert.equal(res.body.company.name, 'Everest Commercial Bank Ltd.');
    assert.ok(res.body.stats.high52 >= res.body.stats.low52);
    assert.equal(res.body.stats.lastDate.slice(0, 10), '2026-11-26');
    assert.equal(res.body.financials[0].fiscalYear, '2081/82'); // newest first
    assert.equal(res.body.financials[0].netProfit, 500000000);
    assert.ok(res.body.datasets.every((d) => d.isSample));
  });

  test('a company without price data is not shown (404)', async () => {
    const res = await request(app).get('/api/companies/UPPER');
    assert.equal(res.status, 404);
  });

  test('404 and 400 for bad symbols', async () => {
    assert.equal((await request(app).get('/api/companies/NOPE')).status, 404);
    assert.equal((await request(app).get('/api/companies/BAD$')).status, 400);
  });
});

describe('GET /api/companies/:symbol/prices', () => {
  test('returns ranges measured back from the last stored day', async () => {
    const m1 = await request(app).get('/api/companies/HHL/prices?range=1M');
    const y1 = await request(app).get('/api/companies/HHL/prices?range=1Y');
    const all = await request(app).get('/api/companies/HHL/prices?range=ALL');
    assert.ok(m1.body.count >= 18 && m1.body.count <= 25);
    assert.ok(y1.body.count > 250 && y1.body.count < 270);
    assert.equal(all.body.count, 525);
    assert.ok(new Date(all.body.prices[0].date) < new Date(all.body.prices[1].date)); // oldest first
  });

  test('rejects unknown ranges', async () => {
    assert.equal((await request(app).get('/api/companies/HHL/prices?range=5Y')).status, 400);
  });
});

describe('GET /api/companies/compare', () => {
  test('compares 2–4 companies with series', async () => {
    const res = await request(app).get('/api/companies/compare?symbols=ECBL,HHL,KTCL');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.companies.map((c) => c.symbol), ['ECBL', 'HHL', 'KTCL']);
    assert.ok(res.body.companies[0].series.length > 250);
    assert.equal(res.body.companies[0].latestFinancials.fiscalYear, '2081/82');
  });

  test('validates the number of companies and unknown symbols', async () => {
    assert.equal((await request(app).get('/api/companies/compare?symbols=ECBL')).status, 400);
    assert.equal((await request(app).get('/api/companies/compare?symbols=A1,B2,C3,D4,E5')).status, 400);
    assert.equal((await request(app).get('/api/companies/compare?symbols=ECBL,NOPE')).status, 404);
  });
});

describe('CSV dates (QA fix M3)', () => {
  test('rejects future dates and dates before NEPSE started', () => {
    const now = new Date(Date.UTC(2026, 11, 15));
    const csv = 'Date,Open,High,Low,Close,Volume\n2026-12-15,1,2,1,2,5\n2026-12-20,1,2,1,2,5\n2062-08-01,1,2,1,2,5\n1990-05-01,1,2,1,2,5\n';
    const { rows, errors } = parsePriceCsv(csv, { now });
    assert.equal(rows.length, 1); // only today is accepted
    assert.equal(errors.length, 3);
    assert.match(errors[0].message, /in the future/);
    assert.match(errors[1].message, /Nepali \(BS\)/);
    assert.match(errors[2].message, /before NEPSE started/);
    assert.equal(errors[0].line, 3);
  });
});

describe('GET /api/market/summary', () => {
  test('summarises the latest day in the dataset', async () => {
    const res = await request(app).get('/api/market/summary');
    assert.equal(res.status, 200);
    assert.equal(res.body.available, true);
    assert.equal(res.body.date.slice(0, 10), '2026-11-26');
    assert.equal(res.body.companiesTraded, 12);
    assert.equal(res.body.advancing + res.body.declining + res.body.unchanged, 12);
    for (let i = 1; i < res.body.topGainers.length; i += 1) {
      assert.ok(res.body.topGainers[i - 1].changePct >= res.body.topGainers[i].changePct);
    }
    assert.ok(res.body.datasets[0].isSample);
  });

  test('one company with a later last day does not take over the summary (QA fix M4)', async () => {
    const csv = 'Date,Open,High,Low,Close,Volume\n2026-11-30,500,510,495,505,1000\n2026-12-01,505,515,500,512,1200\n';
    await importPrices({ symbol: 'NABIL', csvText: csv, dataset: { key: 'real-prices-qa', name: 'QA real data', source: 'QA test', isSample: false } });
    try {
      const res = await request(app).get('/api/market/summary');
      assert.equal(res.body.date.slice(0, 10), '2026-11-26'); // the day most companies share
      assert.equal(res.body.companiesTraded, 12);
      assert.equal(res.body.companiesOnOtherDays, 1);
    } finally {
      const nabil = await Company.findOne({ symbol: 'NABIL' });
      await PriceHistory.deleteMany({ company: nabil._id });
    }
  });
});

describe('Company search', () => {
  test('site search includes companies', async () => {
    const res = await request(app).get('/api/search?q=hydro');
    const symbols = res.body.companies.map((c) => c.symbol);
    assert.ok(symbols.includes('HHL'));
    assert.ok(!symbols.includes('UPPER')); // real profile without prices is hidden
  });
});
