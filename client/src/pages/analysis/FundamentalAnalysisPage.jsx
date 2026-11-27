import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Icon from '../../components/common/Icon';
import { Alert, Disclaimer, EmptyState, Loader } from '../../components/common/Feedback';
import { DatasetNotice, SampleBadge } from '../../components/market/MarketBits';
import { analysisApi, marketApi } from '../../api/marketApi';
import { getErrorMessage } from '../../api/axios';
import { formatAmount, formatNumber, formatPct, formatTradeDate } from '../../utils/format';

/*
 * /analysis/fundamental?symbol=ECBL
 * EPS, P/E, ROE, ROA, Book Value per Share and Dividend Yield calculated on
 * the server from stored financial figures. Every card shows the formula,
 * the actual calculation and a plain-language note — or exactly why a value
 * is not available.
 */

const n2 = (v) => formatNumber(v, 2);
const shares = (v) => `${formatNumber(v)} shares`;

/** Card definitions: formula + how to show the calculation with real numbers. */
const CARDS = [
  {
    key: 'eps',
    title: 'Earnings Per Share (EPS)',
    formula: 'EPS = Net profit ÷ Shares outstanding',
    unit: (v) => `NPR ${n2(v)}`,
    calc: ({ inputs, ratios }) => `${formatAmount(inputs.netProfit)} ÷ ${shares(inputs.sharesOutstanding)} = NPR ${n2(ratios.eps.value)}`,
    lesson: '/learn/fundamental-analysis/eps',
  },
  {
    key: 'pe',
    title: 'Price-to-Earnings (P/E)',
    formula: 'P/E = Market price ÷ EPS',
    unit: (v) => `${n2(v)}×`,
    calc: ({ price, ratios }) => `NPR ${n2(price.close)} ÷ NPR ${n2(ratios.eps.value)} = ${n2(ratios.pe.value)}`,
    lesson: '/learn/fundamental-analysis/pe-ratio',
  },
  {
    key: 'roe',
    title: 'Return on Equity (ROE)',
    formula: 'ROE = Net profit ÷ Shareholders’ equity × 100',
    unit: (v) => `${n2(v)}%`,
    calc: ({ inputs, ratios }) => `${formatAmount(inputs.netProfit)} ÷ ${formatAmount(inputs.totalEquity)} × 100 = ${n2(ratios.roe.value)}%`,
    lesson: '/learn/fundamental-analysis/roe',
  },
  {
    key: 'roa',
    title: 'Return on Assets (ROA)',
    formula: 'ROA = Net profit ÷ Total assets × 100',
    unit: (v) => `${n2(v)}%`,
    calc: ({ inputs, ratios }) => `${formatAmount(inputs.netProfit)} ÷ ${formatAmount(inputs.totalAssets)} × 100 = ${n2(ratios.roa.value)}%`,
    lesson: '/learn/fundamental-analysis/roa',
  },
  {
    key: 'bvps',
    title: 'Book Value per Share (BVPS)',
    formula: 'BVPS = Shareholders’ equity ÷ Shares outstanding     P/B = Price ÷ BVPS',
    unit: (v) => `NPR ${n2(v)}`,
    extra: ({ ratios }) => (ratios.pb.status === 'ok' ? `P/B ${n2(ratios.pb.value)}×` : null),
    calc: ({ inputs, ratios, price }) =>
      `${formatAmount(inputs.totalEquity)} ÷ ${shares(inputs.sharesOutstanding)} = NPR ${n2(ratios.bvps.value)}${
        ratios.pb.status === 'ok' ? `;  P/B = ${n2(price.close)} ÷ ${n2(ratios.bvps.value)} = ${n2(ratios.pb.value)}` : ''
      }`,
    lesson: '/learn/fundamental-analysis/book-value-per-share',
  },
  {
    key: 'dividendYield',
    title: 'Dividend Yield',
    formula: 'Dividend per share = Cash dividend % × NPR 100     Yield = Dividend per share ÷ Price × 100',
    unit: (v) => `${n2(v)}%`,
    extra: ({ ratios }) => (ratios.payoutRatio.status === 'ok' ? `Payout ${formatNumber(ratios.payoutRatio.value, 1)}%` : null),
    calc: ({ inputs, ratios, price }) =>
      `${inputs.cashDividendPct}% × NPR 100 = NPR ${n2(ratios.dividendPerShare.value)};  ${n2(ratios.dividendPerShare.value)} ÷ ${n2(price.close)} × 100 = ${n2(ratios.dividendYield.value)}%`,
    lesson: '/learn/fundamental-analysis/dividend-yield',
  },
];

const STATUS_LABEL = { missing: 'Not available', not_meaningful: 'Not meaningful', not_applicable: 'Latest year only' };

