/*
 * Fundamental ratios — pure functions (no database), easy to unit-test.
 *
 * Every function returns a RESULT object instead of a bare number:
 *   { value: 25, status: 'ok' }
 *   { value: null, status: 'missing', missing: ['totalAssets'], reason: '…' }
 *   { value: null, status: 'not_meaningful', reason: 'The company made a loss …' }
 * so the website can always explain WHY a ratio is not shown.
 *
 * Formulas (as taught in the Fundamental Analysis lessons):
 *   EPS            = Net profit ÷ Shares outstanding
 *   P/E            = Market price ÷ EPS                     (not meaningful if EPS ≤ 0)
 *   ROE (%)        = Net profit ÷ Shareholders' equity × 100
 *   ROA (%)        = Net profit ÷ Total assets × 100
 *   BVPS           = Shareholders' equity ÷ Shares outstanding
 *   P/B            = Market price ÷ BVPS                    (not meaningful if BVPS ≤ 0)
 *   Dividend/share = Cash dividend % × NPR 100 face value
 *   Dividend yield = Dividend per share ÷ Market price × 100
 *   Payout (%)     = Dividend per share ÷ EPS × 100          (not meaningful if EPS ≤ 0)
 */

const FACE_VALUE = 100; // NPR, standard for Nepali ordinary shares

const LABELS = {
  netProfit: 'net profit',
  totalEquity: 'shareholders’ equity',
  totalAssets: 'total assets',
  sharesOutstanding: 'shares outstanding',
  price: 'market price',
  cashDividendPct: 'cash dividend',
  eps: 'EPS',
  bvps: 'book value per share',
};

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

const ok = (value) => ({ value, status: 'ok' });

function missing(inputs) {
  const names = Object.entries(inputs)
    .filter(([, v]) => !isNum(v))
    .map(([k]) => k);
  if (names.length === 0) return null;
  return {
    value: null,
    status: 'missing',
    missing: names,
    reason: `Not available: ${names.map((n) => LABELS[n] || n).join(' and ')} ${names.length === 1 ? 'is' : 'are'} missing from the data.`,
  };
}

const notMeaningful = (reason) => ({ value: null, status: 'not_meaningful', reason });

function eps({ netProfit, sharesOutstanding }) {
  const gap = missing({ netProfit, sharesOutstanding });
  if (gap) return gap;
  if (sharesOutstanding <= 0) return notMeaningful('Shares outstanding must be greater than zero.');
  return ok(netProfit / sharesOutstanding);
}

function pe({ price, eps: e }) {
  const gap = missing({ price, eps: e });
  if (gap) return gap;
  if (e <= 0) return notMeaningful('The company made a loss (EPS is zero or negative), so the P/E ratio is not meaningful.');
  return ok(price / e);
}

function roe({ netProfit, totalEquity }) {
  const gap = missing({ netProfit, totalEquity });
  if (gap) return gap;
  if (totalEquity <= 0) return notMeaningful('Shareholders’ equity is zero or negative, so ROE is not meaningful.');
  return ok((netProfit / totalEquity) * 100);
}

function roa({ netProfit, totalAssets }) {
  const gap = missing({ netProfit, totalAssets });
  if (gap) return gap;
  if (totalAssets <= 0) return notMeaningful('Total assets must be greater than zero.');
  return ok((netProfit / totalAssets) * 100);
}

function bvps({ totalEquity, sharesOutstanding }) {
  const gap = missing({ totalEquity, sharesOutstanding });
  if (gap) return gap;
  if (sharesOutstanding <= 0) return notMeaningful('Shares outstanding must be greater than zero.');
  return ok(totalEquity / sharesOutstanding);
}

function pb({ price, bvps: b }) {
  const gap = missing({ price, bvps: b });
  if (gap) return gap;
  if (b <= 0) return notMeaningful('Book value per share is zero or negative, so P/B is not meaningful.');
  return ok(price / b);
}

function dividendPerShare({ cashDividendPct }) {
  const gap = missing({ cashDividendPct });
  if (gap) return gap;
  return ok((cashDividendPct / 100) * FACE_VALUE);
}

function dividendYield({ cashDividendPct, price }) {
  const gap = missing({ cashDividendPct, price });
  if (gap) return gap;
  if (price <= 0) return notMeaningful('Market price must be greater than zero.');
  return ok((((cashDividendPct / 100) * FACE_VALUE) / price) * 100);
}

function payoutRatio({ cashDividendPct, eps: e }) {
  const gap = missing({ cashDividendPct, eps: e });
  if (gap) return gap;
  if (e <= 0) return notMeaningful('The company made a loss, so a payout ratio is not meaningful.');
  return ok((((cashDividendPct / 100) * FACE_VALUE) / e) * 100);
}

/**
 * All ratios for one financial report at a given market price.
 * `report` = { netProfit, totalEquity, totalAssets, sharesOutstanding, cashDividendPct }
 */
function allRatios(report, price) {
  const epsR = eps(report);
  const bvpsR = bvps(report);
  return {
    eps: epsR,
    pe: pe({ price, eps: epsR.value }),
    roe: roe(report),
    roa: roa(report),
    bvps: bvpsR,
    pb: pb({ price, bvps: bvpsR.value }),
    dividendPerShare: dividendPerShare(report),
    dividendYield: dividendYield({ cashDividendPct: report.cashDividendPct, price }),
    payoutRatio: payoutRatio({ cashDividendPct: report.cashDividendPct, eps: epsR.value }),
  };
}

module.exports = { eps, pe, roe, roa, bvps, pb, dividendPerShare, dividendYield, payoutRatio, allRatios, FACE_VALUE };
