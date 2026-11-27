/*
 * Builds a fundamental-analysis report: ratios for every fiscal year,
 * year-on-year growth, sector-peer comparison and plain-language,
 * EDUCATIONAL notes (never buy/sell advice).
 */
const { allRatios } = require('../utils/ratios');

const DECIMALS = { eps: 2, pe: 2, roe: 2, roa: 2, bvps: 2, pb: 2, dividendPerShare: 2, dividendYield: 2, payoutRatio: 1 };
const PRICE_BASED = ['pe', 'pb', 'dividendYield'];

function roundResult(key, result) {
  if (result.value === null) return result;
  const d = DECIMALS[key] ?? 2;
  return { ...result, value: Math.round(result.value * 10 ** d) / 10 ** d };
}

function roundAll(ratios) {
  return Object.fromEntries(Object.entries(ratios).map(([k, v]) => [k, roundResult(k, v)]));
}

const reportInputs = (rep) => ({
  netProfit: rep.netProfit,
  totalEquity: rep.totalEquity,
  totalAssets: rep.totalAssets,
  sharesOutstanding: rep.sharesOutstanding,
  cashDividendPct: rep.cashDividendPct,
  bonusSharePct: rep.bonusSharePct,
});

function median(values) {
  const sorted = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const growthPct = (cur, prev) => (Number.isFinite(cur) && Number.isFinite(prev) && prev > 0 ? ((cur - prev) / prev) * 100 : null);
const fmt = (n, d = 2) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Ratios for each annual report; price-based ratios only for the latest year. */
function ratiosByYear(reports, price) {
  return reports.map((rep, i) => {
    const ratios = roundAll(allRatios(rep, i === 0 ? price : null));
    if (i > 0) {
      for (const key of PRICE_BASED) {
        ratios[key] = {
          value: null,
          status: 'not_applicable',
          reason: 'Price-based ratios use the latest market price, so they are shown for the latest fiscal year only.',
        };
      }
    }
    return { fiscalYear: rep.fiscalYear, period: rep.period, inputs: reportInputs(rep), ratios };
  });
}

function buildNotes(latest, previous, benchmarks, sector) {
  const r = latest.ratios;
  const notes = {};

  // EPS
  if (r.eps.status === 'ok') {
    const g = previous && previous.ratios.eps.status === 'ok' ? growthPct(r.eps.value, previous.ratios.eps.value) : null;
    notes.eps =
      r.eps.value < 0
        ? 'The company made a loss in this year, so each share “earned” a negative amount.'
        : g === null
          ? `Each share earned NPR ${fmt(r.eps.value)} in ${latest.fiscalYear}.`
          : `Each share earned NPR ${fmt(r.eps.value)} in ${latest.fiscalYear}, ${g >= 0 ? 'up' : 'down'} ${fmt(Math.abs(g), 1)}% from NPR ${fmt(previous.ratios.eps.value)} in ${previous.fiscalYear}.`;
  }

  // P/E
  if (r.pe.status === 'ok') {
    const b = benchmarks.pe;
    notes.pe =
      b.median === null
        ? `Investors pay NPR ${fmt(r.pe.value)} for every NPR 1 of yearly profit. Compare this with other ${sector} companies.`
        : `Investors pay NPR ${fmt(r.pe.value)} per NPR 1 of profit — ${r.pe.value < b.median ? 'lower' : 'higher'} than the median of ${fmt(b.median)} for ${b.label}. A ${r.pe.value < b.median ? 'lower' : 'higher'} P/E is a reason to investigate why, not a signal on its own.`;
  }

  // ROE
  if (r.roe.status === 'ok') {
    const band = r.roe.value < 0 ? 'negative' : r.roe.value < 8 ? 'low' : r.roe.value <= 15 ? 'moderate' : 'high';
    const b = benchmarks.roe;
    notes.roe = `NPR ${fmt(r.roe.value)} of profit for every NPR 100 of shareholders’ money — a ${band} return${b.median === null ? '' : ` (median ${fmt(b.median)}% for ${b.label})`}. Check whether high ROE comes from heavy borrowing.`;
  }

  // ROA
  if (r.roa.status === 'ok') {
    notes.roa =
      sector.includes('Bank') || sector === 'Finance' || sector === 'Microfinance'
        ? `Banks and financial institutions usually show a low ROA (around 1–2%) because most of their assets are financed by deposits. This one earns ${fmt(r.roa.value)}% on its assets.`
        : `The company earns ${fmt(r.roa.value)}% profit on everything it owns. Compare only with similar businesses.`;
  }

  // BVPS and P/B
  if (r.bvps.status === 'ok') {
    notes.bvps = `Each share has NPR ${fmt(r.bvps.value)} of net worth behind it (face value is NPR 100)${
      r.pb.status === 'ok' ? `; the market price is ${fmt(r.pb.value)} times book value${r.pb.value < 1 ? ' — below book value, which may signal value or problems' : ''}.` : '.'
    }`;
  }

  // Dividend yield
  if (r.dividendYield.status === 'ok') {
    notes.dividendYield =
      r.dividendYield.value === 0
        ? 'No cash dividend was declared for this year.'
        : `A ${latest.inputs.cashDividendPct}% cash dividend means NPR ${fmt(r.dividendPerShare.value)} per share — a ${fmt(r.dividendYield.value)}% income return at today’s price. Compare it with fixed-deposit rates.${
            r.payoutRatio.status === 'ok' ? ` The company paid out ${fmt(r.payoutRatio.value, 1)}% of its EPS.` : ''
          }`;
  }
  return notes;
}

/**
 * @param company  { sector }
 * @param reports  annual reports, NEWEST first
 * @param price    latest close (or null)
 * @param peers    [{ symbol, name, isSample, report, price }] other companies in the SAME sector
 * @param others   the same shape for ALL other companies with data (fallback benchmark)
 */
function buildFundamentalReport({ company, reports, price, peers = [], others = [] }) {
  const years = ratiosByYear(reports, price);
  const latest = years[0];
  const previous = years[1] || null;

  const toRow = (p) => {
    const ratios = roundAll(allRatios(p.report, p.price));
    return {
      symbol: p.symbol,
      name: p.name,
      isSample: p.isSample,
      fiscalYear: p.report.fiscalYear,
      eps: ratios.eps.value,
      pe: ratios.pe.value,
      roe: ratios.roe.value,
      roa: ratios.roa.value,
      pb: ratios.pb.value,
      dividendYield: ratios.dividendYield.value,
    };
  };
  const peerRows = peers.map(toRow);
  const otherRows = others.map(toRow);

  // Benchmark = sector peers if they have values, otherwise all companies in the dataset.
  const benchmark = (key) => {
    const sectorMedian = median(peerRows.map((p) => p[key]));
    if (sectorMedian !== null) {
      const n = peerRows.filter((p) => Number.isFinite(p[key])).length;
      return { median: Math.round(sectorMedian * 100) / 100, basis: 'sector', count: n, label: `${n} ${company.sector} peer${n === 1 ? '' : 's'} in this dataset` };
    }
    const allMedian = median(otherRows.map((p) => p[key]));
    if (allMedian !== null) {
      const n = otherRows.filter((p) => Number.isFinite(p[key])).length;
      return { median: Math.round(allMedian * 100) / 100, basis: 'dataset', count: n, label: `all ${n} other companies in this dataset (no ${company.sector} peers have data)` };
    }
    return { median: null, basis: null, count: 0, label: null };
  };
  const benchmarks = { pe: benchmark('pe'), roe: benchmark('roe'), dividendYield: benchmark('dividendYield') };

  const growth = previous
    ? {
        fromYear: previous.fiscalYear,
        toYear: latest.fiscalYear,
        netProfitPct: growthPct(latest.inputs.netProfit, previous.inputs.netProfit),
        epsPct: latest.ratios.eps.status === 'ok' && previous.ratios.eps.status === 'ok' ? growthPct(latest.ratios.eps.value, previous.ratios.eps.value) : null,
        equityPct: growthPct(latest.inputs.totalEquity, previous.inputs.totalEquity),
      }
    : null;
  if (growth) for (const k of ['netProfitPct', 'epsPct', 'equityPct']) growth[k] = growth[k] === null ? null : Math.round(growth[k] * 10) / 10;

  return {
    latestFiscalYear: latest.fiscalYear,
    ratios: latest.ratios,
    notes: buildNotes(latest, previous, benchmarks, company.sector),
    years,
    growth,
    peers: peerRows,
    benchmarks,
  };
}

module.exports = { buildFundamentalReport, median, growthPct };
