/*
 * Admin: manage companies, historical prices (CSV upload) and financial
 * figures (Phase 11 part B).
 *
 * Data-honesty rules enforced here:
 *  - Companies created by an admin are REAL company profiles (isSample: false).
 *    Fictional sample companies come only from the seed script.
 *  - Price CSV uploads are for real companies only, and the admin must say
 *    where the data came from. Each company gets its own dataset record
 *    ("real-prices-<symbol>") so the website shows the right source and dates.
 *  - Financial figures for a real company need a source too; figures for a
 *    sample company stay in the "sample-financials" dataset (always labelled SAMPLE).
 *  - Nothing that users' virtual trades depend on can be deleted.
 */
const Company = require('../models/Company');
const Dataset = require('../models/Dataset');
const PriceHistory = require('../models/PriceHistory');
const FinancialReport = require('../models/FinancialReport');
const Holding = require('../models/Holding');
const Transaction = require('../models/Transaction');
const WatchlistItem = require('../models/WatchlistItem');
const JournalEntry = require('../models/JournalEntry');
const ApiError = require('../utils/ApiError');
const { logActivity } = require('../models/ActivityLog');
const { parsePriceCsv, importPrices, refreshDatasetCoverage } = require('../services/priceImportService');

const { SECTORS } = Company;
const FIGURES = ['netProfit', 'totalEquity', 'totalAssets', 'sharesOutstanding', 'cashDividendPct', 'bonusSharePct'];
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function findCompany(symbol) {
  const company = await Company.findOne({ symbol: String(symbol).toUpperCase() });
  if (!company) throw new ApiError(404, `Company "${symbol}" not found`);
  return company;
}

const datasetOut = (d) =>
  d && {
    id: d._id.toString(),
    key: d.key,
    name: d.name,
    source: d.source,
    isSample: d.isSample,
    coverageFrom: d.coverageFrom,
    coverageTo: d.coverageTo,
    lastUpdated: d.lastUpdated,
  };

/* ---------------- Companies ---------------- */

// GET /api/admin/companies?q=&sector=&type=sample|real&status=active|inactive
async function listCompanies(req, res) {
  const filter = {};
  if (req.query.sector) filter.sector = req.query.sector;
  if (req.query.type) filter.isSample = req.query.type === 'sample';
  if (req.query.status) filter.isActive = req.query.status === 'active';
  if (req.query.q) {
    const pattern = new RegExp(escapeRegex(String(req.query.q).trim().slice(0, 50)), 'i');
    filter.$or = [{ symbol: pattern }, { name: pattern }];
  }

  const companies = await Company.find(filter).sort({ isSample: -1, symbol: 1 }).lean();
  const ids = companies.map((c) => c._id);
  const [prices, reports, holders] = await Promise.all([
    PriceHistory.aggregate([
      { $match: { company: { $in: ids } } },
      { $group: { _id: '$company', days: { $sum: 1 }, from: { $min: '$date' }, to: { $max: '$date' } } },
    ]),
    FinancialReport.aggregate([{ $match: { company: { $in: ids } } }, { $group: { _id: '$company', count: { $sum: 1 } } }]),
    Holding.aggregate([{ $match: { company: { $in: ids } } }, { $group: { _id: '$company', count: { $sum: 1 } } }]),
  ]);
  const byId = (rows) => new Map(rows.map((r) => [r._id.toString(), r]));
  const p = byId(prices);
  const f = byId(reports);
  const h = byId(holders);

  res.json({
    success: true,
    sectors: SECTORS,
    total: companies.length,
    companies: companies.map((c) => {
      const id = c._id.toString();
      return {
        id,
        symbol: c.symbol,
        name: c.name,
        sector: c.sector,
        description: c.description,
        website: c.website,
        isSample: c.isSample,
        isActive: c.isActive,
        priceDays: p.get(id)?.days || 0,
        priceFrom: p.get(id)?.from || null,
        priceTo: p.get(id)?.to || null,
        financialReports: f.get(id)?.count || 0,
        holders: h.get(id)?.count || 0,
      };
    }),
  });
}

function companyFields(body) {
  const fields = {};
  for (const key of ['name', 'sector', 'description', 'website', 'isActive']) {
    if (body[key] !== undefined) fields[key] = body[key];
  }
  return fields;
}

// POST /api/admin/companies — adds a REAL company profile
async function createCompany(req, res) {
  const company = await Company.create({ ...companyFields(req.body), symbol: req.body.symbol, isSample: false });
  logActivity(req, 'ADMIN_COMPANY_SAVE', req.user._id, `Added ${company.symbol} — ${company.name}`);
  res.status(201).json({ success: true, message: `${company.symbol} added`, company: { symbol: company.symbol } });
}

