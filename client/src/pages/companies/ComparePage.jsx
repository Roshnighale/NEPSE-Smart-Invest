import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Line } from 'react-chartjs-2';
import PageHeader from '../../components/common/PageHeader';
import Icon from '../../components/common/Icon';
import { Alert, EmptyState, Loader } from '../../components/common/Feedback';
import { DatasetNotice, PriceChange, SampleBadge } from '../../components/market/MarketBits';
import { CHART_COLORS, axisStyle, tooltipStyle } from '../../components/charts/chartSetup';
import { marketApi } from '../../api/marketApi';
import { getErrorMessage } from '../../api/axios';
import { formatAmount, formatNumber, formatPct, formatTradeDate } from '../../utils/format';

const MAX = 4;
const RANGES = ['3M', '6M', '1Y', 'ALL'];

/*
 * /compare?symbols=ECBL,HHL — compare 2–4 companies side by side.
 * The chart rebases every price series to 100 at the start of the range, so
 * companies with very different share prices can be compared on ONE axis.
 */

/** Draws each series' symbol at the end of its line (direct labels). */
const endLabelPlugin = {
  id: 'endLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    ctx.save();
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#1f2937'; // text ink, not the series colour
    ctx.textBaseline = 'middle';
    chart.data.datasets.forEach((ds, i) => {
      const meta = chart.getDatasetMeta(i);
      if (meta.hidden) return;
      const lastPoint = [...meta.data].reverse().find((p) => !p.skip && Number.isFinite(p.y));
      if (lastPoint) ctx.fillText(ds.label, lastPoint.x + 6, lastPoint.y);
    });
    ctx.restore();
  },
};

