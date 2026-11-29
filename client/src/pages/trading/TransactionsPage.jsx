import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import { Alert, EmptyState, Loader } from '../../components/common/Feedback';
import { tradingApi } from '../../api/tradingApi';
import { getErrorMessage } from '../../api/axios';
import { formatNumber, formatTradeDate } from '../../utils/format';

/*
 * /transactions — the user's complete virtual trading ledger,
 * newest first, filterable by type and symbol, 20 per page.
 */
const dateTime = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const n2 = (v) => formatNumber(v, 2);

export default function TransactionsPage() {
  const [params, setParams] = useSearchParams();
  const type = params.get('type') || '';
  const symbol = (params.get('symbol') || '').toUpperCase();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [symbolInput, setSymbolInput] = useState(symbol);
  const [state, setState] = useState({ key: '', status: 'loading', data: null, error: '' });

  const key = `${type}|${symbol}|${page}`;
  if (state.key !== key && state.status !== 'loading') setState({ key, status: 'loading', data: state.data, error: '' });

  useEffect(() => {
    let cancelled = false;
    tradingApi
      .transactions({ ...(type && { type }), ...(symbol && { symbol }), page, limit: 20 })
      .then((data) => !cancelled && setState({ key: `${type}|${symbol}|${page}`, status: 'ready', data, error: '' }))
      .catch((err) => !cancelled && setState({ key: `${type}|${symbol}|${page}`, status: 'error', data: null, error: getErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [type, symbol, page]);

  function update(next) {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, String(v)) : p.delete(k)));
    if (!('page' in next)) p.delete('page');
    setParams(p, { replace: true });
  }

  const data = state.data;
  const filtered = Boolean(type || symbol);

  return (
    <>
      <PageHeader
        title="Transaction History"
        subtitle="Every virtual buy and sell you have made, with prices, fees and realized profit or loss."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Virtual Trading', to: '/trade' }, { label: 'Transactions' }]}
      />
      <div className="container page">
        <form
          className="explorer-tools"
          onSubmit={(e) => {
            e.preventDefault();
            update({ symbol: symbolInput.trim().toUpperCase() });
          }}
        >
          <label className="select-field">
            <span className="sr-only">Type</span>
            <select className="input" value={type} onChange={(e) => update({ type: e.target.value })}>
              <option value="">All trades</option>
              <option value="BUY">Buys only</option>
              <option value="SELL">Sells only</option>
            </select>
          </label>
          <label className="search-box">
            <span className="sr-only">Symbol</span>
            <input className="input" placeholder="Filter by symbol, e.g. ECBL" maxLength={10} value={symbolInput} onChange={(e) => setSymbolInput(e.target.value.replace(/[^A-Za-z0-9]/g, ''))} />
          </label>
          <button type="submit" className="btn btn--outline">
            Apply
          </button>
          {filtered && (
            <button
              type="button"
              className="btn btn--outline"
              onClick={() => {
                setSymbolInput('');
                setParams({}, { replace: true });
              }}
            >
              Clear filters
            </button>
          )}
          <Link to="/trade" className="btn btn--primary">
            New order
          </Link>
        </form>

        {state.status === 'loading' && !data && <Loader text="Loading transactions…" />}
        {state.status === 'error' && (
          <Alert type="error" title="Could not load transactions">
            <p>{state.error}</p>
          </Alert>
        )}

        {data && data.total === 0 && (
          <EmptyState
            icon="swap"
            title={filtered ? 'No matching transactions' : 'No transactions yet'}
            text={filtered ? 'Try clearing the filters.' : 'Place your first virtual order on the trading page.'}
            action={
              <Link to="/trade" className="btn btn--primary">
                Go to virtual trading
              </Link>
            }
          />
        )}

        {data && data.total > 0 && (
          <div className={state.status === 'loading' ? 'is-updating' : undefined}>
            <p className="text-muted table-caption">
              {data.total} transaction{data.total === 1 ? '' : 's'} · page {data.page} of {data.pages}
            </p>
            <div className="data-table">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Date & time</th>
                    <th scope="col">Type</th>
                    <th scope="col">Symbol</th>
                    <th scope="col" className="num">Shares</th>
                    <th scope="col" className="num">Price</th>
                    <th scope="col" className="num">Amount</th>
                    <th scope="col" className="num">Fees & tax</th>
                    <th scope="col" className="num">Net (paid / received)</th>
                    <th scope="col" className="num">Realized P/L</th>
                    <th scope="col" className="num">Cash after</th>
                    <th scope="col">
                      <span className="sr-only">Journal</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((t) => (
                    <tr key={t._id}>
                      <td>{dateTime.format(new Date(t.createdAt))}</td>
                      <td>
                        <span className={`badge ${t.type === 'BUY' ? 'badge--green' : 'badge--red'}`}>{t.type}</span>
                      </td>
                      <td>
                        <Link to={`/companies/${t.symbol}`} className="symbol-link">
                          {t.symbol}
                        </Link>
                      </td>
                      <td className="num">{formatNumber(t.quantity)}</td>
                      <td className="num" title={`Price from the dataset day ${formatTradeDate(t.priceDate)}`}>
                        {formatNumber(t.price, 1)}
                      </td>
                      <td className="num">{n2(t.amount)}</td>
                      <td
                        className="num"
                        title={`Commission ${n2(t.fees.brokerage)} · SEBON ${n2(t.fees.sebon)}${t.type === 'SELL' ? ` · DP ${n2(t.fees.dp)} · CGT ${n2(t.fees.cgt)}` : ''}`}
                      >
                        {n2(t.totalFees)}
                      </td>
                      <td className="num">
                        <strong>{n2(t.netAmount)}</strong>
                      </td>
                      <td className={`num ${t.realizedPL === null ? '' : t.realizedPL >= 0 ? 'text-gain' : 'text-loss'}`}>
                        {t.realizedPL === null ? '—' : `${t.realizedPL >= 0 ? '+' : '−'}${n2(Math.abs(t.realizedPL))}`}
                      </td>
                      <td className="num">{n2(t.cashAfter)}</td>
                      <td>
                        <Link
                          className="btn btn--outline btn--sm"
                          to={`/journal/new?tx=${t._id}&symbol=${t.symbol}&title=${encodeURIComponent(`${t.type === 'BUY' ? 'Bought' : 'Sold'} ${t.quantity} ${t.symbol}`)}`}
                        >
                          Journal
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="chart-help">Hover over a fee to see the breakdown. Amounts are in NPR (virtual money).</p>

            {data.pages > 1 && (
              <nav className="pagination" aria-label="Pages">
                <button type="button" className="btn btn--outline btn--sm" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>
                  ← Newer
                </button>
                <span>
                  Page {data.page} of {data.pages}
                </span>
                <button type="button" className="btn btn--outline btn--sm" disabled={page >= data.pages} onClick={() => update({ page: page + 1 })}>
                  Older →
                </button>
              </nav>
            )}
          </div>
        )}
      </div>
    </>
  );
}
