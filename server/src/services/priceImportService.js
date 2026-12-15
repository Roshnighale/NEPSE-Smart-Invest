/*
 * Imports historical daily prices (OHLCV) from CSV text.
 *
 * Used by:  npm run import:prices  (command line)  and the seed script.
 * Phase 11 will reuse it for the admin "upload CSV" feature.
 *
 * Expected columns (header names are flexible, case-insensitive):
 *   Date (YYYY-MM-DD) | Open | High | Low | Close (or LTP) | Volume (or Qty)
 * Numbers may contain thousands separators, e.g. "1,234.5".
 */
const { parse } = require('csv-parse/sync');
const Company = require('../models/Company');
const Dataset = require('../models/Dataset');
const PriceHistory = require('../models/PriceHistory');

const COLUMN_ALIASES = {
  date: ['date', 'business date', 'businessdate', 'trade date', 'tradedate', 'trading date'],
  open: ['open', 'open price', 'opening price'],
  high: ['high', 'high price', 'max price', 'max'],
  low: ['low', 'low price', 'min price', 'min'],
  close: ['close', 'close price', 'closing price', 'ltp', 'last traded price'],
  volume: ['volume', 'vol', 'qty', 'quantity', 'traded quantity', 'total traded quantity', 'traded shares'],
};

const MAX_ROWS = 20000;

function toNumber(value) {
  if (value === undefined || value === null) return NaN;
  const cleaned = String(value).replace(/,/g, '').trim();
  return cleaned === '' ? NaN : Number(cleaned);
}

/** Accepts YYYY-MM-DD or YYYY/MM/DD (AD dates). Returns a UTC Date or null. */
function toDate(value) {
  const match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(String(value || '').trim());
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  // Reject impossible dates such as 2025-02-30
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return date;
}

/**
 * Parse and validate CSV text.
 * @returns {{ rows: Array, errors: Array<{line:number, message:string}> }}
 */
// Oldest date accepted: NEPSE started trading in 1994.
const EARLIEST_DATE = Date.UTC(1993, 0, 1);

function parsePriceCsv(csvText, { now = new Date() } = {}) {
  // Latest date accepted: today (+1 day so Nepal time, UTC+5:45, is never rejected).
  const latestDate = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  let records;
  try {
    records = parse(String(csvText).replace(/^﻿/, ''), { skip_empty_lines: true, trim: true, relax_column_count: true });
  } catch (err) {
    return { rows: [], errors: [{ line: 0, message: `Could not read CSV: ${err.message}` }] };
  }
  if (records.length < 2) return { rows: [], errors: [{ line: 0, message: 'The file needs a header row and at least one data row' }] };
  if (records.length - 1 > MAX_ROWS) return { rows: [], errors: [{ line: 0, message: `Too many rows (maximum ${MAX_ROWS})` }] };

  // Work out which column is which from the header row.
  const header = records[0].map((h) => String(h).toLowerCase().replace(/\s+/g, ' ').trim());
  const index = {};
  for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
    index[field] = header.findIndex((h) => aliases.includes(h));
  }
  const missing = Object.keys(index).filter((f) => index[f] === -1);
  if (missing.length) {
    return { rows: [], errors: [{ line: 1, message: `Missing column(s): ${missing.join(', ')}. Found: ${records[0].join(', ')}` }] };
  }

  const rows = [];
  const errors = [];
  const seenDates = new Set();

  records.slice(1).forEach((record, i) => {
    const line = i + 2; // +1 for header, +1 because lines start at 1
    const date = toDate(record[index.date]);
    const values = ['open', 'high', 'low', 'close', 'volume'].map((f) => toNumber(record[index[f]]));
    const [open, high, low, close, volume] = values;

    if (!date) return errors.push({ line, message: `Invalid date "${record[index.date]}" (use YYYY-MM-DD)` });
    if (date.getTime() > latestDate) {
      return errors.push({ line, message: `Date ${record[index.date]} is in the future. Use English (AD) dates, not Nepali (BS) dates` });
    }
    if (date.getTime() < EARLIEST_DATE) return errors.push({ line, message: `Date ${record[index.date]} is before NEPSE started trading (1994)` });
    if (values.some((v) => !Number.isFinite(v))) return errors.push({ line, message: 'Open, high, low, close and volume must be numbers' });
    if ([open, high, low, close].some((v) => v <= 0) || volume < 0) return errors.push({ line, message: 'Prices must be greater than 0 and volume cannot be negative' });
    if (high < Math.max(open, close, low) || low > Math.min(open, close, high)) {
      return errors.push({ line, message: 'High must be the highest and low the lowest price of the day' });
    }
    const key = date.toISOString().slice(0, 10);
    if (seenDates.has(key)) return errors.push({ line, message: `Duplicate date ${key}` });
    seenDates.add(key);

    rows.push({ date, open, high, low, close, volume: Math.round(volume) });
    return undefined;
  });

  rows.sort((a, b) => a.date - b.date);
  return { rows, errors };
}

/** Create or update the dataset record that describes where prices came from. */
async function upsertDataset({ key, name, source, isSample = false, notes = '' }) {
  return Dataset.findOneAndUpdate(
    { key },
    { $set: { name, source, isSample, notes, type: 'prices', lastUpdated: new Date() } },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
  );
}

/** Recalculate the first and last date covered by a dataset. */
async function refreshDatasetCoverage(datasetId) {
  const [range] = await PriceHistory.aggregate([
    { $match: { dataset: datasetId } },
    { $group: { _id: null, from: { $min: '$date' }, to: { $max: '$date' } } },
  ]);
  await Dataset.updateOne({ _id: datasetId }, { coverageFrom: range?.from || null, coverageTo: range?.to || null, lastUpdated: new Date() });
}

/**
 * Import prices for one company.
 * Existing days are updated, new days are added (safe to run again).
 */
async function importPrices({ symbol, csvText, dataset }) {
  const company = await Company.findOne({ symbol: String(symbol).toUpperCase() });
  if (!company) throw new Error(`Company "${symbol}" not found. Add the company first.`);

  const { rows, errors } = parsePriceCsv(csvText);
  if (rows.length === 0) return { symbol: company.symbol, inserted: 0, updated: 0, errors };

  const datasetDoc = await upsertDataset(dataset);

  const result = await PriceHistory.bulkWrite(
    rows.map((row) => ({
      updateOne: {
        filter: { company: company._id, date: row.date },
        update: { $set: { ...row, dataset: datasetDoc._id } },
        upsert: true,
      },
    })),
    { ordered: false },
  );

  await refreshDatasetCoverage(datasetDoc._id);

  return { symbol: company.symbol, inserted: result.upsertedCount, updated: result.modifiedCount, errors };
}

module.exports = { parsePriceCsv, importPrices, upsertDataset, refreshDatasetCoverage, toDate };
