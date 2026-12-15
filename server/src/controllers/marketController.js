/*
 * Daily educational market summary, built from the stored dataset's most
 * recent trading day (NOT live market data).
 */
const Company = require('../models/Company');
const { latestQuotes, datasetInfo, visibleCompanyFilter, round } = require('../services/marketService');

// GET /api/market/summary
async function getSummary(req, res) {
  const companies = await Company.find(await visibleCompanyFilter()).select('symbol name sector isSample').lean();
  const quotes = await latestQuotes(companies.map((c) => c._id));
  if (quotes.size === 0) return res.json({ success: true, available: false });

  // Snapshot day = the trading day on which MOST companies have their latest
  // price (newest day if tied). Different datasets can end on different days
  // (e.g. real prices uploaded later than the sample data); using simply the
  // newest date would let one company replace the whole summary.
  const perDay = new Map();
  for (const q of quotes.values()) perDay.set(q.date.getTime(), (perDay.get(q.date.getTime()) || 0) + 1);
  const [snapshotTime] = [...perDay.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];

  const rows = companies
    .map((c) => ({ company: c, quote: quotes.get(c._id.toString()) }))
    .filter((r) => r.quote && r.quote.date.getTime() === snapshotTime && r.quote.changePct !== null)
    .map(({ company, quote }) => ({
      symbol: company.symbol,
      name: company.name,
      sector: company.sector,
      isSample: company.isSample,
      close: quote.close,
      change: quote.change,
      changePct: quote.changePct,
      volume: quote.volume,
      turnover: Math.round(quote.close * quote.volume),
      datasetId: quote.datasetId,
    }));

  const byChange = [...rows].sort((a, b) => b.changePct - a.changePct);
  const strip = ({ datasetId, ...r }) => r;

  res.json({
    success: true,
    available: true,
    date: new Date(snapshotTime),
    companiesOnOtherDays: quotes.size - [...quotes.values()].filter((q) => q.date.getTime() === snapshotTime).length,
    companiesTraded: rows.length,
    advancing: rows.filter((r) => r.changePct > 0).length,
    declining: rows.filter((r) => r.changePct < 0).length,
    unchanged: rows.filter((r) => r.changePct === 0).length,
    totalTurnover: rows.reduce((s, r) => s + r.turnover, 0),
    averageChangePct: rows.length ? round(rows.reduce((s, r) => s + r.changePct, 0) / rows.length) : null,
    topGainers: byChange.filter((r) => r.changePct > 0).slice(0, 5).map(strip),
    topLosers: byChange.filter((r) => r.changePct < 0).reverse().slice(0, 5).map(strip),
    mostActive: [...rows].sort((a, b) => b.turnover - a.turnover).slice(0, 5).map(strip),
    datasets: await datasetInfo(rows.map((r) => r.datasetId)),
  });
}

module.exports = { getSummary };
