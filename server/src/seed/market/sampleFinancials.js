/*
 * SAMPLE financial figures for the fictional sample companies (learning only).
 * Amounts in NPR. null = "not available" — deliberately included for some
 * companies so the app can show how missing data is handled.
 *
 * ECBL 2081/82 matches the Fundamental Analysis lessons exactly:
 *   profit 50 crore, equity 400 crore, assets 5,000 crore, 2 crore shares, 15% cash dividend.
 */
const CRORE = 10000000;

module.exports = [
  // symbol, fiscal year, net profit, equity, assets, shares, cash %, bonus %
  ['ECBL', '2080/81', 45 * CRORE, 370 * CRORE, 4600 * CRORE, 2 * CRORE, 12, 0],
  ['ECBL', '2081/82', 50 * CRORE, 400 * CRORE, 5000 * CRORE, 2 * CRORE, 15, 0],
  ['MDBL', '2080/81', 9 * CRORE, 95 * CRORE, 1150 * CRORE, 0.6 * CRORE, 5, 5],
  ['MDBL', '2081/82', 11 * CRORE, 104 * CRORE, 1240 * CRORE, 0.63 * CRORE, 6, 4],
  ['BFCL', '2080/81', 3.1 * CRORE, 48 * CRORE, 410 * CRORE, 0.3 * CRORE, 0, 5],
  ['BFCL', '2081/82', 2.4 * CRORE, 50 * CRORE, 430 * CRORE, 0.315 * CRORE, null, null],
  ['GLBS', '2080/81', 6.2 * CRORE, 41 * CRORE, 380 * CRORE, 0.18 * CRORE, 10, 15],
  ['GLBS', '2081/82', 7.4 * CRORE, 46 * CRORE, 420 * CRORE, 0.207 * CRORE, 12, 10],
  ['AJLI', '2080/81', 18 * CRORE, 320 * CRORE, 2900 * CRORE, 1.1 * CRORE, 5, 10],
  ['AJLI', '2081/82', 24 * CRORE, 345 * CRORE, 3300 * CRORE, 1.21 * CRORE, 8, 7],
  ['RGIC', '2080/81', 18 * CRORE, 160 * CRORE, 340 * CRORE, 0.9 * CRORE, 10, 0],
  ['RGIC', '2081/82', 20 * CRORE, 168 * CRORE, 365 * CRORE, 0.9 * CRORE, 12, 0],
  ['HHL', '2080/81', 14 * CRORE, 210 * CRORE, 520 * CRORE, 1.8 * CRORE, 0, 8],
  ['HHL', '2081/82', 21 * CRORE, 228 * CRORE, 540 * CRORE, 1.94 * CRORE, 5, 5],
  // Under construction: losses, no dividend
  ['SHPL', '2080/81', -1.2 * CRORE, 115 * CRORE, 390 * CRORE, 1.2 * CRORE, 0, 0],
  ['SHPL', '2081/82', -2.0 * CRORE, 113 * CRORE, 455 * CRORE, 1.2 * CRORE, 0, 0],
  ['PMCL', '2080/81', 12 * CRORE, 140 * CRORE, 260 * CRORE, 0.55 * CRORE, 15, 0],
  ['PMCL', '2081/82', 13.5 * CRORE, 150 * CRORE, 275 * CRORE, 0.55 * CRORE, 18, 0],
  ['LHHL', '2080/81', 7 * CRORE, 88 * CRORE, 150 * CRORE, 0.7 * CRORE, 0, 0],
  ['LHHL', '2081/82', 10 * CRORE, 93 * CRORE, 158 * CRORE, 0.7 * CRORE, 5, 0],
  ['KTCL', '2080/81', 2.6 * CRORE, 21 * CRORE, 60 * CRORE, 0.05 * CRORE, 25, 0],
  // Total assets deliberately missing for the latest year (shows "not available")
  ['KTCL', '2081/82', 2.9 * CRORE, 23 * CRORE, null, 0.05 * CRORE, 30, 0],
  ['NDIC', '2080/81', 13 * CRORE, 220 * CRORE, 300 * CRORE, 1.5 * CRORE, 0, 5],
  ['NDIC', '2081/82', 16 * CRORE, 231 * CRORE, 318 * CRORE, 1.575 * CRORE, 3, 2],
].map(([symbol, fiscalYear, netProfit, totalEquity, totalAssets, sharesOutstanding, cashDividendPct, bonusSharePct]) => ({
  symbol,
  fiscalYear,
  period: 'Annual',
  netProfit,
  totalEquity,
  totalAssets,
  sharesOutstanding: sharesOutstanding === null ? null : Math.round(sharesOutstanding),
  cashDividendPct,
  bonusSharePct,
}));
