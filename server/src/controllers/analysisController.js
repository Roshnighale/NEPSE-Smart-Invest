/*
 * Technical analysis on stored historical prices (educational only).
 */
const Company = require('../models/Company');
const PriceHistory = require('../models/PriceHistory');
const ApiError = require('../utils/ApiError');
const { buildTechnicalReport } = require('../services/technicalService');
const { datasetInfo, RANGES } = require('../services/marketService');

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

  const company = await Company.findOne({ symbol, isActive: true }).lean();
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

module.exports = { technical, DEFAULTS };
