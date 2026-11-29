/*
 * Virtual trading settings and EDUCATIONAL fee assumptions.
 *
 * These rates are based on rates published at the time of writing and are the
 * same ones taught in the "How to Buy and Sell Shares" lesson. They are
 * assumptions for learning — real rates are set by SEBON / brokers and can
 * change. Change them here and the whole simulator (and calculators) follows.
 */
const { env } = require('./env');

module.exports = {
  // Starting virtual cash for every new portfolio (NPR). Configurable via .env.
  initialCapital: Number(process.env.VIRTUAL_INITIAL_CAPITAL) || 100000,

  // Order size limits (shares per order)
  minQuantity: 1,
  maxQuantity: 100000,

  fees: {
    // Broker commission: one rate applied to the WHOLE amount, chosen by slab
    brokerageSlabs: [
      { upTo: 50000, rate: 0.0036 },
      { upTo: 500000, rate: 0.0033 },
      { upTo: 2000000, rate: 0.0031 },
      { upTo: 10000000, rate: 0.0027 },
      { upTo: Infinity, rate: 0.0024 },
    ],
    minBrokerage: 10, // NPR
    sebonRate: 0.00015, // 0.015% of the amount, on buy and sell
    dpCharge: 25, // NPR per company per sell
    cgtShortTermRate: 0.075, // individuals, held 365 days or less
    cgtLongTermRate: 0.05, // individuals, held more than 365 days
    longTermDays: 365,
  },

  note:
    'Educational assumptions based on rates published at the time of writing. Actual brokerage, SEBON fee, DP charge and capital-gains tax are set by regulators and brokers and may differ.',

  isTest: env.isTest,
};
