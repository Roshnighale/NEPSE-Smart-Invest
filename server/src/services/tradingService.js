/*
 * Virtual trading engine.
 *
 * Safety rules (enforced on the SERVER, never trusted from the browser):
 *  1. Prices always come from the stored dataset (latest close) — the client
 *     cannot choose the price.
 *  2. A BUY is only accepted if cash >= total cost (amount + fees).
 *  3. A SELL is only accepted if the user owns at least that many shares.
 *  4. Every order runs inside a MongoDB TRANSACTION: cash, holding and the
 *     transaction record are updated together or not at all.
 *  5. The cash / quantity checks are part of the update itself
 *     ({ cashBalance: { $gte: cost } }), so two orders sent at the same moment
 *     cannot both spend the same money.
 */
const mongoose = require('mongoose');
const Company = require('../models/Company');
const PriceHistory = require('../models/PriceHistory');
const Portfolio = require('../models/Portfolio');
const Holding = require('../models/Holding');
const Transaction = require('../models/Transaction');
const ApiError = require('../utils/ApiError');
const config = require('../config/tradingConfig');
const { buyCost, sellProceeds, maxAffordableQuantity, money } = require('../utils/fees');
const { latestQuotes } = require('./marketService');

const DAY_MS = 24 * 60 * 60 * 1000;

