import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Doughnut, Line } from 'react-chartjs-2';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Icon from '../../components/common/Icon';
import Modal from '../../components/common/Modal';
import { Alert, Disclaimer, EmptyState, Loader } from '../../components/common/Feedback';
import { SampleBadge } from '../../components/market/MarketBits';
import { CHART_COLORS, axisStyle, tooltipStyle } from '../../components/charts/chartSetup';
import { tradingApi } from '../../api/tradingApi';
import { getErrorMessage } from '../../api/axios';
import { formatNPR, formatNumber, formatPct } from '../../utils/format';

/*
 * /portfolio — virtual portfolio overview: value, profit/loss, performance
 * history, allocation by sector and detailed holdings. Also lets the user
 * reset the portfolio to the starting capital.
 */
const npr2 = (v) => formatNPR(v, { decimals: 2 });
const signed = (v) => `${v >= 0 ? '+' : '−'}${npr2(Math.abs(v))}`;
const pointTime = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const MAX_SLICES = 7;

export default function PortfolioPage() {
  const [state, setState] = useState({ status: 'loading', account: null, performance: null, allocation: null, error: '' });
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState('');
  const [resetting, setResetting] = useState(false);
  const [message, setMessage] = useState(null);

  const load = useCallback(() => {
    Promise.all([tradingApi.account(), tradingApi.performance()])
      .then(([account, perf]) => setState({ status: 'ready', account, performance: perf.performance, allocation: perf.allocation, error: '' }))
      .catch((err) => setState((s) => ({ ...s, status: 'error', error: getErrorMessage(err) })));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function doReset() {
    setResetting(true);
    try {
      const data = await tradingApi.reset();
      setMessage({ type: 'success', text: data.message });
      setResetOpen(false);
      setResetText('');
      load();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setResetting(false);
    }
  }

  const { account, performance, allocation } = state;

  return (
    <>
      <PageHeader
        title="My Virtual Portfolio"
        subtitle="Track the value, profit and allocation of your practice investments. All figures use virtual money and the latest stored dataset prices."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Portfolio' }]}
      />
      <div className="container page">
        {state.status === 'loading' && <Loader text="Loading your portfolio…" />}
        {state.status === 'error' && (
          <Alert type="error" title="Could not load your portfolio">
            <p>{state.error}</p>
          </Alert>
        )}
        {message && (
          <Alert type={message.type}>
            <p>{message.text}</p>
          </Alert>
        )}

        {account && (
          <>
            <section className="grid grid--4 trade-summary" aria-label="Portfolio summary">
              <StatCard icon="chart" label="Total value" value={npr2(account.totalValue)} note={`Started with ${formatNPR(account.initialCapital)}`} />
              <StatCard
                icon="target"
                label="Total return"
                value={signed(account.totalReturn)}
                note={`${formatPct(account.totalReturnPct)} since start`}
                tone={account.totalReturn >= 0 ? 'green' : 'red'}
              />
              <StatCard icon="wallet" label="Cash" value={npr2(account.cash)} note={`${((account.cash / account.totalValue) * 100).toFixed(1)}% of total value`} tone="blue" />
              <StatCard icon="pie" label="Holdings value" value={npr2(account.marketValue)} note={`Cost ${npr2(account.investedCost)}`} tone="gold" />
            </section>
            <section className="grid grid--3 trade-summary" aria-label="Profit and loss">
              <StatCard icon="bars" label="Unrealized P/L" value={signed(account.unrealizedPL)} note="On shares you still hold" tone={account.unrealizedPL >= 0 ? 'green' : 'red'} />
              <StatCard icon="check" label="Realized P/L" value={signed(account.realizedPL)} note="From completed sells, after fees and tax" tone={account.realizedPL >= 0 ? 'green' : 'red'} />
              <StatCard icon="calculator" label="Fees and tax paid" value={npr2(account.totalFeesPaid)} note="Commission, SEBON, DP and CGT" tone="grey" />
            </section>

            <div className="portfolio-charts">
              <PerformanceChart performance={performance} />
              <AllocationChart allocation={allocation} />
            </div>

            <Holdings account={account} />

            <div className="explorer-footer">
              <Link to="/trade" className="btn btn--primary">
                <Icon name="wallet" size={16} /> Trade
              </Link>
              <Link to="/transactions" className="btn btn--outline">
                Transaction history
              </Link>
              <Link to="/journal/new" className="btn btn--outline">
                <Icon name="journal" size={16} /> Write a journal entry
              </Link>
              <button type="button" className="btn btn--outline btn--danger-outline" onClick={() => setResetOpen(true)}>
                Reset portfolio
              </button>
            </div>
            <p className="chart-help">{account.feeNote}</p>
          </>
        )}

        <Disclaimer compact />
      </div>

      <Modal
        open={resetOpen}
        title="Reset your virtual portfolio?"
        onClose={() => {
          setResetOpen(false);
          setResetText('');
        }}
        busy={resetting}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setResetOpen(false)} disabled={resetting}>
              Cancel
            </button>
            <button type="button" className="btn btn--sell" disabled={resetText !== 'RESET' || resetting} onClick={doReset}>
              {resetting ? 'Resetting…' : 'Reset portfolio'}
            </button>
          </>
        }
      >
        <p>
          This permanently deletes all your virtual holdings, transactions and performance history, and gives you{' '}
          <strong>{account ? formatNPR(account.initialCapital) : 'the starting capital'}</strong> of fresh virtual cash. Your lessons, watchlist and journal are not affected.
        </p>
        <label className="form-group">
          <span className="form-label">
            Type <strong>RESET</strong> to confirm
          </span>
          <input className="input" value={resetText} onChange={(e) => setResetText(e.target.value)} autoComplete="off" />
        </label>
      </Modal>
    </>
  );
}

