/*
 * Personal watchlist. Every query is filtered by req.user._id, so users can
 * only see and change their own list.
 */
const WatchlistItem = require('../models/WatchlistItem');
const Company = require('../models/Company');
const PriceHistory = require('../models/PriceHistory');
const ApiError = require('../utils/ApiError');
const { latestQuotes, visibleCompanyFilter } = require('../services/marketService');
const { logActivity } = require('../models/ActivityLog');

const MAX_ITEMS = 50;
const round2 = (n) => Math.round(n * 100) / 100;

async function findCompany(symbol) {
  const company = await Company.findOne({ symbol: String(symbol).toUpperCase(), isActive: true }).lean();
  if (!company) throw new ApiError(404, `Company "${symbol}" not found`);
  return company;
}

// GET /api/watchlist
async function list(req, res) {
  const items = await WatchlistItem.find({ user: req.user._id }).sort({ createdAt: -1 }).populate('company', 'symbol name sector isSample').lean();
  const valid = items.filter((i) => i.company); // skip companies that were deleted
  const quotes = await latestQuotes(valid.map((i) => i.company._id));

  res.json({
    success: true,
    count: valid.length,
    max: MAX_ITEMS,
    items: valid.map((i) => {
      const q = quotes.get(i.company._id.toString());
      const sinceAdded = q && i.priceWhenAdded ? round2(((q.close - i.priceWhenAdded) / i.priceWhenAdded) * 100) : null;
      return {
        symbol: i.company.symbol,
        name: i.company.name,
        sector: i.company.sector,
        isSample: i.company.isSample,
        note: i.note,
        addedAt: i.createdAt,
        priceWhenAdded: i.priceWhenAdded,
        price: q ? q.close : null,
        priceDate: q ? q.date : null,
        change: q ? q.change : null,
        changePct: q ? q.changePct : null,
        changeSinceAddedPct: sinceAdded,
      };
    }),
  });
}

// POST /api/watchlist  { symbol, note? }
async function add(req, res) {
  // Only companies with stored price data can be added (see visibleCompanyFilter).
  const company = await Company.findOne(await visibleCompanyFilter({ symbol: String(req.body.symbol).toUpperCase() })).lean();
  if (!company) throw new ApiError(404, `Company "${req.body.symbol}" not found`);
  if (await WatchlistItem.exists({ user: req.user._id, company: company._id })) {
    throw new ApiError(409, `${company.symbol} is already on your watchlist`);
  }
  if ((await WatchlistItem.countDocuments({ user: req.user._id })) >= MAX_ITEMS) {
    throw new ApiError(400, `Your watchlist is full (maximum ${MAX_ITEMS} companies). Remove one first.`);
  }
  const last = await PriceHistory.findOne({ company: company._id }).sort({ date: -1 }).select('close').lean();
  try {
    await WatchlistItem.create({ user: req.user._id, company: company._id, note: req.body.note || '', priceWhenAdded: last ? last.close : null });
  } catch (err) {
    // Two "add" clicks at the same moment: the unique index rejects the second one
    if (err.code === 11000) throw new ApiError(409, `${company.symbol} is already on your watchlist`);
    throw err;
  }
  logActivity(req, 'WATCHLIST_ADD', req.user._id, company.symbol);
  res.status(201).json({ success: true, message: `${company.symbol} added to your watchlist` });
}

// PATCH /api/watchlist/:symbol  { note }
async function updateNote(req, res) {
  const company = await findCompany(req.params.symbol);
  const item = await WatchlistItem.findOneAndUpdate(
    { user: req.user._id, company: company._id },
    { note: req.body.note || '' },
    { returnDocument: 'after', runValidators: true },
  );
  if (!item) throw new ApiError(404, `${company.symbol} is not on your watchlist`);
  res.json({ success: true, message: 'Note saved' });
}

// DELETE /api/watchlist/:symbol
async function remove(req, res) {
  const company = await findCompany(req.params.symbol);
  const result = await WatchlistItem.deleteOne({ user: req.user._id, company: company._id });
  if (result.deletedCount === 0) throw new ApiError(404, `${company.symbol} is not on your watchlist`);
  res.json({ success: true, message: `${company.symbol} removed from your watchlist` });
}

module.exports = { list, add, updateNote, remove, MAX_ITEMS };
