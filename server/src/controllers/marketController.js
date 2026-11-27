/*
 * Daily educational market summary, built from the stored dataset's most
 * recent trading day (NOT live market data).
 */
const Company = require('../models/Company');
const PriceHistory = require('../models/PriceHistory');
const { latestQuotes, datasetInfo, round } = require('../services/marketService');

// GET /api/market/summary
async function getSummary(req, res) {
  const lastRow = await PriceHistory.findOne().sort({ date: -1 }).select('date').lean();
  if (!lastRow) return res.json({ success: true, available: false });

  const companies = await Company.find({ isActive: true }).select('symbol name sector isSample').lean();
  const quotes = await latestQuotes(companies.map((c) => c._id));

  // Only companies that traded on the latest day in the data
  const rows = companies
    .map((c) => ({ company: c, quote: quotes.get(c._id.toString()) }))
    .filter((r) => r.quote && r.quote.date.getTime() === lastRow.date.getTime() && r.quote.changePct !== null)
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
    date: lastRow.date,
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