// PUT /api/admin/companies/:symbol  (the symbol itself cannot change)
async function updateCompany(req, res) {
  const company = await findCompany(req.params.symbol);
  Object.assign(company, companyFields(req.body));
  await company.save();
  logActivity(req, 'ADMIN_COMPANY_SAVE', req.user._id, `Updated ${company.symbol}${company.isActive ? '' : ' (inactive)'}`);
  res.json({ success: true, message: `${company.symbol} saved`, company: { symbol: company.symbol, isActive: company.isActive } });
}

// DELETE /api/admin/companies/:symbol — only when no virtual trades depend on it
async function deleteCompany(req, res) {
  const company = await findCompany(req.params.symbol);
  if (company.isSample) {
    throw new ApiError(400, 'Sample companies come from the seed script and cannot be deleted. Mark it inactive instead.');
  }
  const [holdings, trades] = await Promise.all([
    Holding.countDocuments({ company: company._id }),
    Transaction.countDocuments({ company: company._id }),
  ]);
  if (holdings || trades) {
    throw new ApiError(409, `Users have virtual trades in ${company.symbol} (${trades} transaction(s)). Mark it inactive instead of deleting it.`);
  }

  const datasetIds = await PriceHistory.distinct('dataset', { company: company._id });
  const [prices, reports] = await Promise.all([
    PriceHistory.deleteMany({ company: company._id }),
    FinancialReport.deleteMany({ company: company._id }),
    WatchlistItem.deleteMany({ company: company._id }),
    JournalEntry.updateMany({ company: company._id }, { company: null }), // keep users' notes
  ]);
  await company.deleteOne();
  await Promise.all(datasetIds.map((id) => refreshDatasetCoverage(id)));

  logActivity(req, 'ADMIN_COMPANY_DELETE', req.user._id, `${company.symbol} (${prices.deletedCount} price days, ${reports.deletedCount} reports)`);
  res.json({ success: true, message: `${company.symbol} deleted` });
}

/* ---------------- Prices ---------------- */

// GET /api/admin/companies/:symbol/prices — coverage summary and the newest rows
async function getPriceSummary(req, res) {
  const company = await findCompany(req.params.symbol);
  const [count, recent, datasetIds] = await Promise.all([
    PriceHistory.countDocuments({ company: company._id }),
    PriceHistory.find({ company: company._id }).sort({ date: -1 }).limit(10).lean(),
    PriceHistory.distinct('dataset', { company: company._id }),
  ]);
  const datasets = await Dataset.find({ _id: { $in: datasetIds } }).lean();
  res.json({
    success: true,
    company: { symbol: company.symbol, name: company.name, isSample: company.isSample },
    priceDays: count,
    datasets: datasets.map(datasetOut),
    recent: recent.map((r) => ({ date: r.date, open: r.open, high: r.high, low: r.low, close: r.close, volume: r.volume })),
  });
}

// POST /api/admin/companies/:symbol/prices  { csvText, source, dryRun? }
async function uploadPrices(req, res) {
  const company = await findCompany(req.params.symbol);
  if (company.isSample) {
    throw new ApiError(400, 'Sample companies use generated sample prices. CSV upload is for real companies only.');
  }
  const { csvText, source, dryRun } = req.body;

  // Check the file first. With dryRun nothing is saved — the admin sees what would happen.
  const { rows, errors } = parsePriceCsv(csvText);
  const check = {
    validRows: rows.length,
    firstDate: rows[0]?.date || null,
    lastDate: rows[rows.length - 1]?.date || null,
    errorCount: errors.length,
    errors: errors.slice(0, 50),
  };
  if (dryRun) {
    const existing = rows.length
      ? await PriceHistory.countDocuments({ company: company._id, date: { $in: rows.map((r) => r.date) } })
      : 0;
    return res.json({ success: true, dryRun: true, message: 'File checked — nothing saved yet', ...check, newDays: rows.length - existing, existingDays: existing });
  }
  if (rows.length === 0) throw new ApiError(400, errors[0]?.message || 'No valid rows found in the file', check.errors);

  const result = await importPrices({
    symbol: company.symbol,
    csvText,
    dataset: {
      key: `real-prices-${company.symbol.toLowerCase()}`,
      name: `Historical daily prices — ${company.symbol} (real data)`,
      source,
      isSample: false,
      notes: 'Uploaded by an administrator from a CSV file.',
    },
  });

  logActivity(req, 'ADMIN_PRICES_IMPORT', req.user._id, `${company.symbol}: ${result.inserted} new, ${result.updated} updated, ${errors.length} skipped`);
  res.json({
    success: true,
    message: `${company.symbol}: ${result.inserted} new day(s) added, ${result.updated} updated${errors.length ? `, ${errors.length} row(s) skipped` : ''}`,
    inserted: result.inserted,
    updated: result.updated,
    ...check,
  });
}

