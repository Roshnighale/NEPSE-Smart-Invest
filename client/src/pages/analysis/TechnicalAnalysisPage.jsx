import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Chart, Line } from 'react-chartjs-2';
import PageHeader from '../../components/common/PageHeader';
import Icon from '../../components/common/Icon';
import { Alert, Disclaimer, EmptyState, Loader } from '../../components/common/Feedback';
import { DatasetNotice, SampleBadge } from '../../components/market/MarketBits';
import { CHART_COLORS, axisStyle, tooltipStyle } from '../../components/charts/chartSetup';
import { analysisApi, marketApi } from '../../api/marketApi';
import { getErrorMessage } from '../../api/axios';
import { formatNumber, formatTradeDate } from '../../utils/format';

/*
 * /analysis/technical?symbol=ECBL&range=6M
 * Apply MA, EMA, RSI, MACD and Bollinger Bands to stored historical prices.
 * All calculations happen on the server (unit-tested); this page draws them
 * and explains each indicator.
 */

const RANGES = ['3M', '6M', '1Y', 'ALL'];
const DEFAULTS = { smaPeriod: 20, emaPeriod: 20, rsiPeriod: 14, macdFast: 12, macdSlow: 26, macdSignal: 9, bbPeriod: 20, bbStdDev: 2 };
const LIMITS = {
  smaPeriod: [2, 200, 'SMA period'],
  emaPeriod: [2, 200, 'EMA period'],
  rsiPeriod: [2, 50, 'RSI period'],
  macdFast: [2, 50, 'MACD fast'],
  macdSlow: [3, 100, 'MACD slow'],
  macdSignal: [2, 50, 'MACD signal'],
  bbPeriod: [5, 100, 'Bollinger period'],
  bbStdDev: [1, 3, 'Std. deviations'],
};

// Validated categorical slots 1–4 (see chartSetup.js)
const [C_CLOSE, C_SMA, C_EMA, C_BB] = CHART_COLORS.series;
const C_GAIN = 'rgba(15, 138, 79, 0.55)';
const C_LOSS = 'rgba(198, 47, 47, 0.55)';

const toneLabel = { positive: 'Positive reading', negative: 'Negative reading', neutral: 'Neutral reading' };
const toneIcon = { positive: 'arrowRight', negative: 'alert', neutral: 'info' };