function PerformanceChart({ performance }) {
  const points = performance.points;
  const labels = points.map((p) => pointTime.format(new Date(p.at)));
  const values = points.map((p) => p.totalValue);
  const reasonLabel = { start: 'Start', trade: 'After a trade', daily: 'Daily check' };

  const data = {
    labels,
    datasets: [
      {
        label: 'Total value',
        data: values,
        borderColor: CHART_COLORS.price,
        backgroundColor: CHART_COLORS.priceFill,
        fill: true,
        borderWidth: 2,
        pointRadius: points.length > 40 ? 0 : 3,
        pointHoverRadius: 6,
        pointBackgroundColor: CHART_COLORS.price,
        tension: 0.1,
      },
      {
        label: '_start',
        data: points.map(() => performance.initialCapital),
        borderColor: CHART_COLORS.neutral,
        borderDash: [6, 4],
        borderWidth: 1,
        pointRadius: 0,
        pointHoverRadius: 0,
      },
    ],
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        ...tooltipStyle,
        displayColors: false,
        filter: (item) => item.datasetIndex === 0,
        callbacks: {
          label: (ctx) => {
            const p = points[ctx.dataIndex];
            return [`Total value: ${npr2(p.totalValue)}`, `Cash: ${npr2(p.cash)} · Holdings: ${npr2(p.marketValue)}`, reasonLabel[p.reason]];
          },
        },
      },
    },
    scales: {
      x: { ...axisStyle, grid: { display: false }, ticks: { ...axisStyle.ticks, maxTicksLimit: 6, maxRotation: 0 } },
      y: {
        ...axisStyle,
        position: 'right',
        // Show at least ±2% around the starting capital so small changes (e.g. fees) are not exaggerated
        suggestedMin: performance.initialCapital * 0.98,
        suggestedMax: performance.initialCapital * 1.02,
        ticks: { ...axisStyle.ticks, callback: (v) => formatNumber(v) },
      },
    },
  };

  return (
    <section className="card">
      <h2 className="card__title">Portfolio value over time</h2>
      {points.length < 2 ? (
        <EmptyState icon="chart" title="Not enough history yet" text="A point is added after every trade and once a day when you open this page." />
      ) : (
        <div className="portfolio-chart" role="img" aria-label="Line chart of total portfolio value over time">
          <Line data={data} options={options} />
        </div>
      )}
      <p className="chart-help">Dashed line = starting capital. Values use the latest stored dataset prices at each moment.</p>
    </section>
  );
}

