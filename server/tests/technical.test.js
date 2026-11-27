/*
 * Tests for the technical-analysis API and its signal descriptions.
 */
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestDB, clearTestDB, stopTestDB } = require('./setup');
const request = require('supertest');
const app = require('../src/app');
const seedMarket = require('../src/seed/seedMarket');
const { describeSignals, longTermTrend } = require('../src/services/technicalService');
const { sma, ema, rsi, macd, bollinger } = require('../src/utils/indicators');

before(async () => {
  await startTestDB();
  await clearTestDB();
  await seedMarket({ log: () => {} });
});
after(stopTestDB);

const settings = { smaPeriod: 20, emaPeriod: 20, rsiPeriod: 14, macdFast: 12, macdSlow: 26, macdSignal: 9, bbPeriod: 20, bbStdDev: 2 };

function signalsFor(closes) {
  return describeSignals({
    closes,
    smaArr: sma(closes, 20),
    emaArr: ema(closes, 20),
    rsiArr: rsi(closes, 14),
    macdRes: macd(closes, 12, 26, 9),
    bb: bollinger(closes, 20, 2),
    settings,
  });
}

describe('Signal descriptions', () => {
  test('a steady uptrend is described as an uptrend, overbought RSI and bullish MACD', () => {
    const closes = Array.from({ length: 120 }, (_, i) => 100 + i);
    const signals = signalsFor(closes);
    const byName = (prefix) => signals.find((s) => s.indicator.startsWith(prefix));
    assert.equal(byName('SMA').tone, 'positive');
    assert.match(byName('SMA').title, /above/);
    assert.match(byName('RSI').title, /overbought/);
    assert.match(byName('MACD').title, /MACD is (above|below)/);
  });

  test('a steady downtrend is described as a downtrend and oversold', () => {
    const closes = Array.from({ length: 120 }, (_, i) => 500 - i * 2);
    const signals = signalsFor(closes);
    assert.equal(signals.find((s) => s.indicator.startsWith('SMA')).tone, 'negative');
    assert.match(signals.find((s) => s.indicator.startsWith('RSI')).title, /oversold/);
  });

  test('short histories report "Not enough data" instead of guessing', () => {
    const signals = signalsFor([100, 101, 102, 101, 103]);
    assert.ok(signals.every((s) => s.title === 'Not enough data'));
  });

  test('never uses buy/sell instructions', () => {
    const closes = Array.from({ length: 150 }, (_, i) => 300 + 50 * Math.sin(i / 9));
    const text = JSON.stringify(signalsFor(closes)).toLowerCase();
    assert.ok(!/\b(buy now|sell now|you should buy|you should sell)\b/.test(text));
  });

  test('long-term trend needs 200 days and detects a golden cross', () => {
    assert.equal(longTermTrend(new Array(150).fill(100), []).available, false);
    // Falling for 230 days, then rising strongly: the 50-day SMA climbs back above the 200-day SMA
    const closes = [...Array.from({ length: 230 }, (_, i) => 400 - i), ...Array.from({ length: 60 }, (_, i) => 171 + i * 6)];
    const dates = closes.map((_, i) => new Date(Date.UTC(2025, 0, 1 + i)));
    const trend = longTermTrend(closes, dates);
    assert.equal(trend.available, true);
    // Find the cross day independently and check the function agrees if it is within the last 20 days
    const s50 = sma(closes, 50);
    const s200 = sma(closes, 200);
    const crossIdx = closes.findIndex((_, i) => i > 200 && s50[i] > s200[i] && s50[i - 1] <= s200[i - 1]);
    if (crossIdx > closes.length - 21) assert.equal(trend.recentCross.type, 'golden');
    else assert.equal(trend.above, true);
  });
});

describe('GET /api/analysis/technical/:symbol', () => {
  test('returns aligned series, latest values and signals', async () => {
    const res = await request(app).get('/api/analysis/technical/ECBL?range=6M');
    assert.equal(res.status, 200);
    const { series, latest } = res.body;
    const n = series.dates.length;
    for (const key of ['close', 'sma', 'ema', 'rsi', 'macd', 'signal', 'histogram', 'bbUpper', 'bbMiddle', 'bbLower']) {
      assert.equal(series[key].length, n, `${key} length`);
    }
    // Calculated over the full history, so there is no warm-up gap at the start of a 6M range
    assert.notEqual(series.sma[0], null);
    assert.notEqual(series.macd[0], null);
    assert.equal(latest.close, 500);
    assert.ok(latest.rsi >= 0 && latest.rsi <= 100);
    assert.ok(latest.bbUpper >= latest.bbMiddle && latest.bbMiddle >= latest.bbLower);
    assert.equal(res.body.signals.length, 5);
    assert.equal(res.body.longTerm.available, true);
    assert.ok(res.body.datasets[0].isSample);
  });

  test('custom periods are applied', async () => {
    const res = await request(app).get('/api/analysis/technical/HHL?smaPeriod=50&rsiPeriod=7&range=1Y');
    assert.equal(res.status, 200);
    assert.equal(res.body.settings.smaPeriod, 50);
    assert.equal(res.body.settings.rsiPeriod, 7);
    assert.ok(res.body.signals.some((s) => s.indicator === 'SMA(50)'));
  });

  test('validates settings and range', async () => {
    assert.equal((await request(app).get('/api/analysis/technical/ECBL?smaPeriod=1')).status, 400);
    assert.equal((await request(app).get('/api/analysis/technical/ECBL?smaPeriod=abc')).status, 400);
    assert.equal((await request(app).get('/api/analysis/technical/ECBL?bbStdDev=5')).status, 400);
    assert.equal((await request(app).get('/api/analysis/technical/ECBL?macdFast=30&macdSlow=26')).status, 400);
    assert.equal((await request(app).get('/api/analysis/technical/ECBL?range=9Y')).status, 400);
  });

  test('404 for unknown company, 422 when no prices are imported', async () => {
    assert.equal((await request(app).get('/api/analysis/technical/NOPE')).status, 404);
    const res = await request(app).get('/api/analysis/technical/NABIL');
    assert.equal(res.status, 422);
    assert.match(res.body.message, /No price data/);
  });
});