/** 50187.5 -> "50,187.50" for messages */
const npr = (n) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** The user's portfolio, created with the starting capital on first use. */
async function getOrCreatePortfolio(userId) {
  try {
    return await Portfolio.findOneAndUpdate(
      { user: userId },
      { $setOnInsert: { initialCapital: config.initialCapital, cashBalance: config.initialCapital } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
  } catch (err) {
    // Two first requests at the same time: the second upsert hits the unique index.
    if (err.code === 11000) return Portfolio.findOne({ user: userId });
    throw err;
  }
}

/**
 * Company + latest stored price for an order.
 * Active companies can be bought and sold. A company an administrator made
 * INACTIVE is hidden, but a user who still holds its shares may sell them
 * (otherwise the shares would be stuck in the portfolio forever) — canBuy is false.
 */
async function findTradableCompany(symbol, userId) {
  const company = await Company.findOne({ symbol: String(symbol).toUpperCase() }).lean();
  const holdsInactive =
    company && !company.isActive && userId && (await Holding.exists({ user: userId, company: company._id, quantity: { $gt: 0 } }));
  if (!company || (!company.isActive && !holdsInactive)) throw new ApiError(404, `Company "${symbol}" not found`);
  const last = await PriceHistory.findOne({ company: company._id }).sort({ date: -1 }).select('close date').lean();
  // Companies without price data are hidden from users everywhere, so answer "not found" here too.
  if (!last) throw new ApiError(404, `Company "${symbol}" not found`);
  return { company, price: last.close, priceDate: last.date, canBuy: company.isActive };
}

const noLongerListed = (symbol) => `${symbol} is no longer available to buy. You can still sell the shares you hold.`;

const holdingDaysOf = (holding, now = new Date()) => Math.floor((now - holding.firstBoughtAt) / DAY_MS);

/** Company, latest price, portfolio and current holding for one user + symbol. */
async function loadContext(userId, symbol) {
  const { company, price, priceDate, canBuy } = await findTradableCompany(symbol, userId);
  const portfolio = await getOrCreatePortfolio(userId);
  const holding = await Holding.findOne({ portfolio: portfolio._id, company: company._id }).lean();
  return { company, price, priceDate, canBuy, portfolio, holding };
}

/** Everything the Trade page needs about one company for this user. */
async function getQuote(userId, symbol, ctx) {
  const { company, price, priceDate, canBuy, portfolio, holding } = ctx || (await loadContext(userId, symbol));
  const quotes = await latestQuotes([company._id]);
  const q = quotes.get(company._id.toString());

  return {
    company: { symbol: company.symbol, name: company.name, sector: company.sector, isSample: company.isSample },
    canBuy,
    price,
    priceDate,
    change: q?.change ?? null,
    changePct: q?.changePct ?? null,
    cash: money(portfolio.cashBalance),
    position: holding
      ? { quantity: holding.quantity, averageCost: money(holding.totalCost / holding.quantity), totalCost: money(holding.totalCost) }
      : { quantity: 0, averageCost: 0, totalCost: 0 },
    maxBuyQuantity: canBuy ? maxAffordableQuantity(portfolio.cashBalance, price, undefined, config.maxQuantity) : 0,
  };
}

/** Calculate an order without executing it (used for the live preview). */
async function previewOrder(userId, { symbol, type, quantity }) {
  const ctx = await loadContext(userId, symbol);
  const quote = await getQuote(userId, symbol, ctx);
  const errors = [];

  if (type === 'BUY') {
    const cost = buyCost(quantity, quote.price);
    if (!quote.canBuy) {
      errors.push(noLongerListed(quote.company.symbol));
    } else if (cost.total > quote.cash) {
      errors.push(`Not enough virtual cash: this order needs NPR ${npr(cost.total)} but you have NPR ${npr(quote.cash)}. You can buy at most ${quote.maxBuyQuantity} shares.`);
    }
    return { ...quote, type, quantity, breakdown: cost, valid: errors.length === 0, errors, cashAfter: money(quote.cash - cost.total), quantityAfter: quote.position.quantity + quantity };
  }

  // SELL
  if (quote.position.quantity < quantity) {
    errors.push(
      quote.position.quantity === 0
        ? `You do not own any ${quote.company.symbol} shares to sell.`
        : `You cannot sell more shares than you own: you have ${quote.position.quantity} ${quote.company.symbol} shares.`,
    );
    return { ...quote, type, quantity, breakdown: null, valid: false, errors };
  }
  const { holding } = ctx;
  // Same rule as executeOrder, so the preview always matches the real result
  const costBasis = holding.quantity === quantity ? money(holding.totalCost) : money((holding.totalCost * quantity) / holding.quantity);
  const proceeds = sellProceeds(quantity, quote.price, costBasis, holdingDaysOf(holding));
  return {
    ...quote,
    type,
    quantity,
    breakdown: { ...proceeds, costBasis, holdingDays: holdingDaysOf(holding) },
    valid: true,
    errors,
    cashAfter: money(quote.cash + proceeds.total),
    quantityAfter: quote.position.quantity - quantity,
  };
}

/** Execute a BUY or SELL atomically. Returns the saved transaction. */
async function executeOrder(userId, { symbol, type, quantity }) {
  const { company, price, priceDate, canBuy } = await findTradableCompany(symbol, userId);
  if (type === 'BUY' && !canBuy) throw new ApiError(400, noLongerListed(company.symbol));
  const portfolio = await getOrCreatePortfolio(userId);

  const session = await mongoose.startSession();
  let saved;
  try {
    await session.withTransaction(async () => {
      const now = new Date();

      if (type === 'BUY') {
        const cost = buyCost(quantity, price);

        // Rule 2 + 5: only succeeds if there is enough cash at this moment
        const updated = await Portfolio.findOneAndUpdate(
          { _id: portfolio._id, cashBalance: { $gte: cost.total } },
          { $inc: { cashBalance: -cost.total, totalFeesPaid: cost.totalFees } },
          { session, returnDocument: 'after' },
        );
        if (!updated) {
          const current = await Portfolio.findById(portfolio._id).session(session);
          throw new ApiError(400, `Not enough virtual cash: this order needs NPR ${npr(cost.total)} but you have NPR ${npr(current.cashBalance)}.`);
        }
        const cashAfter = money(updated.cashBalance);
        await Portfolio.updateOne({ _id: portfolio._id }, { $set: { cashBalance: cashAfter } }, { session }); // remove floating-point dust

        await Holding.findOneAndUpdate(
          { portfolio: portfolio._id, company: company._id },
          { $inc: { quantity, totalCost: cost.total }, $setOnInsert: { user: userId, firstBoughtAt: now } },
          { session, upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
        );

        [saved] = await Transaction.create(
          [
            {
              user: userId,
              portfolio: portfolio._id,
              company: company._id,
              symbol: company.symbol,
              type,
              quantity,
              price,
              priceDate,
              amount: cost.amount,
              fees: { brokerage: cost.brokerage, brokerageRate: cost.brokerageRate, sebon: cost.sebon, dp: 0, cgt: 0 },
              totalFees: cost.totalFees,
              netAmount: cost.total,
              cashAfter,
            },
          ],
          { session },
        );
        return;
      }

      // ---------- SELL ----------
      const holding = await Holding.findOne({ portfolio: portfolio._id, company: company._id }).session(session);
      if (!holding || holding.quantity < quantity) {
        throw new ApiError(400, `You cannot sell more shares than you own: you have ${holding ? holding.quantity : 0} ${company.symbol} shares.`);
      }
      const sellingAll = holding.quantity === quantity;
      const costBasis = sellingAll ? money(holding.totalCost) : money((holding.totalCost * quantity) / holding.quantity);
      const proceeds = sellProceeds(quantity, price, costBasis, holdingDaysOf(holding, now));

      // Rule 3 + 5: only succeeds if the shares are still there at this moment
      const updatedHolding = await Holding.findOneAndUpdate(
        { _id: holding._id, quantity: { $gte: quantity } },
        { $inc: { quantity: -quantity, totalCost: -costBasis } },
        { session, returnDocument: 'after' },
      );
      if (!updatedHolding) throw new ApiError(400, `You cannot sell more shares than you own.`);
      if (updatedHolding.quantity === 0) await Holding.deleteOne({ _id: holding._id }, { session });
      else await Holding.updateOne({ _id: holding._id }, { $set: { totalCost: money(updatedHolding.totalCost) } }, { session });

      const updated = await Portfolio.findOneAndUpdate(
        { _id: portfolio._id },
        { $inc: { cashBalance: proceeds.total, realizedPL: proceeds.realizedPL, totalFeesPaid: proceeds.totalFees } },
        { session, returnDocument: 'after' },
      );
      const cashAfter = money(updated.cashBalance);
      await Portfolio.updateOne(
        { _id: portfolio._id },
        { $set: { cashBalance: cashAfter, realizedPL: money(updated.realizedPL), totalFeesPaid: money(updated.totalFeesPaid) } },
        { session },
      );

      [saved] = await Transaction.create(
        [
          {
            user: userId,
            portfolio: portfolio._id,
            company: company._id,
            symbol: company.symbol,
            type,
            quantity,
            price,
            priceDate,
            amount: proceeds.amount,
            fees: { brokerage: proceeds.brokerage, brokerageRate: proceeds.brokerageRate, sebon: proceeds.sebon, dp: proceeds.dp, cgt: proceeds.cgt },
            totalFees: proceeds.totalFees,
            netAmount: proceeds.total,
            costBasis,
            realizedPL: proceeds.realizedPL,
            cashAfter,
          },
        ],
        { session },
      );
    });
  } finally {
    await session.endSession();
  }
  return saved;
}

/** Portfolio summary with holdings valued at the latest stored prices. */
async function getAccount(userId) {
  const portfolio = await getOrCreatePortfolio(userId);
  const holdings = await Holding.find({ portfolio: portfolio._id }).populate('company', 'symbol name sector isSample').lean();
  const quotes = await latestQuotes(holdings.map((h) => h.company._id));

  const rows = holdings
    .map((h) => {
      const q = quotes.get(h.company._id.toString());
      const price = q ? q.close : null;
      const marketValue = price === null ? null : money(price * h.quantity);
      const unrealizedPL = marketValue === null ? null : money(marketValue - h.totalCost);
      return {
        symbol: h.company.symbol,
        name: h.company.name,
        sector: h.company.sector,
        isSample: h.company.isSample,
        quantity: h.quantity,
        averageCost: money(h.totalCost / h.quantity),
        totalCost: money(h.totalCost),
        price,
        priceDate: q?.date ?? null,
        dayChangePct: q?.changePct ?? null,
        marketValue,
        unrealizedPL,
        unrealizedPct: unrealizedPL === null ? null : money((unrealizedPL / h.totalCost) * 100),
        firstBoughtAt: h.firstBoughtAt,
      };
    })
    .sort((a, b) => (b.marketValue ?? 0) - (a.marketValue ?? 0));

  const investedCost = money(rows.reduce((s, r) => s + r.totalCost, 0));
  const marketValue = money(rows.reduce((s, r) => s + (r.marketValue ?? r.totalCost), 0));
  const cash = money(portfolio.cashBalance);
  const totalValue = money(cash + marketValue);

  return {
    initialCapital: portfolio.initialCapital,
    cash,
    investedCost,
    marketValue,
    totalValue,
    unrealizedPL: money(marketValue - investedCost),
    realizedPL: money(portfolio.realizedPL),
    totalReturn: money(totalValue - portfolio.initialCapital),
    totalReturnPct: money(((totalValue - portfolio.initialCapital) / portfolio.initialCapital) * 100),
    totalFeesPaid: money(portfolio.totalFeesPaid),
    holdings: rows,
    createdAt: portfolio.createdAt,
    feeNote: config.note,
  };
}

/** Paginated transaction history (own transactions only). */
async function listTransactions(userId, { type, symbol, page = 1, limit = 20 }) {
  const filter = { user: userId };
  if (type) filter.type = type;
  if (symbol) filter.symbol = String(symbol).toUpperCase();
  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-user -portfolio -company -__v')
      .lean(),
    Transaction.countDocuments(filter),
  ]);
  // "id" like every other API response ("_id" kept for existing pages)
  return { items: items.map((t) => ({ id: t._id.toString(), ...t })), total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

module.exports = { getOrCreatePortfolio, getQuote, previewOrder, executeOrder, getAccount, listTransactions };