export default function TechnicalAnalysisPage() {
  const [params, setParams] = useSearchParams();
  const symbol = (params.get('symbol') || '').toUpperCase();
  const range = RANGES.includes((params.get('range') || '').toUpperCase()) ? params.get('range').toUpperCase() : '6M';

  const [companies, setCompanies] = useState([]);
  const [settings, setSettings] = useState(DEFAULTS); // applied
  const [draft, setDraft] = useState(DEFAULTS); // being edited
  const [settingsError, setSettingsError] = useState('');
  const [show, setShow] = useState({ sma: true, ema: true, bb: true });
  const [state, setState] = useState({ key: '', status: 'idle', data: null, error: '' });

  useEffect(() => {
    marketApi
      .listCompanies()
      .then((d) => setCompanies(d.companies.filter((c) => c.hasPrices)))
      .catch(() => setCompanies([]));
  }, []);

  const key = `${symbol}|${range}|${JSON.stringify(settings)}`;
  if (state.key !== key) {
    setState({ key, status: symbol ? 'loading' : 'idle', data: state.data, error: '' });
  }

  useEffect(() => {
    if (!symbol) return undefined;
    let cancelled = false;
    const thisKey = `${symbol}|${range}|${JSON.stringify(settings)}`;
    analysisApi
      .technical(symbol, range, settings)
      .then((data) => !cancelled && setState({ key: thisKey, status: 'ready', data, error: '' }))
      .catch((err) => !cancelled && setState({ key: thisKey, status: 'error', data: null, error: getErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [symbol, range, settings]);

  function update(next) {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p, { replace: true });
  }

  function applySettings(e) {
    e.preventDefault();
    for (const [name, [min, max, label]] of Object.entries(LIMITS)) {
      const v = Number(draft[name]);
      const whole = name !== 'bbStdDev';
      if (!Number.isFinite(v) || v < min || v > max || (whole && !Number.isInteger(v))) {
        setSettingsError(`${label} must be ${whole ? 'a whole number ' : ''}from ${min} to ${max}.`);
        return;
      }
    }
    if (Number(draft.macdFast) >= Number(draft.macdSlow)) {
      setSettingsError('MACD fast period must be smaller than the slow period.');
      return;
    }
    setSettingsError('');
    setSettings(Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, Number(v)])));
  }

  function resetSettings() {
    setDraft(DEFAULTS);
    setSettings(DEFAULTS);
    setSettingsError('');
  }

  const data = state.data && state.data.company?.symbol === symbol ? state.data : null;

  return (
    <>
      <PageHeader
        title="Technical Analysis"
        subtitle="Apply Moving Averages, EMA, RSI, MACD and Bollinger Bands to historical NEPSE prices — and learn what each indicator is telling you."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Analysis' }, { label: 'Technical' }]}
      />
      <div className="container page">
        {/* ---------- Controls ---------- */}
        <section className="card ta-controls">
          <div className="ta-controls__row">
            <label className="ta-field">
              <span>Company</span>
              <select className="input" value={symbol} onChange={(e) => update({ symbol: e.target.value })}>
                <option value="">Choose a company…</option>
                {companies.map((c) => (
                  <option key={c.symbol} value={c.symbol}>
                    {c.symbol} — {c.name}
                    {c.isSample ? ' (sample)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <div className="ta-field">
              <span>Period shown</span>
              <div className="segmented" role="group" aria-label="Range">
                {RANGES.map((r) => (
                  <button key={r} type="button" className={r === range ? 'active' : ''} aria-pressed={r === range} onClick={() => update({ range: r })}>
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <fieldset className="ta-field ta-toggles">
              <legend>Show on price chart</legend>
              <label className="checkbox">
                <input type="checkbox" checked={show.sma} onChange={(e) => setShow({ ...show, sma: e.target.checked })} />
                <span>SMA({settings.smaPeriod})</span>
              </label>
              <label className="checkbox">
                <input type="checkbox" checked={show.ema} onChange={(e) => setShow({ ...show, ema: e.target.checked })} />
                <span>EMA({settings.emaPeriod})</span>
              </label>
              <label className="checkbox">
                <input type="checkbox" checked={show.bb} onChange={(e) => setShow({ ...show, bb: e.target.checked })} />
                <span>Bollinger Bands</span>
              </label>
            </fieldset>
          </div>

          <details className="ta-settings">
            <summary>Indicator settings (periods)</summary>
            <form onSubmit={applySettings} noValidate>
              <div className="ta-settings__grid">
                {Object.entries(LIMITS).map(([name, [min, max, label]]) => (
                  <label key={name} className="ta-field">
                    <span>{label}</span>
                    <input
                      className="input"
                      type="number"
                      min={min}
                      max={max}
                      step={name === 'bbStdDev' ? 0.5 : 1}
                      value={draft[name]}
                      onChange={(e) => setDraft({ ...draft, [name]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
              {settingsError && <Alert type="error">{settingsError}</Alert>}
              <div className="button-row">
                <button type="submit" className="btn btn--primary btn--sm">
                  Apply settings
                </button>
                <button type="button" className="btn btn--outline btn--sm" onClick={resetSettings}>
                  Reset to standard (20 / 20 / 14 / 12-26-9 / 20, 2)
                </button>
              </div>
            </form>
          </details>
        </section>

        {!symbol && (
          <EmptyState
            icon="chart"
            title="Choose a company to analyse"
            text="Indicators are calculated from the stored historical prices of the selected company."
            action={
              <button type="button" className="btn btn--primary" onClick={() => update({ symbol: 'ECBL' })}>
                Try an example: ECBL
              </button>
            }
          />
        )}

        {state.status === 'error' && (
          <Alert type="error" title="Could not calculate indicators">
            <p>{state.error}</p>
          </Alert>
        )}
        {state.status === 'loading' && !data && <Loader text="Calculating indicators…" />}

        {data && (
          <div className={state.status === 'loading' ? 'is-updating' : undefined}>
            <div className="ta-title">
              <h2>
                {data.company.symbol} — {data.company.name} {data.company.isSample && <SampleBadge />}
              </h2>
              <Link to={`/companies/${data.company.symbol}`}>Company profile →</Link>
            </div>
            <DatasetNotice datasets={data.datasets} compact />

            <Readings signals={data.signals} longTerm={data.longTerm} />

            <PricePanel data={data} show={show} />
            <RsiPanel data={data} />
            <MacdPanel data={data} />
            <LatestTable data={data} />
          </div>
        )}

        <Disclaimer compact />
      </div>
    </>
  );
}

/* ---------- Plain-language readings ---------- */
function Readings({ signals, longTerm }) {
  return (
    <section className="ta-readings" aria-label="What the indicators show">
      <h2 className="ta-section-title">What the indicators show today</h2>
      <p className="text-muted ta-note">Educational descriptions of the latest values — not buy or sell recommendations.</p>
      <div className="ta-readings__grid">
        {signals.map((s) => (
          <article key={s.indicator} className={`reading reading--${s.tone}`}>
            <p className="reading__head">
              <span className="reading__indicator">{s.indicator}</span>
              <span className="reading__tone">
                <Icon name={toneIcon[s.tone]} size={12} /> {toneLabel[s.tone]}
              </span>
            </p>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </article>
        ))}
        <article className="reading reading--neutral">
          <p className="reading__head">
            <span className="reading__indicator">Long-term trend (50 vs 200-day SMA)</span>
          </p>
          {longTerm.available ? (
            <>
              <h3>
                50-day SMA ({formatNumber(longTerm.sma50, 1)}) is {longTerm.above ? 'above' : 'below'} the 200-day SMA ({formatNumber(longTerm.sma200, 1)})
              </h3>
              <p>
                {longTerm.recentCross
                  ? `A ${longTerm.recentCross.type === 'golden' ? 'golden cross' : 'death cross'} happened on ${formatTradeDate(longTerm.recentCross.date)}.`
                  : `No crossover in the last 20 trading days. ${longTerm.above ? 'This arrangement is usually read as a long-term uptrend.' : 'This arrangement is usually read as a long-term downtrend.'}`}
              </p>
            </>
          ) : (
            <p>Needs at least 200 trading days of history (this company has {longTerm.have}).</p>
          )}
        </article>
      </div>
    </section>
  );
}

/* ---------- Shared chart pieces ---------- */
function baseOptions(extra = {}) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { position: 'top', align: 'start', labels: { boxWidth: 12, boxHeight: 12, usePointStyle: true, pointStyle: 'rectRounded', filter: (item) => !item.text.startsWith('_') } },
      tooltip: { ...tooltipStyle, filter: (item) => !item.dataset.label.startsWith('_') },
    },
    scales: {
      x: { ...axisStyle, grid: { display: false }, ticks: { ...axisStyle.ticks, maxTicksLimit: 6, maxRotation: 0 } },
      y: { ...axisStyle, position: 'right' },
    },
    ...extra,
  };
}

const line = (label, data, color, opts = {}) => ({
  type: 'line',
  label,
  data,
  borderColor: color,
  backgroundColor: color,
  borderWidth: 2,
  pointRadius: 0,
  pointHoverRadius: 4,
  pointHoverBorderColor: '#ffffff',
  pointHoverBorderWidth: 2,
  spanGaps: false,
  tension: 0.1,
  ...opts,
});

function IndicatorHelp({ title, formula, children, lesson }) {
  return (
    <details className="ta-help">
      <summary>
        <Icon name="info" size={14} /> About {title}
      </summary>
      <code className="ta-help__formula">{formula}</code>
      <p>{children}</p>
      <Link to={lesson}>Read the full lesson →</Link>
    </details>
  );
}

/* ---------- Price + overlays ---------- */
function PricePanel({ data, show }) {
  const { series, settings } = data;
  const labels = series.dates.map(formatTradeDate);
  const datasets = [line('Close', series.close, C_CLOSE, { borderWidth: 2.5 })];
  if (show.sma) datasets.push(line(`SMA(${settings.smaPeriod})`, series.sma, C_SMA, { borderWidth: 1.75 }));
  if (show.ema) datasets.push(line(`EMA(${settings.emaPeriod})`, series.ema, C_EMA, { borderWidth: 1.75 }));
  if (show.bb) {
    datasets.push(line(`Bollinger upper`, series.bbUpper, C_BB, { borderWidth: 1.25, borderDash: [5, 4] }));
    datasets.push(line(`Bollinger middle (SMA ${settings.bbPeriod})`, series.bbMiddle, C_BB, { borderWidth: 1, borderDash: [2, 3] }));
    datasets.push(line(`Bollinger lower`, series.bbLower, C_BB, { borderWidth: 1.25, borderDash: [5, 4], fill: '-2', backgroundColor: 'rgba(237, 161, 0, 0.08)' }));
  }
  const options = baseOptions();
  options.plugins.tooltip.callbacks = { label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y === null ? '—' : formatNumber(ctx.parsed.y, 1)}` };

  return (
    <section className="card ta-panel">
      <h2 className="card__title">Price with moving averages and Bollinger Bands</h2>
      <div className="ta-chart ta-chart--price" role="img" aria-label={`Price chart for ${data.company.symbol} with selected indicators`}>
        <Line data={{ labels, datasets }} options={options} />
      </div>
      <div className="ta-help-row">
        <IndicatorHelp title="Moving Averages" formula={`SMA(n) = sum of last n closes ÷ n     EMA = Close × k + EMA(yesterday) × (1 − k),  k = 2 ÷ (n + 1)`} lesson="/learn/technical-analysis/moving-average">
          Moving averages smooth daily noise to show the trend. The EMA reacts faster because it gives recent prices more weight. Price above a rising average is usually read as an uptrend.
        </IndicatorHelp>
        <IndicatorHelp title="Bollinger Bands" formula={`Middle = SMA(${settings.bbPeriod})    Upper / Lower = Middle ± ${settings.bbStdDev} × standard deviation`} lesson="/learn/technical-analysis/bollinger-bands">
          The bands widen when prices are volatile and narrow when they are calm. A very narrow band (squeeze) often comes before a larger move.
        </IndicatorHelp>
      </div>
    </section>
  );
}

/* ---------- RSI ---------- */
function RsiPanel({ data }) {
  const { series, settings } = data;
  const labels = series.dates.map(formatTradeDate);
  const constant = (v) => series.dates.map(() => v);
  const options = baseOptions();
  options.scales.y = { ...options.scales.y, min: 0, max: 100, ticks: { ...axisStyle.ticks, stepSize: 10, autoSkip: false, callback: (v) => ([0, 30, 50, 70, 100].includes(v) ? v : '') } };
  options.plugins.legend.display = false; // single series — the heading names it
  options.plugins.tooltip.callbacks = { label: (ctx) => ` RSI: ${ctx.parsed.y === null ? '—' : ctx.parsed.y.toFixed(1)}` };

  return (
    <section className="card ta-panel">
      <h2 className="card__title">
        RSI({settings.rsiPeriod}) <small className="text-muted">— dashed lines at 70 (overbought) and 30 (oversold)</small>
      </h2>
      <div className="ta-chart ta-chart--small" role="img" aria-label={`RSI chart for ${data.company.symbol}`}>
        <Line
          data={{
            labels,
            datasets: [
              line(`RSI(${settings.rsiPeriod})`, series.rsi, C_CLOSE),
              line('_70', constant(70), '#9aa3b0', { borderWidth: 1, borderDash: [6, 4], pointHoverRadius: 0 }),
              line('_30', constant(30), '#9aa3b0', { borderWidth: 1, borderDash: [6, 4], pointHoverRadius: 0 }),
            ],
          }}
          options={options}
        />
      </div>
      <IndicatorHelp title="RSI" formula="RSI = 100 − 100 ÷ (1 + RS),   RS = average gain ÷ average loss (Wilder's smoothing)" lesson="/learn/technical-analysis/rsi">
        RSI measures momentum on a 0–100 scale. Above 70 means prices rose quickly (overbought); below 30 means they fell quickly (oversold). These are warnings, not automatic signals.
      </IndicatorHelp>
    </section>
  );
}

/* ---------- MACD ---------- */
function MacdPanel({ data }) {
  const { series, settings } = data;
  const labels = series.dates.map(formatTradeDate);
  const options = baseOptions();
  options.plugins.tooltip.callbacks = { label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y === null ? '—' : ctx.parsed.y.toFixed(2)}` };

  const datasets = [
    line('MACD line', series.macd, C_CLOSE),
    line(`Signal (${settings.macdSignal})`, series.signal, C_SMA),
    {
      type: 'bar',
      label: 'Histogram (MACD − signal)',
      data: series.histogram,
      backgroundColor: series.histogram.map((v) => (v === null ? 'transparent' : v >= 0 ? C_GAIN : C_LOSS)),
      borderRadius: 2,
      barPercentage: 0.9,
      categoryPercentage: 1,
      order: 3,
    },
  ];

  return (
    <section className="card ta-panel">
      <h2 className="card__title">
        MACD({settings.macdFast}, {settings.macdSlow}, {settings.macdSignal})
      </h2>
      <div className="ta-chart ta-chart--small" role="img" aria-label={`MACD chart for ${data.company.symbol}`}>
        <Chart type="bar" data={{ labels, datasets }} options={options} />
      </div>
      <IndicatorHelp
        title="MACD"
        formula={`MACD = EMA(${settings.macdFast}) − EMA(${settings.macdSlow})    Signal = EMA(${settings.macdSignal}) of MACD    Histogram = MACD − Signal`}
        lesson="/learn/technical-analysis/macd"
      >
        MACD crossing above its signal line suggests strengthening upward momentum; crossing below suggests downward momentum. Green bars mean MACD is above the signal line, red bars below.
      </IndicatorHelp>
    </section>
  );
}

/* ---------- Latest values (table view) ---------- */
function LatestTable({ data }) {
  const { latest, settings } = data;
  const rows = useMemo(
    () => [
      ['Closing price', formatNumber(latest.close, 1), 'Last day in the dataset'],
      [`SMA(${settings.smaPeriod})`, latest.sma === null ? '—' : formatNumber(latest.sma, 2), 'Simple moving average'],
      [`EMA(${settings.emaPeriod})`, latest.ema === null ? '—' : formatNumber(latest.ema, 2), 'Exponential moving average'],
      [`RSI(${settings.rsiPeriod})`, latest.rsi === null ? '—' : latest.rsi.toFixed(2), '0–100 momentum'],
      ['MACD line', latest.macd === null ? '—' : latest.macd.toFixed(3), `EMA(${settings.macdFast}) − EMA(${settings.macdSlow})`],
      ['Signal line', latest.signal === null ? '—' : latest.signal.toFixed(3), `EMA(${settings.macdSignal}) of MACD`],
      ['Histogram', latest.histogram === null ? '—' : latest.histogram.toFixed(3), 'MACD − signal'],
      ['Bollinger upper / middle / lower', latest.bbUpper === null ? '—' : `${formatNumber(latest.bbUpper, 2)} / ${formatNumber(latest.bbMiddle, 2)} / ${formatNumber(latest.bbLower, 2)}`, `${settings.bbPeriod}-day, ±${settings.bbStdDev} SD`],
      ['%B and band width', latest.percentB === null ? '—' : `${latest.percentB.toFixed(3)} · ${latest.bandwidthPct}%`, '0 = lower band, 1 = upper band'],
    ],
    [latest, settings],
  );

  return (
    <section className="card ta-panel">
      <h2 className="card__title">Latest values — {formatTradeDate(latest.date)}</h2>
      <div className="data-table">
        <table>
          <thead>
            <tr>
              <th scope="col">Indicator</th>
              <th scope="col" className="num">
                Value
              </th>
              <th scope="col">Meaning</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, value, meaning]) => (
              <tr key={name}>
                <td>{name}</td>
                <td className="num">
                  <strong>{value}</strong>
                </td>
                <td className="text-muted">{meaning}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="chart-help">Calculated on all {data.tradingDaysUsed} stored trading days, so indicators are fully “warmed up” at the start of the chart.</p>
    </section>
  );
}
