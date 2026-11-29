/*
 * Trading cost calculations — pure functions, unit-tested.
 * Rates come from config/tradingConfig.js (educational assumptions).
 *
 * BUY:  total cost      = amount + brokerage + SEBON fee
 * SELL: amount received = amount − brokerage − SEBON fee − DP charge − capital-gains tax
 *       capital-gains tax = rate × profit (only when profit > 0)
 *       profit = (amount − brokerage − SEBON − DP) − cost basis of the shares sold
 */
const { fees: DEFAULT_FEES } = require('../config/tradingConfig');

const money = (n) => Math.round(n * 100) / 100;

/** Commission rate for a transaction amount (one rate for the whole amount). */
function brokerageRate(amount, fees = DEFAULT_FEES) {
  return fees.brokerageSlabs.find((slab) => amount <= slab.upTo).rate;
}

function brokerage(amount, fees = DEFAULT_FEES) {
  if (amount <= 0) return 0;
  return money(Math.max(amount * brokerageRate(amount, fees), fees.minBrokerage));
}

function sebonFee(amount, fees = DEFAULT_FEES) {
  return money(amount * fees.sebonRate);
}

/** Full cost breakdown of buying `quantity` shares at `price`. */
function buyCost(quantity, price, fees = DEFAULT_FEES) {
  const amount = money(quantity * price);
  const b = brokerage(amount, fees);
  const s = sebonFee(amount, fees);
  return {
    amount,
    brokerage: b,
    brokerageRate: brokerageRate(amount, fees),
    sebon: s,
    dp: 0,
    cgt: 0,
    totalFees: money(b + s),
    total: money(amount + b + s), // cash that leaves the account
  };
}

/**
 * Full breakdown of selling `quantity` shares at `price`.
 * @param costBasis  what those shares originally cost (incl. buy fees)
 * @param holdingDays  days held (decides the CGT rate)
 */
function sellProceeds(quantity, price, costBasis, holdingDays = 0, fees = DEFAULT_FEES) {
  const amount = money(quantity * price);
  const b = brokerage(amount, fees);
  const s = sebonFee(amount, fees);
  const dp = fees.dpCharge;
  const beforeTax = money(amount - b - s - dp);
  const profitBeforeTax = money(beforeTax - costBasis);
  const cgtRate = holdingDays > fees.longTermDays ? fees.cgtLongTermRate : fees.cgtShortTermRate;
  const cgt = profitBeforeTax > 0 ? money(profitBeforeTax * cgtRate) : 0;
  return {
    amount,
    brokerage: b,
    brokerageRate: brokerageRate(amount, fees),
    sebon: s,
    dp,
    cgt,
    cgtRate,
    totalFees: money(b + s + dp + cgt),
    profitBeforeTax,
    realizedPL: money(profitBeforeTax - cgt),
    total: money(beforeTax - cgt), // cash that arrives in the account
  };
}

/** Largest whole number of shares affordable with `cash` (fees included). */
function maxAffordableQuantity(cash, price, fees = DEFAULT_FEES, limit = Infinity) {
  if (price <= 0 || cash <= 0) return 0;
  let q = Math.min(Math.floor(cash / price), limit);
  while (q > 0 && buyCost(q, price, fees).total > cash) q -= 1;
  return q;
}

module.exports = { brokerage, brokerageRate, sebonFee, buyCost, sellProceeds, maxAffordableQuantity, money };