function AllocationChart({ allocation }) {
  // Sectors in fixed palette order; anything beyond 7 sectors folds into "Other".
  const sectors = allocation.sectors;
  const main = sectors.slice(0, MAX_SLICES);
  const rest = sectors.slice(MAX_SLICES);
  const slices = [
    ...main.map((s, i) => ({ ...s, color: CHART_COLORS.allocation[i] })),
    ...(rest.length ? [{ name: 'Other sectors', value: rest.reduce((a, s) => a + s.value, 0), pct: rest.reduce((a, s) => a + s.pct, 0), color: CHART_COLORS.neutralLight }] : []),
    { name: 'Cash', value: allocation.cash.value, pct: allocation.cash.pct, color: CHART_COLORS.neutral },
  ].filter((s) => s.value > 0);

  const data = {
    labels: slices.map((s) => s.name),
    datasets: [{ data: slices.map((s) => s.value), backgroundColor: slices.map((s) => s.color), borderColor: '#ffffff', borderWidth: 2, hoverOffset: 6 }],
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '62%',
    animation: false,
    plugins: {
      legend: { display: false }, // the table next to the chart is the legend
      tooltip: { ...tooltipStyle, callbacks: { label: (ctx) => ` ${ctx.label}: ${npr2(ctx.parsed)} (${slices[ctx.dataIndex].pct.toFixed(1)}%)` } },
    },
  };

  return (
    <section className="card">
      <h2 className="card__title">Allocation by sector</h2>
      <div className="allocation">
        <div className="allocation__chart" role="img" aria-label="Doughnut chart of portfolio allocation by sector and cash">
          <Doughnut data={data} options={options} />
        </div>
        <table className="allocation__table">
          <thead>
            <tr>
              <th scope="col">Sector</th>
              <th scope="col" className="num">Value</th>
              <th scope="col" className="num">Share</th>
            </tr>
          </thead>
          <tbody>
            {slices.map((s) => (
              <tr key={s.name}>
                <td>
                  <span className="chip__swatch" style={{ background: s.color }} aria-hidden="true" />
                  {s.name}
                </td>
                <td className="num">{formatNumber(s.value, 0)}</td>
                <td className="num">{s.pct.toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sectors.length === 1 && <p className="chart-help">All your shares are in one sector. See the Diversification lesson for why spreading across sectors reduces risk.</p>}
    </section>
  );
}

function Holdings({ account }) {
  if (account.holdings.length === 0) {
    return (
      <section className="card company__section">
        <EmptyState
          icon="wallet"
          title="You have no holdings yet"
          text="Your virtual cash is waiting. Buy shares on the trading page to build your portfolio."
          action={
            <Link to="/trade?symbol=ECBL" className="btn btn--primary">
              Start trading
            </Link>
          }
        />
      </section>
    );
  }
  return (
    <section className="card company__section">
      <h2 className="card__title">Holdings</h2>
      <div className="data-table">
        <table>
          <thead>
            <tr>
              <th scope="col">Company</th>
              <th scope="col">Sector</th>
              <th scope="col" className="num">Shares</th>
              <th scope="col" className="num">Avg. cost</th>
              <th scope="col" className="num">Price</th>
              <th scope="col" className="num">Day</th>
              <th scope="col" className="num">Value</th>
              <th scope="col" className="num">Weight</th>
              <th scope="col" className="num">Unrealized P/L</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {account.holdings.map((h) => (
              <tr key={h.symbol}>
                <td>
                  <Link to={`/companies/${h.symbol}`} className="symbol-link">
                    {h.symbol}
                  </Link>{' '}
                  {h.isSample && <SampleBadge />}
                </td>
                <td className="text-muted">{h.sector}</td>
                <td className="num">{formatNumber(h.quantity)}</td>
                <td className="num">{formatNumber(h.averageCost, 2)}</td>
                <td className="num">{formatNumber(h.price, 1)}</td>
                <td className={`num ${h.dayChangePct > 0 ? 'text-gain' : h.dayChangePct < 0 ? 'text-loss' : ''}`}>{formatPct(h.dayChangePct)}</td>
                <td className="num">{formatNumber(h.marketValue, 2)}</td>
                <td className="num">{((h.marketValue / account.totalValue) * 100).toFixed(1)}%</td>
                <td className={`num ${h.unrealizedPL >= 0 ? 'text-gain' : 'text-loss'}`}>
                  {h.unrealizedPL >= 0 ? '+' : '−'}
                  {formatNumber(Math.abs(h.unrealizedPL), 2)} ({formatPct(h.unrealizedPct)})
                </td>
                <td>
                  <Link to={`/trade?symbol=${h.symbol}&side=SELL`} className="btn btn--outline btn--sm">
                    Sell
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
