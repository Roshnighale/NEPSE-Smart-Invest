/*
 * Generates SAMPLE (fictional) daily price CSV files for the sample companies.
 *
 *   npm run generate:sample
 *
 * Output: src/seed/market/sample/<SYMBOL>.csv
 * The output is deterministic (same seed -> same numbers), so the files can be
 * committed and every developer gets identical data.
 *
 * How prices are generated (a simple random-walk model, for learning only):
 *  - Trading days are Sunday–Thursday (Nepali public holidays are not removed).
 *  - Daily return = long-term drift + a short "regime" trend + random noise,
 *    with a gentle pull back towards the long-term trend line.
 *  - The regime changes every ~40–80 days so charts show up-trends, down-trends and ranges.
 *  - Daily moves are capped inside NEPSE's ±10% circuit.
 *  - The whole series is scaled so it ends at the company's `endPrice`.
 *
 * THESE ARE NOT REAL NEPSE PRICES.
 */
const fs = require('fs');
const path = require('path');
const { sampleCompanies } = require('../seed/market/companies');

const START = '2024-11-24'; // a Sunday
const END = '2026-11-26'; // a Thursday
const OUT_DIR = path.join(__dirname, '..', 'seed', 'market', 'sample');

/** Small deterministic pseudo-random generator (mulberry32). */
function createRandom(seedText) {
  let seed = 0;
  for (const ch of seedText) seed = (Math.imul(31, seed) + ch.charCodeAt(0)) | 0;
  return function random() {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal random number (Box–Muller). */
function normal(random) {
  const u = Math.max(random(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random());
}

function tradingDays(start, end) {
  const days = [];
  for (let d = new Date(`${start}T00:00:00Z`); d <= new Date(`${end}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
    const weekday = d.getUTCDay(); // 0 = Sunday … 4 = Thursday
    if (weekday <= 4) days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

const round1 = (n) => Math.round(n * 10) / 10;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

function generateSeries(company, days) {
  const random = createRandom(company.symbol);
  const { drift, volatility, avgVolume, endPrice } = company.generator;

  // 1. Raw closing prices from a random walk with changing trend regimes
  const raw = [];
  let price = 100;
  let regimeDaysLeft = 0;
  let regimeTrend = 0;
  for (let i = 0; i < days.length; i += 1) {
    if (regimeDaysLeft <= 0) {
      regimeDaysLeft = 40 + Math.floor(random() * 40);
      regimeTrend = (random() - 0.5) * 0.3 * volatility;
    }
    regimeDaysLeft -= 1;
    // Gentle pull back towards the long-term trend line keeps the series realistic.
    const trendLine = Math.log(100) + (drift / 240) * i;
    const meanReversion = -0.02 * (Math.log(price) - trendLine);
    const dailyReturn = clamp(drift / 240 + regimeTrend + meanReversion + volatility * normal(random), -0.095, 0.095);
    const prev = price;
    price = prev * (1 + dailyReturn);

    const open = prev * (1 + clamp(normal(random) * volatility * 0.3, -0.04, 0.04));
    const high = Math.min(Math.max(open, price) * (1 + Math.abs(normal(random)) * volatility * 0.5), prev * 1.1);
    const low = Math.max(Math.min(open, price) * (1 - Math.abs(normal(random)) * volatility * 0.5), prev * 0.9);
    const volume = Math.round(avgVolume * Math.exp(normal(random) * 0.45) * (1 + Math.abs(dailyReturn) / volatility / 3));
    raw.push({ date: days[i], open, high, low, close: price, volume });
  }

  // 2. Scale everything so the series ends at endPrice, then round to 0.1
  const factor = endPrice / raw[raw.length - 1].close;
  return raw.map((r) => {
    const open = round1(r.open * factor);
    const close = round1(r.close * factor);
    const high = Math.max(round1(r.high * factor), open, close);
    const low = Math.min(round1(r.low * factor), open, close);
    return { ...r, open, high, low, close };
  });
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const days = tradingDays(START, END);
  for (const company of sampleCompanies) {
    const rows = generateSeries(company, days);
    const csv = ['Date,Open,High,Low,Close,Volume', ...rows.map((r) => `${r.date},${r.open},${r.high},${r.low},${r.close},${r.volume}`)].join('\n');
    fs.writeFileSync(path.join(OUT_DIR, `${company.symbol}.csv`), `${csv}\n`);
    console.log(`${company.symbol}: ${rows.length} days, ${rows[0].close} -> ${rows[rows.length - 1].close}`);
  }
}

if (require.main === module) main();

module.exports = { generateSeries, tradingDays, START, END };
