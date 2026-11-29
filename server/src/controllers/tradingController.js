/*
 * Virtual trading endpoints. Every handler works only on the logged-in
 * user's own portfolio (req.user from the verified token).
 */
const trading = require('../services/tradingService');
const config = require('../config/tradingConfig');
const { logActivity } = require('../models/ActivityLog');

const orderFrom = (body) => ({ symbol: String(body.symbol).toUpperCase(), type: body.type, quantity: Number(body.quantity) });

// GET /api/trading/account
async function getAccount(req, res) {
  res.json({ success: true, account: await trading.getAccount(req.user._id) });
}

// GET /api/trading/quote/:symbol
async function getQuote(req, res) {
  res.json({ success: true, quote: await trading.getQuote(req.user._id, req.params.symbol) });
}

// POST /api/trading/preview  { symbol, type, quantity }
async function preview(req, res) {
  res.json({ success: true, preview: await trading.previewOrder(req.user._id, orderFrom(req.body)) });
}

// POST /api/trading/orders  { symbol, type, quantity }
async function placeOrder(req, res) {
  const order = orderFrom(req.body);
  const transaction = await trading.executeOrder(req.user._id, order);
  logActivity(req, order.type === 'BUY' ? 'TRADE_BUY' : 'TRADE_SELL', req.user._id, `${order.type} ${order.quantity} ${order.symbol} @ ${transaction.price}`);
  res.status(201).json({
    success: true,
    message: `${order.type === 'BUY' ? 'Bought' : 'Sold'} ${order.quantity} ${order.symbol} shares at NPR ${transaction.price} (virtual)`,
    transaction,
    account: await trading.getAccount(req.user._id),
  });
}

// GET /api/trading/transactions?type=&symbol=&page=
async function listTransactions(req, res) {
  const result = await trading.listTransactions(req.user._id, {
    type: req.query.type,
    symbol: req.query.symbol,
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 20,
  });
  res.json({ success: true, ...result });
}

// GET /api/trading/fees  (public: used by the trade page and calculators)
function getFees(req, res) {
  const { fees, note, initialCapital, minQuantity, maxQuantity } = config;
  res.json({
    success: true,
    initialCapital,
    minQuantity,
    maxQuantity,
    fees: { ...fees, brokerageSlabs: fees.brokerageSlabs.map((s) => ({ upTo: Number.isFinite(s.upTo) ? s.upTo : null, rate: s.rate })) },
    note,
  });
}

module.exports = { getAccount, getQuote, preview, placeOrder, listTransactions, getFees };
