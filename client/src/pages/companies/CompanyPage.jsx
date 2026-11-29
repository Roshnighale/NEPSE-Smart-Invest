import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Icon from '../../components/common/Icon';
import { Alert, Disclaimer, EmptyState, Loader } from '../../components/common/Feedback';
import { DatasetNotice, PriceChange, SampleBadge } from '../../components/market/MarketBits';
import PriceChart from '../../components/charts/PriceChart';
import NotFoundPage from '../NotFoundPage';
import { marketApi } from '../../api/marketApi';
import { watchlistApi } from '../../api/tradingApi';
import { getErrorMessage } from '../../api/axios';
import useAuth from '../../hooks/useAuth';
import { formatAmount, formatNumber, formatPct, formatTradeDate } from '../../utils/format';

/*
 * /companies/:symbol — company profile: latest stored price, key statistics,
 * interactive price chart, recent OHLCV history and available financial figures.
 */
export default function CompanyPage() {
  const { symbol } = useParams();
  const [state, setState] = useState({ symbol: '', status: 'loading', data: null, error: '' });

  if (state.symbol !== symbol && state.status !== 'loading') {
    setState({ symbol, status: 'loading', data: null, error: '' });
  }

  useEffect(() => {
    let cancelled = false;
    marketApi
      .getCompany(symbol)
      .then((data) => !cancelled && setState({ symbol, status: 'ready', data, error: '' }))
      .catch((err) => {
        if (cancelled) return;
        setState({ symbol, status: err.response?.status === 404 || err.response?.status === 400 ? 'notFound' : 'error', data: null, error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  if (state.status === 'notFound') return <NotFoundPage />;

  if (state.status !== 'ready') {
    return (
      <div className="container page">
        {state.status === 'loading' && <Loader text="Loading company…" />}
        {state.status === 'error' && (
          <Alert type="error" title="Could not load this company">
            <p>{state.error}</p>
          </Alert>
        )}
      </div>
    );
  }

  const { company, quote, stats, financials, datasets } = state.data;
  const priceDatasets = datasets.filter((d) => d.id === state.data.priceDatasetId);
  const financialDatasets = datasets.filter((d) => financials.some((f) => f.datasetId === d.id));

  return (
    <>
      <PageHeader
        title={`${company.name}`}
        subtitle={company.description}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Companies', to: '/companies' }, { label: company.symbol }]}
      />
      <div className="container page company">
        <div className="company__headline">
          <div>
            <span className="company__symbol">{company.symbol}</span>
            <span className="badge">{company.sector}</span> {company.isSample && <SampleBadge />}
            <WatchButton symbol={company.symbol} />
          </div>
          {quote && (
            <div className="company__price">
              <strong>NPR {formatNumber(quote.close, 1)}</strong>
              <PriceChange change={quote.change} changePct={quote.changePct} />
              <small>Last day in dataset: {formatTradeDate(quote.date)}</small>
            </div>
          )}
        </div>

        {!quote ? (
          <EmptyState
            icon="chart"
            title="No price data imported yet"
            text="This is a real NEPSE-listed company, but its historical prices have not been added to the educational dataset. An administrator can import a CSV of daily prices (Date, Open, High, Low, Close, Volume)."
            action={
              <Link to="/companies" className="btn btn--primary">
                Back to the explorer
              </Link>
            }
          />
        ) : (
          <>
            <DatasetNotice datasets={priceDatasets} />

            <section className="grid grid--4 company__stats" aria-label="Key statistics">
              <StatCard icon="target" label="Day range" value={`${formatNumber(quote.low, 1)} – ${formatNumber(quote.high, 1)}`} note={`Open ${formatNumber(quote.open, 1)} · Prev. close ${formatNumber(quote.prevClose, 1)}`} tone="blue" />
              <StatCard icon="bars" label="52-week range" value={`${formatNumber(stats.low52, 1)} – ${formatNumber(stats.high52, 1)}`} note="Lowest low – highest high, last 12 months" tone="gold" />
              <StatCard icon="chart" label="1-year change" value={formatPct(stats.change1YPct)} note="Closing price vs one year earlier" tone={stats.change1YPct >= 0 ? 'green' : 'red'} />
              <StatCard icon="swap" label="Avg. volume (30 days)" value={formatNumber(stats.avgVolume30)} note={`Today: ${formatNumber(quote.volume)} shares`} tone="grey" />
            </section>

            <section className="card company__section">
              <div className="card__header">
                <h2 className="card__title">Price history</h2>
                <span className="text-muted">
                  {stats.tradingDays} trading days · {formatTradeDate(stats.firstDate)} – {formatTradeDate(stats.lastDate)}
                </span>
              </div>
              <PriceChart symbol={company.symbol} />
              <p className="chart-help">
                <Icon name="info" size={14} /> Hover over the chart to see open, high, low, close and volume for each day. New to charts? Read{' '}
                <Link to="/learn/technical-analysis/introduction-to-technical-analysis">Introduction to Technical Analysis</Link>.
              </p>
            </section>

            <RecentHistory symbol={company.symbol} />
          </>
        )}

        <section className="card company__section">
          <div className="card__header">
            <h2 className="card__title">Financial information</h2>
            <Link to="/learn/fundamental-analysis/financial-statements">How to read this</Link>
          </div>
          {financials.length === 0 ? (
            <p className="text-muted">No financial figures are available for this company in the dataset yet.</p>
          ) : (
            <>
              <div className="data-table">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Fiscal year</th>
                      <th scope="col" className="num">Net profit</th>
                      <th scope="col" className="num">Shareholders’ equity</th>
                      <th scope="col" className="num">Total assets</th>
                      <th scope="col" className="num">Shares outstanding</th>
                      <th scope="col" className="num">Cash dividend</th>
                      <th scope="col" className="num">Bonus share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {financials.map((f) => (
                      <tr key={`${f.fiscalYear}-${f.period}`}>
                        <td>
                          {f.fiscalYear} <span className="text-muted">({f.period})</span>
                        </td>
                        <td className={`num${f.netProfit < 0 ? ' text-loss' : ''}`}>{formatAmount(f.netProfit)}</td>
                        <td className="num">{formatAmount(f.totalEquity)}</td>
                        <td className={`num${f.totalAssets === null ? ' text-muted' : ''}`}>{formatAmount(f.totalAssets)}</td>
                        <td className="num">{f.sharesOutstanding === null ? <span className="text-muted">Not available</span> : formatNumber(f.sharesOutstanding)}</td>
                        <td className="num">{f.cashDividendPct === null ? <span className="text-muted">Not available</span> : `${f.cashDividendPct}%`}</td>
                        <td className="num">{f.bonusSharePct === null ? <span className="text-muted">Not available</span> : `${f.bonusSharePct}%`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="chart-help">
                Dividends are shown as a percentage of the NPR 100 face value. Ratios such as EPS, P/E, ROE and ROA are calculated from these figures in the Fundamental Analysis tool (button below).
              </p>
              <DatasetNotice datasets={financialDatasets} compact />
            </>
          )}
        </section>

        <div className="explorer-footer">
          {quote && (
            <Link to={`/trade?symbol=${company.symbol}`} className="btn btn--primary">
              <Icon name="wallet" size={16} /> Virtual trade
            </Link>
          )}
          {quote && (
            <Link to={`/analysis/technical?symbol=${company.symbol}`} className="btn btn--outline">
              <Icon name="chart" size={16} /> Technical analysis
            </Link>
          )}
          {financials.length > 0 && (
            <Link to={`/analysis/fundamental?symbol=${company.symbol}`} className="btn btn--outline">
              <Icon name="bars" size={16} /> Fundamental analysis
            </Link>
          )}
          <Link to={`/compare?symbols=${company.symbol}`} className="btn btn--outline">
            <Icon name="swap" size={16} /> Compare with other companies
          </Link>
          <Link to="/companies" className="btn btn--outline">
            ← All companies
          </Link>
        </div>

        <Disclaimer compact />
      </div>
    </>
  );
}

/** Most recent trading days as a table (the accessible "table view" of the chart). */
function RecentHistory({ symbol }) {
  const [rows, setRows] = useState(null);
  const [count, setCount] = useState(10);

  useEffect(() => {
    let cancelled = false;
    marketApi
      .getPrices(symbol, '3M')
      .then((data) => !cancelled && setRows([...data.prices].reverse()))
      .catch(() => !cancelled && setRows([]));
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  if (!rows || rows.length === 0) return null;

  return (
    <section className="card company__section">
      <h2 className="card__title">Recent trading days (OHLCV)</h2>
      <div className="data-table">
        <table>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col" className="num">Open</th>
              <th scope="col" className="num">High</th>
              <th scope="col" className="num">Low</th>
              <th scope="col" className="num">Close</th>
              <th scope="col" className="num">Change</th>
              <th scope="col" className="num">Volume</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, count).map((r, i) => {
              const prev = rows[i + 1];
              const pct = prev ? ((r.close - prev.close) / prev.close) * 100 : null;
              return (
                <tr key={r.date}>
                  <td>{formatTradeDate(r.date)}</td>
                  <td className="num">{formatNumber(r.open, 1)}</td>
                  <td className="num">{formatNumber(r.high, 1)}</td>
                  <td className="num">{formatNumber(r.low, 1)}</td>
                  <td className="num">
                    <strong>{formatNumber(r.close, 1)}</strong>
                  </td>
                  <td className="num">{pct === null ? '—' : <PriceChange changePct={pct} showAmount={false} />}</td>
                  <td className="num">{formatNumber(r.volume)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {count < rows.length - 1 && (
        <button type="button" className="btn btn--outline btn--sm table-more" onClick={() => setCount((c) => Math.min(c + 20, rows.length - 1))}>
          Show more days
        </button>
      )}
    </section>
  );
}

/** Add / remove this company from the user's watchlist (guests are asked to log in). */
function WatchButton({ symbol }) {
  const { user } = useAuth();
  const [state, setState] = useState({ symbol: '', status: 'loading', watching: false, error: '' });

  if (user && state.symbol !== symbol && state.status !== 'loading') {
    setState({ symbol, status: 'loading', watching: false, error: '' });
  }

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    watchlistApi
      .list()
      .then((d) => !cancelled && setState({ symbol, status: 'ready', watching: d.items.some((i) => i.symbol === symbol), error: '' }))
      .catch(() => !cancelled && setState({ symbol, status: 'ready', watching: false, error: '' }));
    return () => {
      cancelled = true;
    };
  }, [symbol, user]);

  if (!user) {
    return (
      <Link to="/login" className="btn btn--outline btn--sm watch-btn">
        <Icon name="eye" size={14} /> Log in to watch
      </Link>
    );
  }

  async function toggle() {
    const wasWatching = state.watching;
    setState((s) => ({ ...s, status: 'saving', error: '' }));
    try {
      if (wasWatching) await watchlistApi.remove(symbol);
      else await watchlistApi.add(symbol);
      setState({ symbol, status: 'ready', watching: !wasWatching, error: '' });
    } catch (err) {
      setState({ symbol, status: 'ready', watching: wasWatching, error: getErrorMessage(err) });
    }
  }

  return (
    <>
      <button
        type="button"
        className={`btn btn--sm watch-btn ${state.watching ? 'btn--primary' : 'btn--outline'}`}
        aria-pressed={state.watching}
        disabled={state.status !== 'ready'}
        onClick={toggle}
      >
        <Icon name={state.watching ? 'check' : 'eye'} size={14} /> {state.watching ? 'On your watchlist' : 'Add to watchlist'}
      </button>
      {state.error && <span className="form-error">{state.error}</span>}
    </>
  );
}
