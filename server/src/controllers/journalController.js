/*
 * Trading journal: create, read, update and delete the user's own entries.
 * Ownership: every query includes { user: req.user._id }. Asking for someone
 * else's entry id returns 404 (it does not even reveal that it exists).
 */
const JournalEntry = require('../models/JournalEntry');
const Company = require('../models/Company');
const Transaction = require('../models/Transaction');
const ApiError = require('../utils/ApiError');
const { logActivity } = require('../models/ActivityLog');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function toPublic(e) {
  return {
    id: e._id.toString(),
    title: e.title,
    entryType: e.entryType,
    symbol: e.company?.symbol || null,
    companyName: e.company?.name || null,
    transaction: e.transaction
      ? { id: e.transaction._id.toString(), type: e.transaction.type, quantity: e.transaction.quantity, price: e.transaction.price, createdAt: e.transaction.createdAt }
      : null,
    tradeReason: e.tradeReason,
    observations: e.observations,
    lessonsLearned: e.lessonsLearned,
    tags: e.tags,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
  };
}

const populateRefs = (query) => query.populate('company', 'symbol name').populate('transaction', 'type quantity price createdAt');

/** Turn the request body into safe fields (checks company and transaction ownership). */
async function buildFields(req) {
  const { title, entryType, symbol, transactionId, tradeReason, observations, lessonsLearned, tags } = req.body;
  const fields = { title, entryType, tradeReason, observations, lessonsLearned, tags: tags || [] };

  fields.company = null;
  if (symbol) {
    const company = await Company.findOne({ symbol: String(symbol).toUpperCase() }).select('_id');
    if (!company) throw new ApiError(400, `Company "${symbol}" not found`, [{ field: 'symbol', message: 'Unknown company symbol' }]);
    fields.company = company._id;
  }

  fields.transaction = null;
  if (transactionId) {
    // Only the user's OWN transaction may be linked
    const tx = await Transaction.findOne({ _id: transactionId, user: req.user._id }).select('_id company');
    if (!tx) throw new ApiError(400, 'That transaction was not found in your history', [{ field: 'transactionId', message: 'Transaction not found' }]);
    fields.transaction = tx._id;
    if (!fields.company) fields.company = tx.company;
  }
  return fields;
}

// GET /api/journal?q=&type=&symbol=&page=
async function list(req, res) {
  const filter = { user: req.user._id };
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 50) : '';
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: pattern }, { tradeReason: pattern }, { observations: pattern }, { lessonsLearned: pattern }, { tags: pattern }];
  }
  if (req.query.type) filter.entryType = req.query.type;
  if (req.query.symbol) {
    const company = await Company.findOne({ symbol: String(req.query.symbol).toUpperCase() }).select('_id');
    filter.company = company ? company._id : null;
  }
  const page = Number(req.query.page) || 1;
  const limit = 10;
  const [entries, total] = await Promise.all([
    populateRefs(JournalEntry.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)).lean(),
    JournalEntry.countDocuments(filter),
  ]);
  res.json({ success: true, total, page, pages: Math.max(1, Math.ceil(total / limit)), entries: entries.map(toPublic) });
}

// GET /api/journal/:id
async function getOne(req, res) {
  const entry = await populateRefs(JournalEntry.findOne({ _id: req.params.id, user: req.user._id })).lean();
  if (!entry) throw new ApiError(404, 'Journal entry not found');
  res.json({ success: true, entry: toPublic(entry) });
}

// POST /api/journal
async function create(req, res) {
  const fields = await buildFields(req);
  const entry = await JournalEntry.create({ ...fields, user: req.user._id });
  logActivity(req, 'JOURNAL_CREATE', req.user._id, entry.title);
  const saved = await populateRefs(JournalEntry.findById(entry._id)).lean();
  res.status(201).json({ success: true, message: 'Journal entry saved', entry: toPublic(saved) });
}

// PUT /api/journal/:id
async function update(req, res) {
  const entry = await JournalEntry.findOne({ _id: req.params.id, user: req.user._id });
  if (!entry) throw new ApiError(404, 'Journal entry not found');
  Object.assign(entry, await buildFields(req));
  await entry.save();
  const saved = await populateRefs(JournalEntry.findById(entry._id)).lean();
  res.json({ success: true, message: 'Journal entry updated', entry: toPublic(saved) });
}

// DELETE /api/journal/:id
async function remove(req, res) {
  const result = await JournalEntry.deleteOne({ _id: req.params.id, user: req.user._id });
  if (result.deletedCount === 0) throw new ApiError(404, 'Journal entry not found');
  res.json({ success: true, message: 'Journal entry deleted' });
}

module.exports = { list, getOne, create, update, remove };
