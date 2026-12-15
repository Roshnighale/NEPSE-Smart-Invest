/*
 * Technical and fundamental analysis on stored educational datasets.
 */
const Company = require('../models/Company');
const PriceHistory = require('../models/PriceHistory');
const ApiError = require('../utils/ApiError');
const { buildTechnicalReport } = require('../services/technicalService');
const { buildFundamentalReport } = require('../services/fundamentalService');
const FinancialReport = require('../models/FinancialReport');
const { datasetInfo, latestQuotes, visibleCompanyFilter, RANGES } = require('../services/marketService');

// Default settings — the standard values taught in the lessons
const DEFAULTS = { smaPeriod: 20, emaPeriod: 20, rsiPeriod: 14, macdFast: 12, macdSlow: 26, macdSignal: 9, bbPeriod: 20, bbStdDev: 2 };

// GET /api/analysis/technical/:symbol?range=6M&smaPeriod=20&...
async function technical(req, res) {
  const symbol = req.params.symbol.toUpperCase();
  const range = String(req.query.range || '6M').toUpperCase();
  if (!(range in RANGES)) throw new ApiError(400, `Range must be one of: ${Object.keys(RANGES).join(', ')}`);

  const settings = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS)) {
    if (req.query[key] !== undefined) settings[key] = Number(req.query[key]);
  }
  if (settings.macdFast >= settings.macdSlow) throw new ApiError(400, 'MACD fast period must be smaller than the slow period');

  const company = await Company.findOne(await visibleCompanyFilter({ symbol })).lean(); // hidden without price data
  if (!company) throw new ApiError(404, `Company "${symbol}" not found`);

  const rows = await PriceHistory.find({ company: company._id }).sort({ date: 1 }).select('date close dataset').lean();
  if (rows.length === 0) throw new ApiError(422, `No price data has been imported for ${symbol} yet, so indicators cannot be calculated`);

  const report = buildTechnicalReport(rows, settings, RANGES[range]);
  const datasets = await datasetInfo([rows[rows.length - 1].dataset]);

  res.json({
    success: true,
    company: { symbol: company.symbol, name: company.name, sector: company.sector, isSample: company.isSample },
    range,
    settings,
    ...report,
    datasets,
  });
}

// GET /api/analysis/fundamental/:symbol
async function fundamental(req, res) {
  const symbol = req.params.symbol.toUpperCase();
  const company = await Company.findOne(await visibleCompanyFilter({ symbol })).lean(); // hidden without price data
  if (!company) throw new ApiError(404, `Company "${symbol}" not found`);

  const reports = await FinancialReport.find({ company: company._id, period: 'Annual' }).sort({ fiscalYear: -1 }).lean();
  if (reports.length === 0) {
    throw new ApiError(422, `No financial figures are available for ${symbol} yet, so ratios cannot be calculated`);
  }

  // Latest annual report of every OTHER active company that has financial figures
  const otherCompanies = await Company.find({ isActive: true, _id: { $ne: company._id } }).lean();
  const otherReports = await FinancialReport.aggregate([
    { $match: { company: { $in: otherCompanies.map((c) => c._id) }, period: 'Annual' } },
    { $sort: { fiscalYear: -1 } },
    { $group: { _id: '$company', report: { $first: '$$ROOT' } } },
  ]);
  const quotes = await latestQuotes([company._id, ...otherReports.map((p) => p._id)]);

  const quote = quotes.get(company._id.toString()) || null;
  const others = otherReports
    .map((p) => {
      const c = otherCompanies.find((x) => x._id.equals(p._id));
      return { symbol: c.symbol, name: c.name, sector: c.sector, isSample: c.isSample, report: p.report, price: quotes.get(p._id.toString())?.close ?? null };
    })
    .sort((a, b) => a.symbol.localeCompare(b.symbol));
  const peers = others.filter((o) => o.sector === company.sector); // same sector

  const report = buildFundamentalReport({ company, reports, price: quote ? quote.close : null, peers, others });
  const datasets = await datasetInfo([...reports.map((r) => r.dataset), quote?.datasetId]);

  res.json({
    success: true,
    company: { symbol: company.symbol, name: company.name, sector: company.sector, isSample: company.isSample },
    price: quote ? { close: quote.close, date: quote.date } : null,
    ...report,
    datasets,
  });
}

module.exports = { technical, fundamental, DEFAULTS };
