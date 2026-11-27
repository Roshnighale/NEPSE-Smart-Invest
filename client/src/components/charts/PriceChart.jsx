import { useEffect, useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import { CHART_COLORS, axisStyle, tooltipStyle } from './chartSetup';
import { marketApi } from '../../api/marketApi';
import { getErrorMessage } from '../../api/axios';
import { Alert, Loader } from '../common/Feedback';
import { formatNumber, formatPct, formatTradeDate } from '../../utils/format';

const RANGES = ['1M', '3M', '6M', '1Y', 'ALL'];

/*
 * Closing-price line chart with a separate volume chart underneath
 * (two charts sharing the same dates — never one chart with two y-axes).
 * Hovering shows open, high, low, close and volume for that day.
 */
export default function PriceChart({ symbol, initialRange = '6M' }) {
  const [range, setRange] = useState(initialRange);
  const [state, setState] = useState({ key: '', status: 'loading', prices: [], error: '' });

  const key = `${symbol}-${range}`;
  if (state.key !== key && state.status !== 'loading') {
    setState({ key, status: 'loading', prices: state.prices, error: '' });
  }

  useEffect(() => {
    let cancelled = false;
    marketApi
      .getPrices(symbol, range)
      .then((data) => !cancelled && setState({ key: `${symbol}-${range}`, status: 'ready', prices: data.prices, error: '' }))
      .catch((err) => !cancelled && setState({ key: `${symbol}-${range}`, status: 'error', prices: [], error: getErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [symbol, range]);

  const prices = state.prices;
  const labels = prices.map((p) => formatTradeDate(p.date));
  const first = prices[0]?.close;
  const last = prices[prices.length - 1]?.close;
  const rangeChange = first ? ((last - first) / first) * 100 : null;

  const sharedX = {
    ...axisStyle,
    ticks: { ...axisStyle.ticks, maxTicksLimit: 6, maxRotation: 0, autoSkip: true },
    grid: { display: false },
  };

  const priceData = {
    labels,
    datasets: [
      {
        label: 'Closing price (NPR)',
        data: prices.map((p) => p.close),
        borderColor: CHART_COLORS.price,
        backgroundColor: CHART_COLORS.priceFill,
        borderWidth: 2,
        fill: true,
        pointRadius: 0,
        pointHoverRadius: 5,
        pointHoverBorderWidth: 2,
        pointHoverBorderColor: '#ffffff',
        pointHoverBackgroundColor: CHART_COLORS.price,
        tension: 0.15,
      },
    ],
  };

  const priceOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false }, // single series — the heading names it
      tooltip: {
        ...tooltipStyle,
        displayColors: false,
        callbacks: {
          label: (ctx) => {
            const p = prices[ctx.dataIndex];
            return [
              `Close: NPR ${formatNumber(p.close, 1)}`,
              `Open: ${formatNumber(p.open, 1)}   High: ${formatNumber(p.high, 1)}   Low: ${formatNumber(p.low, 1)}`,
              `Volume: ${formatNumber(p.volume)} shares`,
            ];
          },
        },
      },
    },
    scales: {
      x: { ...sharedX, ticks: { ...sharedX.ticks, display: false } },
      y: { ...axisStyle, position: 'right', ticks: { ...axisStyle.ticks, callback: (v) => formatNumber(v) } },
    },
  };

  const volumeData = {
    labels,
    datasets: [
      {
        label: 'Volume (shares)',
        data: prices.map((p) => p.volume),
        backgroundColor: CHART_COLORS.volume,
        borderRadius: { topLeft: 2, topRight: 2 },
        barPercentage: 0.9,
        categoryPercentage: 1,
      },
    ],
  };

  const volumeOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: { ...tooltipStyle, displayColors: false, callbacks: { label: (ctx) => `Volume: ${formatNumber(ctx.parsed.y)} shares` } },
    },
    scales: {
      x: sharedX,
      y: {
        ...axisStyle,
        position: 'right',
        ticks: { ...axisStyle.ticks, maxTicksLimit: 3, callback: (v) => (v >= 1000 ? `${formatNumber(v / 1000)}k` : v) },
      },
    },
  };

  return (
    <div className="price-chart">
      <div className="price-chart__toolbar">
        <div className="segmented" role="group" aria-label="Chart range">
          {RANGES.map((r) => (
            <button key={r} type="button" className={r === range ? 'active' : ''} aria-pressed={r === range} onClick={() => setRange(r)}>
              {r}
            </button>
          ))}
        </div>
        {state.status === 'ready' && rangeChange !== null && (
          <p className="price-chart__summary">
            {range === 'ALL' ? 'Whole dataset' : `Last ${range}`}: NPR {formatNumber(first, 1)} → NPR {formatNumber(last, 1)}{' '}
            <span className={rangeChange >= 0 ? 'text-gain' : 'text-loss'}>({formatPct(rangeChange)})</span>
          </p>
        )}
      </div>

      {state.status === 'error' && (
        <Alert type="error" title="Could not load prices">
          <p>{state.error}</p>
        </Alert>
      )}
      {state.status === 'loading' && prices.length === 0 && <Loader text="Loading chart…" />}

      {prices.length > 0 && state.status !== 'error' && (
        <div className={state.status === 'loading' ? 'is-updating' : undefined}>
          <h3 className="price-chart__label">Closing price (NPR)</h3>
          <div className="price-chart__price" role="img" aria-label={`Closing price chart for ${symbol}, ${labels[0]} to ${labels[labels.length - 1]}`}>
            <Line data={priceData} options={priceOptions} />
          </div>
          <h3 className="price-chart__label">Volume (shares traded)</h3>
          <div className="price-chart__volume" role="img" aria-label={`Daily volume chart for ${symbol}`}>
            <Bar data={volumeData} options={volumeOptions} />
          </div>
        </div>
      )}
    </div>
  );
}
