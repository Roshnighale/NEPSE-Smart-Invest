/*
 * Market-data calculations shared by the company and market controllers.
 * All "latest" values mean "latest day in the stored dataset" — never live prices.
 */
const PriceHistory = require('../models/PriceHistory');
const Dataset = require('../models/Dataset');

/**
 * Filter for companies shown to users: active AND with at least one stored
 * price. Companies without data (e.g. real NEPSE profiles whose prices have not
 * been imported yet) stay hidden until an administrator uploads their prices.
 */
async function visibleCompanyFilter(extra = {}) {
  const withPrices = await PriceHistory.distinct('company');
  return { ...extra, isActive: true, _id: { $in: withPrices } };
}

const round = (n, d = 2) => (n === null || n === undefined || !Number.isFinite(n) ? null : Math.round(n * 10 ** d) / 10 ** d);

/**
 * Latest and previous trading day for each company.
 * Returns a Map: companyId -> { date, open, high, low, close, volume, prevClose, change, changePct, datasetId }
 */
async function latestQuotes(companyIds) {
  const match = companyIds ? { company: { $in: companyIds } } : {};
  const groups = await PriceHistory.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$company',
        last: { $topN: { n: 2, sortBy: { date: -1 }, output: { date: '$date', open: '$open', high: '$high', low: '$low', close: '$close', volume: '$volume', dataset: '$dataset' } } },
      },
    },
  ]);

  const map = new Map();
  for (const g of groups) {
    const [today, previous] = g.last;
    const prevClose = previous ? previous.close : null;
    const change = prevClose === null ? null : today.close - prevClose;
    map.set(g._id.toString(), {
      date: today.date,
      open: today.open,
      high: today.high,
      low: today.low,
      close: today.close,
      volume: today.volume,
      prevClose,
      change: round(change),
      changePct: prevClose ? round((change / prevClose) * 100) : null,
      datasetId: today.dataset.toString(),
    });
  }
  return map;
}

/** Date `months` before `date` (used for chart ranges relative to the dataset's last day). */
function monthsBefore(date, months) {
  const d = new Date(date);
  d.setUTCMonth(d.getUTCMonth() - months);
  return d;
}

/** Statistics for one company's price history. */
async function companyStats(companyId) {
  const last = await PriceHistory.findOne({ company: companyId }).sort({ date: -1 }).lean();
  if (!last) return null;

  const yearAgo = monthsBefore(last.date, 12);
  const [agg] = await PriceHistory.aggregate([
    { $match: { company: companyId } },
    {
      $group: {
        _id: null,
        firstDate: { $min: '$date' },
        lastDate: { $max: '$date' },
        days: { $sum: 1 },
        high52: { $max: { $cond: [{ $gte: ['$date', yearAgo] }, '$high', null] } },
        low52: { $min: { $cond: [{ $gte: ['$date', yearAgo] }, '$low', null] } },
      },
    },
  ]);

  const recent = await PriceHistory.find({ company: companyId }).sort({ date: -1 }).limit(30).select('volume').lean();
  const avgVolume30 = recent.reduce((s, r) => s + r.volume, 0) / recent.length;

  // First trading day inside the last 12 months — the same starting point the
  // 1Y chart uses, so the "1-year change" matches everywhere in the app.
  const yearAgoRow = await PriceHistory.findOne({ company: companyId, date: { $gt: yearAgo } }).sort({ date: 1 }).lean();
  const change1Y = yearAgoRow ? ((last.close - yearAgoRow.close) / yearAgoRow.close) * 100 : null;

  return {
    firstDate: agg.firstDate,
    lastDate: agg.lastDate,
    tradingDays: agg.days,
    high52: agg.high52,
    low52: agg.low52,
    avgVolume30: Math.round(avgVolume30),
    change1YPct: round(change1Y),
    datasetId: last.dataset.toString(),
  };
}

const RANGES = { '1M': 1, '3M': 3, '6M': 6, '1Y': 12, '2Y': 24, ALL: null };

/** Price rows for a chart. Ranges are measured back from the last stored day. */
async function priceSeries(companyId, range = '6M') {
  const months = RANGES[range];
  const last = await PriceHistory.findOne({ company: companyId }).sort({ date: -1 }).select('date').lean();
  if (!last) return [];
  const filter = { company: companyId };
  if (months) filter.date = { $gt: monthsBefore(last.date, months) };
  return PriceHistory.find(filter).sort({ date: 1 }).select('date open high low close volume -_id').lean();
}

/** Public description of datasets by id, for "source / coverage / sample" labels. */
async function datasetInfo(ids) {
  const unique = [...new Set(ids.filter(Boolean).map(String))];
  if (!unique.length) return [];
  const datasets = await Dataset.find({ _id: { $in: unique } }).lean();
  return datasets.map((d) => ({
    id: d._id.toString(),
    name: d.name,
    source: d.source,
    isSample: d.isSample,
    coverageFrom: d.coverageFrom,
    coverageTo: d.coverageTo,
    lastUpdated: d.lastUpdated,
    notes: d.notes,
  }));
}

module.exports = { latestQuotes, companyStats, priceSeries, datasetInfo, visibleCompanyFilter, RANGES, round };
