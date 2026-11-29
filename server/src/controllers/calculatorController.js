/*
 * Investment calculators (public). All costs use the SAME fee functions as the
 * virtual trading engine (utils/fees.js), so the numbers always agree.
 */
const { buyCost, sellProceeds, maxAffordableQuantity, money } = require('../utils/fees');
const config = require('../config/tradingConfig');

// POST /api/calculators/fees  { side, quantity, price, buyCostTotal?, holdingDays? }
function fees(req, res) {
  const { side, quantity, price } = req.body;
  if (side === 'BUY') {
    return res.json({ success: true, side, result: buyCost(quantity, price), note: config.note });
  }
  // For a sell, the cost basis is optional: without it, tax is estimated as 0 (no profit known)
  const basis = req.body.buyCostTotal ?? quantity * price;
  return res.json({ success: true, side, result: sellProceeds(quantity, price, basis, req.body.holdingDays || 0), note: config.note });
}

/** Lowest sell price (to 0.1) at which the trade at least breaks even after all costs. */
function breakEvenPrice(quantity, totalCost, holdingDays) {
  let low = 0;
  let high = (totalCost / quantity) * 2 + 100;
  for (let i = 0; i < 60; i += 1) {
    const mid = (low + high) / 2;
    if (sellProceeds(quantity, mid, totalCost, holdingDays).total >= totalCost) high = mid;
    else low = mid;
  }
  return Math.ceil(high * 10) / 10;
}

// POST /api/calculators/profit-loss  { quantity, buyPrice, sellPrice, holdingDays }
function profitLoss(req, res) {
  const { quantity, buyPrice, sellPrice, holdingDays = 0 } = req.body;
  const buy = buyCost(quantity, buyPrice);
  const sell = sellProceeds(quantity, sellPrice, buy.total, holdingDays);
  res.json({
    success: true,
    result: {
      buy,
      sell,
      grossChange: money((sellPrice - buyPrice) * quantity),
      totalCosts: money(buy.totalFees + sell.totalFees),
      netProfit: sell.realizedPL,
      returnPct: money((sell.realizedPL / buy.total) * 100),
      breakEvenPrice: breakEvenPrice(quantity, buy.total, holdingDays),
    },
    note: config.note,
  });
}

// POST /api/calculators/affordable  { amount, price }
function affordable(req, res) {
  const { amount, price } = req.body;
  const quantity = maxAffordableQuantity(amount, price);
  const cost = quantity > 0 ? buyCost(quantity, price) : null;
  res.json({
    success: true,
    result: { quantity, cost, leftover: money(amount - (cost ? cost.total : 0)) },
    note: config.note,
  });
}

module.exports = { fees, profitLoss, affordable, breakEvenPrice };