export default function FundamentalAnalysisPage() {
  const [params, setParams] = useSearchParams();
  const symbol = (params.get('symbol') || '').toUpperCase();
  const [companies, setCompanies] = useState([]);
  const [state, setState] = useState({ symbol: '', status: 'idle', data: null, error: '' });

  useEffect(() => {
    marketApi
      .listCompanies()
      .then((d) => setCompanies(d.companies))
      .catch(() => setCompanies([]));
  }, []);

  if (state.symbol !== symbol) {
    setState({ symbol, status: symbol ? 'loading' : 'idle', data: null, error: '' });
  }

  useEffect(() => {
    if (!symbol) return undefined;
    let cancelled = false;
    analysisApi
      .fundamental(symbol)
      .then((data) => !cancelled && setState({ symbol, status: 'ready', data, error: '' }))
      .catch((err) => !cancelled && setState({ symbol, status: 'error', data: null, error: getErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  const data = state.status === 'ready' ? state.data : null;
  const latestYear = data?.years[0];

  return (
    <>
      <PageHeader
        title="Fundamental Analysis"
        subtitle="See how a company’s profits, net worth and dividends translate into EPS, P/E, ROE, ROA, Book Value per Share and Dividend Yield — with every calculation shown."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Analysis' }, { label: 'Fundamental' }]}
      />
      <div className="container page">
        <section className="card ta-controls">
          <label className="ta-field">
            <span>Company</span>
            <select className="input" value={symbol} onChange={(e) => setParams(e.target.value ? { symbol: e.target.value } : {}, { replace: true })}>
              <option value="">Choose a company…</option>
              {companies.map((c) => (
                <option key={c.symbol} value={c.symbol}>
                  {c.symbol} — {c.name}
                  {c.isSample ? ' (sample)' : ''}
                </option>
              ))}
            </select>
          </label>
        </section>

        {!symbol && (
          <EmptyState
            icon="bars"
            title="Choose a company to analyse"
            text="Ratios are calculated from the company’s stored financial figures and its latest stored share price."
            action={
              <button type="button" className="btn btn--primary" onClick={() => setParams({ symbol: 'ECBL' })}>
                Try the lesson example: ECBL
              </button>
            }
          />
        )}
        {state.status === 'loading' && <Loader text="Calculating ratios…" />}
        {state.status === 'error' && (
          <Alert type="error" title="Could not calculate ratios">
            <p>{state.error}</p>
          </Alert>
        )}

        {data && (
          <>
            <div className="ta-title">
              <h2>
                {data.company.symbol} — {data.company.name} {data.company.isSample && <SampleBadge />}
              </h2>
              <Link to={`/companies/${data.company.symbol}`}>Company profile →</Link>
            </div>
            <p className="fa-basis">
              <span className="badge">{data.company.sector}</span> Fiscal year <strong>{data.latestFiscalYear}</strong> ·{' '}
              {data.price ? (
                <>
                  share price NPR <strong>{n2(data.price.close)}</strong> on {formatTradeDate(data.price.date)} (last day in the dataset)
                </>
              ) : (
                'no share price imported — price-based ratios are not available'
              )}
            </p>
            <DatasetNotice datasets={data.datasets} compact />

            {/* ---------- Ratio cards ---------- */}
            <div className="fa-cards">
              {CARDS.map((card) => {
                const result = data.ratios[card.key];
                const ok = result.status === 'ok';
                const ctx = { inputs: latestYear.inputs, ratios: data.ratios, price: data.price };
                const extra = ok && card.extra ? card.extra(ctx) : null;
                return (
                  <article key={card.key} className={`fa-card${ok ? '' : ' fa-card--na'}`}>
                    <h3>{card.title}</h3>
                    <p className="fa-card__value">
                      {ok ? card.unit(result.value) : <span className="badge">{STATUS_LABEL[result.status]}</span>}
                      {extra && <span className="fa-card__extra">{extra}</span>}
                    </p>
                    <code className="fa-card__formula">{card.formula}</code>
                    {ok ? <p className="fa-card__calc">{card.calc(ctx)}</p> : <p className="fa-card__reason">{result.reason}</p>}
                    {data.notes[card.key] && <p className="fa-card__note">{data.notes[card.key]}</p>}
                    <Link to={card.lesson} className="fa-card__link">
                      Learn more <Icon name="arrowRight" size={14} />
                    </Link>
                  </article>
                );
              })}
            </div>

            {/* ---------- Growth ---------- */}
            {data.growth && (
              <section className="card fa-section">
                <h2 className="card__title">
                  Growth from {data.growth.fromYear} to {data.growth.toYear}
                </h2>
                <div className="fa-growth">
                  {[
                    ['Net profit', data.growth.netProfitPct],
                    ['EPS', data.growth.epsPct],
                    ['Shareholders’ equity', data.growth.equityPct],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <span>{label}</span>
                      <strong className={value === null ? 'text-muted' : value >= 0 ? 'text-gain' : 'text-loss'}>
                        {value === null ? 'Not meaningful' : `${value >= 0 ? '▲' : '▼'} ${formatPct(value, 1)}`}
                      </strong>
                    </div>
                  ))}
                </div>
                <p className="chart-help">Growth is only calculated from a positive starting value (a change from a loss is not a meaningful percentage).</p>
              </section>
            )}

            {/* ---------- Year by year ---------- */}
            <section className="card fa-section">
              <h2 className="card__title">Year-by-year figures and ratios</h2>
              <div className="data-table">
                <table className="compare-table">
                  <thead>
                    <tr>
                      <th scope="col">Measure</th>
                      {data.years.map((y) => (
                        <th key={y.fiscalYear} scope="col" className="num">
                          {y.fiscalYear}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['Net profit', (y) => formatAmount(y.inputs.netProfit)],
                      ['Shareholders’ equity', (y) => formatAmount(y.inputs.totalEquity)],
                      ['Total assets', (y) => formatAmount(y.inputs.totalAssets)],
                      ['Shares outstanding', (y) => (y.inputs.sharesOutstanding === null ? 'Not available' : formatNumber(y.inputs.sharesOutstanding))],
                      ['Cash dividend', (y) => (y.inputs.cashDividendPct === null ? 'Not available' : `${y.inputs.cashDividendPct}%`)],
                      ['Bonus share', (y) => (y.inputs.bonusSharePct === null ? 'Not available' : `${y.inputs.bonusSharePct}%`)],
                      ['EPS (NPR)', (y) => ratioText(y.ratios.eps)],
                      ['ROE (%)', (y) => ratioText(y.ratios.roe)],
                      ['ROA (%)', (y) => ratioText(y.ratios.roa)],
                      ['BVPS (NPR)', (y) => ratioText(y.ratios.bvps)],
                      ['P/E', (y) => ratioText(y.ratios.pe)],
                      ['P/B', (y) => ratioText(y.ratios.pb)],
                      ['Dividend yield (%)', (y) => ratioText(y.ratios.dividendYield)],
                      ['Payout ratio (%)', (y) => ratioText(y.ratios.payoutRatio)],
                    ].map(([label, render]) => (
                      <tr key={label}>
                        <th scope="row">{label}</th>
                        {data.years.map((y) => (
                          <td key={y.fiscalYear} className="num">
                            {render(y)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="chart-help">Price-based ratios (P/E, P/B, dividend yield) use the latest share price, so they are shown for the latest fiscal year only.</p>
            </section>

            {/* ---------- Peers ---------- */}
            <section className="card fa-section">
              <h2 className="card__title">Comparison with other companies</h2>
              {data.peers.length > 0 ? (
                <div className="data-table">
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Company ({data.company.sector})</th>
                        <th scope="col" className="num">EPS</th>
                        <th scope="col" className="num">P/E</th>
                        <th scope="col" className="num">ROE %</th>
                        <th scope="col" className="num">ROA %</th>
                        <th scope="col" className="num">P/B</th>
                        <th scope="col" className="num">Div. yield %</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="is-current">
                        <td>
                          <strong>{data.company.symbol}</strong> (this company)
                        </td>
                        {['eps', 'pe', 'roe', 'roa', 'pb', 'dividendYield'].map((k) => (
                          <td key={k} className="num">
                            {cell(data.ratios[k].value)}
                          </td>
                        ))}
                      </tr>
                      {data.peers.map((p) => (
                        <tr key={p.symbol}>
                          <td>
                            <Link to={`/analysis/fundamental?symbol=${p.symbol}`}>{p.symbol}</Link> {p.isSample && <SampleBadge />}
                          </td>
                          {['eps', 'pe', 'roe', 'roa', 'pb', 'dividendYield'].map((k) => (
                            <td key={k} className="num">
                              {cell(p[k])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted">No other {data.company.sector} companies have financial figures in this dataset yet.</p>
              )}
              <ul className="fa-benchmarks">
                {[
                  ['P/E', data.benchmarks.pe, ''],
                  ['ROE', data.benchmarks.roe, '%'],
                  ['Dividend yield', data.benchmarks.dividendYield, '%'],
                ].map(([label, b, unit]) => (
                  <li key={label}>
                    <strong>{label} median:</strong> {b.median === null ? 'not available' : `${n2(b.median)}${unit} — ${b.label}`}
                  </li>
                ))}
              </ul>
              <p className="chart-help">Compare companies in the same sector whenever possible. A difference is a reason to look deeper, not a buy or sell signal.</p>
            </section>
          </>
        )}

        <Disclaimer compact />
      </div>
    </>
  );
}

function ratioText(result) {
  if (result.status === 'ok') return n2(result.value);
  return (
    <span className="text-muted" title={result.reason}>
      {STATUS_LABEL[result.status]}
    </span>
  );
}

function cell(value) {
  return value === null || value === undefined ? <span className="text-muted">—</span> : n2(value);
}
