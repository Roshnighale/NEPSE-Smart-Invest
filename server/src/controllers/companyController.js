/*
 * NEPSE Company Explorer: list, profile, price history and comparison.
 */
const Company = require('../models/Company');
const FinancialReport = require('../models/FinancialReport');
const ApiError = require('../utils/ApiError');
const { latestQuotes, companyStats, priceSeries, datasetInfo, visibleCompanyFilter, RANGES } = require('../services/marketService');
const { allRatios } = require('../utils/ratios');

const round2 = (n) => (n === null ? null : Math.round(n * 100) / 100);

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const publicCompany = (c) => ({
  symbol: c.symbol,
  name: c.name,
  sector: c.sector,
  description: c.description,
  website: c.website,
  isSample: c.isSample,
});

// Only companies with stored price data are shown (see visibleCompanyFilter).
async function findCompany(symbol) {
  const company = await Company.findOne(await visibleCompanyFilter({ symbol: String(symbol).toUpperCase() })).lean();
  if (!company) throw new ApiError(404, `Company "${symbol}" not found`);
  return company;
}

// GET /api/companies?q=&sector=
async function listCompanies(req, res) {
  const filter = await visibleCompanyFilter();
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 50) : '';
  const sector = typeof req.query.sector === 'string' ? req.query.sector : '';
  if (q) {
    const pattern = new RegExp(`\\b${escapeRegex(q)}`, 'i');
    filter.$or = [{ symbol: new RegExp(`^${escapeRegex(q)}`, 'i') }, { name: pattern }];
  }
  if (sector) {
    if (!Company.SECTORS.includes(sector)) throw new ApiError(400, 'Unknown sector');
    filter.sector = sector;
  }

  const companies = await Company.find(filter).sort({ symbol: 1 }).lean();
  const quotes = await latestQuotes(companies.map((c) => c._id));
  const datasets = await datasetInfo([...quotes.values()].map((q2) => q2.datasetId));

  res.json({
    success: true,
    count: companies.length,
    companies: companies.map((c) => {
      const quote = quotes.get(c._id.toString()) || null;
      return { ...publicCompany(c), hasPrices: Boolean(quote), quote: quote && { ...quote, datasetId: undefined }, datasetId: quote?.datasetId || null };
    }),
    datasets,
  });
}

// GET /api/companies/sectors
async function listSectors(req, res) {
  const counts = await Company.aggregate([{ $match: await visibleCompanyFilter() }, { $group: { _id: '$sector', count: { $sum: 1 } } }]);
  const byName = Object.fromEntries(counts.map((c) => [c._id, c.count]));
  res.json({ success: true, sectors: Company.SECTORS.map((name) => ({ name, count: byName[name] || 0 })).filter((s) => s.count > 0) });
}

// GET /api/companies/:symbol
async function getCompany(req, res) {
  const company = await findCompany(req.params.symbol);
  const [quotes, stats, financials] = await Promise.all([
    latestQuotes([company._id]),
    companyStats(company._id),
    FinancialReport.find({ company: company._id }).sort({ fiscalYear: -1, period: 1 }).lean(),
  ]);
  const quote = quotes.get(company._id.toString()) || null;
  const datasets = await datasetInfo([quote?.datasetId, ...financials.map((f) => f.dataset)]);

  res.json({
    success: true,
    company: publicCompany(company),
    quote: quote && { ...quote, datasetId: undefined },
    stats: stats && { ...stats, datasetId: undefined },
    priceDatasetId: quote?.datasetId || null,
    financials: financials.map((f) => ({
      fiscalYear: f.fiscalYear,
      period: f.period,
      netProfit: f.netProfit,
      totalEquity: f.totalEquity,
      totalAssets: f.totalAssets,
      sharesOutstanding: f.sharesOutstanding,
      cashDividendPct: f.cashDividendPct,
      bonusSharePct: f.bonusSharePct,
      datasetId: f.dataset.toString(),
    })),
    datasets,
  });
}

// GET /api/companies/:symbol/prices?range=6M
async function getPrices(req, res) {
  const range = String(req.query.range || '6M').toUpperCase();
  if (!(range in RANGES)) throw new ApiError(400, `Range must be one of: ${Object.keys(RANGES).join(', ')}`);
  const company = await findCompany(req.params.symbol);
  const prices = await priceSeries(company._id, range);
  res.json({ success: true, symbol: company.symbol, range, count: prices.length, prices });
}

// GET /api/companies/compare?symbols=ECBL,HHL&range=1Y
async function compareCompanies(req, res) {
  const symbols = [...new Set(String(req.query.symbols || '').toUpperCase().split(',').map((s) => s.trim()).filter(Boolean))];
  if (symbols.length < 2 || symbols.length > 4) throw new ApiError(400, 'Choose between 2 and 4 companies to compare');
  const range = String(req.query.range || '1Y').toUpperCase();
  if (!(range in RANGES)) throw new ApiError(400, `Range must be one of: ${Object.keys(RANGES).join(', ')}`);

  const companies = await Company.find(await visibleCompanyFilter({ symbol: { $in: symbols } })).lean();
  const missing = symbols.filter((s) => !companies.some((c) => c.symbol === s));
  if (missing.length) throw new ApiError(404, `Company not found: ${missing.join(', ')}`);

  const quotes = await latestQuotes(companies.map((c) => c._id));
  const items = await Promise.all(
    symbols.map(async (symbol) => {
      const company = companies.find((c) => c.symbol === symbol);
      const [stats, series, latestReport] = await Promise.all([
        companyStats(company._id),
        priceSeries(company._id, range),
        FinancialReport.findOne({ company: company._id, period: 'Annual' }).sort({ fiscalYear: -1 }).lean(),
      ]);
      const quote = quotes.get(company._id.toString()) || null;
      return {
        ...publicCompany(company),
        quote: quote && { ...quote, datasetId: undefined },
        stats: stats && { ...stats, datasetId: undefined },
        latestFinancials: latestReport && {
          fiscalYear: latestReport.fiscalYear,
          netProfit: latestReport.netProfit,
          totalEquity: latestReport.totalEquity,
          sharesOutstanding: latestReport.sharesOutstanding,
          cashDividendPct: latestReport.cashDividendPct,
        },
        latestRatios:
          latestReport &&
          Object.fromEntries(
            Object.entries(allRatios(latestReport, quote ? quote.close : null)).map(([k, v]) => [k, { value: round2(v.value), status: v.status, reason: v.reason }]),
          ),
        series: series.map((p) => ({ date: p.date, close: p.close })),
        datasetId: quote?.datasetId || null,
      };
    }),
  );
  const datasets = await datasetInfo(items.map((i) => i.datasetId));
  res.json({ success: true, range, companies: items, datasets });
}

module.exports = { listCompanies, listSectors, getCompany, getPrices, compareCompanies };