export default function ComparePage() {
  const [params, setParams] = useSearchParams();
  const symbols = useMemo(
    () => [...new Set((params.get('symbols') || '').toUpperCase().split(',').map((s) => s.trim()).filter(Boolean))].slice(0, MAX),
    [params],
  );
  const [range, setRange] = useState('1Y');
  const [options, setOptions] = useState([]);
  const [choice, setChoice] = useState('');
  const [state, setState] = useState({ key: '', status: 'idle', data: null, error: '' });

  // Companies that can be compared (those with price data)
  useEffect(() => {
    marketApi
      .listCompanies()
      .then((data) => setOptions(data.companies.filter((c) => c.hasPrices)))
      .catch(() => setOptions([]));
  }, []);

  const key = `${symbols.join(',')}|${range}`;
  if (state.key !== key) {
    setState({ key, status: symbols.length >= 2 ? 'loading' : 'idle', data: state.data, error: '' });
  }

  useEffect(() => {
    if (symbols.length < 2) return undefined;
    let cancelled = false;
    marketApi
      .compare(symbols, range)
      .then((data) => !cancelled && setState({ key: `${symbols.join(',')}|${range}`, status: 'ready', data, error: '' }))
      .catch((err) => !cancelled && setState({ key: `${symbols.join(',')}|${range}`, status: 'error', data: null, error: getErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [symbols, range]);

  function setSymbols(next) {
    setParams(next.length ? { symbols: next.join(',') } : {}, { replace: true });
  }

  function addCompany(e) {
    e.preventDefault();
    if (!choice || symbols.includes(choice) || symbols.length >= MAX) return;
    setSymbols([...symbols, choice]);
    setChoice('');
  }

  // Colour follows the company (its position when added), never its rank.
  const colorOf = (symbol) => CHART_COLORS.series[symbols.indexOf(symbol)];
  const data = state.status === 'ready' || (state.status === 'loading' && state.data) ? state.data : null;
  const companies = data ? data.companies.filter((c) => symbols.includes(c.symbol)) : [];

  return (
    <>
      <PageHeader
        title="Compare Companies"
        subtitle="Choose 2 to 4 companies to compare their price performance, trading activity and financial figures side by side."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Companies', to: '/companies' }, { label: 'Compare' }]}
      />
      <div className="container page">
        <form className="compare-picker card" onSubmit={addCompany}>
          <div className="compare-picker__chips" aria-label="Selected companies">
            {symbols.length === 0 && <span className="text-muted">No companies selected yet.</span>}
            {symbols.map((s) => (
              <span key={s} className="chip">
                <span className="chip__swatch" style={{ background: colorOf(s) }} aria-hidden="true" />
                {s}
                <button type="button" aria-label={`Remove ${s}`} onClick={() => setSymbols(symbols.filter((x) => x !== s))}>
                  <Icon name="close" size={14} />
                </button>
              </span>
            ))}
          </div>
          <div className="compare-picker__add">
            <label htmlFor="compare-select" className="sr-only">
              Add a company
            </label>
            <select id="compare-select" className="input" value={choice} onChange={(e) => setChoice(e.target.value)} disabled={symbols.length >= MAX}>
              <option value="">{symbols.length >= MAX ? `Maximum ${MAX} companies` : 'Choose a company to add…'}</option>
              {options
                .filter((o) => !symbols.includes(o.symbol))
                .map((o) => (
                  <option key={o.symbol} value={o.symbol}>
                    {o.symbol} — {o.name}
                    {o.isSample ? ' (sample)' : ''}
                  </option>
                ))}
            </select>
            <button type="submit" className="btn btn--primary" disabled={!choice || symbols.length >= MAX}>
              Add
            </button>
          </div>
        </form>

        {symbols.length < 2 && (
          <EmptyState
            icon="swap"
            title={symbols.length === 1 ? 'Add one more company' : 'Choose companies to compare'}
            text="Comparing companies in the same sector (for example two banks) is the most meaningful. Only companies with price data can be compared."
            action={
              symbols.length === 0 && (
                <button type="button" className="btn btn--outline" onClick={() => setSymbols(['ECBL', 'MDBL', 'BFCL'])}>
                  Try an example: three banks / financial companies
                </button>
              )
            }
          />
        )}

        {state.status === 'error' && (
          <Alert type="error" title="Could not compare these companies">
            <p>{state.error}</p>
          </Alert>
        )}
        {state.status === 'loading' && !data && <Loader text="Comparing…" />}

        {symbols.length >= 2 && data && (
          <div className={state.status === 'loading' ? 'is-updating' : undefined}>
            <section className="card company__section">
              <div className="card__header">
                <h2 className="card__title">Relative performance (start of period = 100)</h2>
                <div className="segmented" role="group" aria-label="Comparison range">
                  {RANGES.map((r) => (
                    <button key={r} type="button" className={r === range ? 'active' : ''} aria-pressed={r === range} onClick={() => setRange(r)}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <CompareChart companies={companies} colorOf={colorOf} />
              <p className="chart-help">
                <Icon name="info" size={14} /> A value of 120 means the price is 20% higher than at the start of the period; 90 means 10% lower.
              </p>
            </section>

            <CompareTable companies={companies} colorOf={colorOf} range={range} />
            <DatasetNotice datasets={data.datasets} />
          </div>
        )}
      </div>
    </>
  );
}

function CompareChart({ companies, colorOf }) {
  // Union of all dates, so companies with different trading days still line up.
  const dates = [...new Set(companies.flatMap((c) => c.series.map((p) => p.date)))].sort();
  const datasets = companies.map((c) => {
    const byDate = new Map(c.series.map((p) => [p.date, p.close]));
    const base = c.series[0]?.close;
    return {
      label: c.symbol,
      data: dates.map((d) => (byDate.has(d) && base ? Math.round((byDate.get(d) / base) * 1000) / 10 : null)),
      borderColor: colorOf(c.symbol),
      backgroundColor: colorOf(c.symbol),
      borderWidth: 2,
      pointRadius: 0,
      pointHoverRadius: 5,
      pointHoverBorderColor: '#ffffff',
      pointHoverBorderWidth: 2,
      spanGaps: true,
      tension: 0.15,
    };
  });

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    layout: { padding: { right: 44 } }, // room for end labels
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { position: 'top', align: 'start', labels: { boxWidth: 12, boxHeight: 12, usePointStyle: true, pointStyle: 'rectRounded' } },
      tooltip: { ...tooltipStyle, callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y} (${formatPct(ctx.parsed.y - 100, 1)})` } },
    },
    scales: {
      x: { ...axisStyle, grid: { display: false }, ticks: { ...axisStyle.ticks, maxTicksLimit: 6, maxRotation: 0 } },
      // Axis on the left so the right side is free for the end-of-line labels.
      y: { ...axisStyle, position: 'left' },
    },
  };

  return (
    <div className="compare-chart" role="img" aria-label={`Relative price performance of ${companies.map((c) => c.symbol).join(', ')}`}>
      <Line data={{ labels: dates.map(formatTradeDate), datasets }} options={options} plugins={[endLabelPlugin]} />
    </div>
  );
}

function CompareTable({ companies, colorOf, range }) {
  const rangeChange = (c) => {
    const first = c.series[0]?.close;
    const last = c.series[c.series.length - 1]?.close;
    return first ? ((last - first) / first) * 100 : null;
  };
  const na = <span className="text-muted">Not available</span>;
  const STATUS = { missing: 'Not available', not_meaningful: 'Not meaningful' };
  const ratio = (c, key) => {
    const r = c.latestRatios?.[key];
    if (!r) return na;
    if (r.status !== 'ok') {
      return (
        <span className="text-muted" title={r.reason}>
          {STATUS[r.status] || 'Not available'}
        </span>
      );
    }
    return formatNumber(r.value, 2);
  };
  const metric = (label, render) => ({ label, render });
  const rows = [
    metric('Sector', (c) => c.sector),
    metric('Last price (NPR)', (c) => (c.quote ? formatNumber(c.quote.close, 1) : na)),
    metric('Day change', (c) => (c.quote ? <PriceChange change={c.quote.change} changePct={c.quote.changePct} /> : na)),
    metric(`Change over ${range === 'ALL' ? 'whole dataset' : range}`, (c) => {
      const v = rangeChange(c);
      return v === null ? na : <span className={v >= 0 ? 'text-gain' : 'text-loss'}>{formatPct(v)}</span>;
    }),
    metric('52-week low – high', (c) => (c.stats ? `${formatNumber(c.stats.low52, 1)} – ${formatNumber(c.stats.high52, 1)}` : na)),
    metric('Avg. volume (30 days)', (c) => (c.stats ? formatNumber(c.stats.avgVolume30) : na)),
    metric('Latest fiscal year', (c) => c.latestFinancials?.fiscalYear || na),
    metric('Net profit', (c) => (c.latestFinancials ? formatAmount(c.latestFinancials.netProfit) : na)),
    metric('Shareholders’ equity', (c) => (c.latestFinancials ? formatAmount(c.latestFinancials.totalEquity) : na)),
    metric('Cash dividend', (c) => (c.latestFinancials?.cashDividendPct === null || c.latestFinancials?.cashDividendPct === undefined ? na : `${c.latestFinancials.cashDividendPct}%`)),
    metric('EPS (NPR)', (c) => ratio(c, 'eps')),
    metric('P/E', (c) => ratio(c, 'pe')),
    metric('ROE (%)', (c) => ratio(c, 'roe')),
    metric('ROA (%)', (c) => ratio(c, 'roa')),
    metric('Book value per share (NPR)', (c) => ratio(c, 'bvps')),
    metric('P/B', (c) => ratio(c, 'pb')),
    metric('Dividend yield (%)', (c) => ratio(c, 'dividendYield')),
  ];

  return (
    <section className="card company__section">
      <h2 className="card__title">Comparison table</h2>
      <div className="data-table">
        <table className="compare-table">
          <thead>
            <tr>
              <th scope="col">Measure</th>
              {companies.map((c) => (
                <th key={c.symbol} scope="col">
                  <span className="chip__swatch" style={{ background: colorOf(c.symbol) }} aria-hidden="true" />
                  <Link to={`/companies/${c.symbol}`}>{c.symbol}</Link> {c.isSample && <SampleBadge />}
                  <small>{c.name}</small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                {companies.map((c) => (
                  <td key={c.symbol}>{row.render(c)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="chart-help">
        Ratios use each company’s latest fiscal year and latest stored price. Hover over “Not meaningful” to see why. Compare companies from the same sector for meaningful results —{' '}
        <Link to={`/analysis/fundamental?symbol=${companies[0]?.symbol || ''}`}>open the full fundamental analysis</Link>.
      </p>
    </section>
  );
}