// DELETE /api/admin/companies/:symbol/prices — remove uploaded prices (real companies only)
async function deletePrices(req, res) {
  const company = await findCompany(req.params.symbol);
  if (company.isSample) throw new ApiError(400, 'Sample prices cannot be deleted here. Use the seed script to regenerate them.');
  const holders = await Holding.countDocuments({ company: company._id });
  if (holders) {
    throw new ApiError(409, `${holders} user(s) hold ${company.symbol} in their virtual portfolio, which needs its prices. Upload corrected prices instead.`);
  }
  const datasetIds = await PriceHistory.distinct('dataset', { company: company._id });
  const result = await PriceHistory.deleteMany({ company: company._id });
  await Promise.all(datasetIds.map((id) => refreshDatasetCoverage(id)));
  logActivity(req, 'ADMIN_PRICES_DELETE', req.user._id, `${company.symbol}: ${result.deletedCount} price day(s)`);
  res.json({ success: true, message: `${result.deletedCount} price day(s) deleted for ${company.symbol}` });
}

/* ---------------- Financial figures ---------------- */

const reportOut = (r) => ({
  id: r._id.toString(),
  fiscalYear: r.fiscalYear,
  period: r.period,
  ...Object.fromEntries(FIGURES.map((k) => [k, r[k] ?? null])),
  reportDate: r.reportDate || null,
  updatedAt: r.updatedAt,
  dataset: r.dataset && r.dataset.name ? datasetOut(r.dataset) : null,
});

// GET /api/admin/companies/:symbol/financials
async function listFinancials(req, res) {
  const company = await findCompany(req.params.symbol);
  const reports = await FinancialReport.find({ company: company._id }).sort({ fiscalYear: -1, period: 1 }).populate('dataset').lean();
  res.json({
    success: true,
    company: { symbol: company.symbol, name: company.name, isSample: company.isSample },
    figures: FIGURES,
    reports: reports.map(reportOut),
  });
}

// PUT /api/admin/companies/:symbol/financials  { fiscalYear, period, figures..., source? }
// Creates the report for that fiscal year/period, or replaces its figures.
async function saveFinancials(req, res) {
  const company = await findCompany(req.params.symbol);
  const { fiscalYear, period = 'Annual', source, reportDate } = req.body;

  let dataset;
  if (company.isSample) {
    dataset = await Dataset.findOne({ key: 'sample-financials' });
    if (!dataset) throw new ApiError(400, 'The sample financial dataset is missing. Run "npm run seed:market" first.');
  } else {
    if (!source || !String(source).trim()) {
      throw new ApiError(400, 'Say where these figures came from (for example: "Annual report 2081/82, page 12")', [
        { field: 'source', message: 'Source is required for real company data' },
      ]);
    }
    dataset = await Dataset.findOneAndUpdate(
      { key: `real-financials-${company.symbol.toLowerCase()}` },
      {
        $set: {
          name: `Financial figures — ${company.symbol} (real data)`,
          type: 'financials',
          source: String(source).trim(),
          isSample: false,
          lastUpdated: new Date(),
          notes: 'Entered by an administrator.',
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
    );
  }

  const figures = Object.fromEntries(FIGURES.map((k) => [k, req.body[k] === '' || req.body[k] === undefined ? null : req.body[k]]));
  const report = await FinancialReport.findOneAndUpdate(
    { company: company._id, fiscalYear, period },
    { $set: { ...figures, dataset: dataset._id, reportDate: reportDate || null } },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
  ).populate('dataset');

  logActivity(req, 'ADMIN_FINANCIALS_SAVE', req.user._id, `${company.symbol} ${fiscalYear} ${period}`);
  res.json({ success: true, message: `${company.symbol} ${fiscalYear} (${period}) saved`, report: reportOut(report) });
}

// DELETE /api/admin/companies/:symbol/financials/:reportId
async function deleteFinancials(req, res) {
  const company = await findCompany(req.params.symbol);
  const report = await FinancialReport.findOneAndDelete({ _id: req.params.reportId, company: company._id });
  if (!report) throw new ApiError(404, 'Financial report not found');
  logActivity(req, 'ADMIN_FINANCIALS_DELETE', req.user._id, `${company.symbol} ${report.fiscalYear} ${report.period}`);
  res.json({ success: true, message: `${company.symbol} ${report.fiscalYear} (${report.period}) deleted` });
}

module.exports = {
  FIGURES,
  listCompanies,
  createCompany,
  updateCompany,
  deleteCompany,
  getPriceSummary,
  uploadPrices,
  deletePrices,
  listFinancials,
  saveFinancials,
  deleteFinancials,
};
