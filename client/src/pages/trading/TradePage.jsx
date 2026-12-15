import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Icon from '../../components/common/Icon';
import Modal from '../../components/common/Modal';
import StatCard from '../../components/common/StatCard';
import { Alert, Disclaimer, EmptyState, Loader } from '../../components/common/Feedback';
import { PriceChange, SampleBadge } from '../../components/market/MarketBits';
import { tradingApi } from '../../api/tradingApi';
import { marketApi } from '../../api/marketApi';
import { getErrorMessage, getFieldErrors } from '../../api/axios';
import { formatNPR, formatNumber, formatPct, formatTradeDate, formatRelativeTime } from '../../utils/format';

/*
 * /trade?symbol=ECBL&side=BUY — virtual trading ticket.
 * Prices, fees and all checks come from the server; the page only shows a
 * live preview and asks for confirmation before placing the order.
 */

const npr2 = (v) => formatNPR(v, { decimals: 2 });

export default function TradePage() {
  const [params, setParams] = useSearchParams();
  const symbol = (params.get('symbol') || '').toUpperCase();
  const side = params.get('side') === 'SELL' ? 'SELL' : 'BUY';

  const [companies, setCompanies] = useState([]);
  const [account, setAccount] = useState(null);
  const [accountError, setAccountError] = useState('');
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');
  const [quantityText, setQuantityText] = useState('10');
  const [preview, setPreview] = useState({ status: 'idle', data: null, error: '' });
  const [confirming, setConfirming] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [result, setResult] = useState(null); // { type: 'success'|'error', text, transaction }
  const [recent, setRecent] = useState([]);
  const [feeInfo, setFeeInfo] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0); // bumps after an order so the preview recalculates

  const quantity = Number(quantityText);
  const quantityValid = Number.isInteger(quantity) && quantity >= 1 && quantity <= 100000;

  const loadAccount = useCallback(() => {
    tradingApi
      .account()
      .then((a) => {
        setAccount(a);
        setAccountError('');
      })
      .catch((err) => setAccountError(getErrorMessage(err)));
    tradingApi
      .transactions({ limit: 5 })
      .then((d) => setRecent(d.items))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadAccount();
    marketApi
      .listCompanies()
      .then((d) => setCompanies(d.companies.filter((c) => c.hasPrices)))
      .catch(() => setCompanies([]));
    tradingApi.fees().then(setFeeInfo).catch(() => {});
  }, [loadAccount]);

  // Quote for the selected company
  const loadQuote = useCallback(() => {
    if (!symbol) return undefined;
    let cancelled = false;
    tradingApi
      .quote(symbol)
      .then((q) => {
        if (cancelled) return;
        setQuote(q);
        setQuoteError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setQuote(null);
        setQuoteError(getErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  useEffect(() => loadQuote(), [loadQuote]);

  // Live preview (debounced) whenever company, side or quantity changes
  useEffect(() => {
    if (!symbol || !quantityValid) return undefined;
    let cancelled = false;
    const timer = setTimeout(() => {
      tradingApi
        .preview({ symbol, type: side, quantity })
        .then((data) => !cancelled && setPreview({ status: 'ready', data, error: '' }))
        .catch((err) => !cancelled && setPreview({ status: 'error', data: null, error: getErrorMessage(err) }));
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [symbol, side, quantity, quantityValid, refreshKey]);

  function choose(next) {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p, { replace: true });
    setResult(null);
  }

  async function placeOrder() {
    setPlacing(true);
    try {
      const data = await tradingApi.placeOrder({ symbol, type: side, quantity });
      setAccount(data.account);
      setResult({ type: 'success', text: data.message, transaction: data.transaction });
      setConfirming(false);
      loadQuote();
      loadAccount();
      setPreview({ status: 'idle', data: null, error: '' });
      // Empty the quantity: keeping the old number would immediately show a
      // "not enough cash / shares" warning next to the success message.
      setQuantityText('');
      setRefreshKey((k) => k + 1);
    } catch (err) {
      const fields = getFieldErrors(err);
      setResult({ type: 'error', text: fields.quantity || getErrorMessage(err) });
      setConfirming(false);
      loadQuote();
      setRefreshKey((k) => k + 1);
    } finally {
      setPlacing(false);
    }
  }

  const currentQuote = quote && quote.company.symbol === symbol ? quote : null;
  const p = preview.data && preview.data.company.symbol === symbol && preview.data.type === side && preview.data.quantity === quantity ? preview.data : null;
  const canReview = quantityValid && p && p.valid && !placing;

  return (
    <>
      <PageHeader
        title="Virtual Trading"
        subtitle="Practise buying and selling NEPSE shares with simulated money. Prices come from the stored historical dataset — no real money or real orders are involved."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Virtual Trading' }]}
      />
      <div className="container page">
        {accountError && (
          <Alert type="error" title="Could not load your virtual account">
            <p>{accountError}</p>
          </Alert>
        )}

        {account && (
          <section className="grid grid--4 trade-summary" aria-label="Virtual account">
            <StatCard icon="wallet" label="Cash available" value={npr2(account.cash)} note={`Started with ${formatNPR(account.initialCapital)}`} />
            <StatCard icon="pie" label="Holdings value" value={npr2(account.marketValue)} note={`${account.holdings.length} compan${account.holdings.length === 1 ? 'y' : 'ies'} at latest stored prices`} tone="blue" />
            <StatCard icon="chart" label="Total value" value={npr2(account.totalValue)} note="Cash + holdings" tone="gold" />
            <StatCard
              icon="target"
              label="Total return"
              value={`${account.totalReturn >= 0 ? '+' : '−'}${npr2(Math.abs(account.totalReturn))}`}
              note={`${formatPct(account.totalReturnPct)} since start`}
              tone={account.totalReturn >= 0 ? 'green' : 'red'}
            />
          </section>
        )}

        {result && (
          <Alert type={result.type} title={result.type === 'success' ? 'Virtual order completed' : 'Order not placed'}>
            <p>{result.text}</p>
            {result.transaction && (
              <p>
                {result.transaction.type === 'BUY' ? 'Paid' : 'Received'} {npr2(result.transaction.netAmount)} including {npr2(result.transaction.totalFees)} in fees
                {result.transaction.type === 'SELL' && <> · realized profit/loss {npr2(result.transaction.realizedPL)}</>}. <Link to="/transactions">View history</Link>
              </p>
            )}
          </Alert>
        )}

        <div className="trade-grid">
          {/* ---------- Order ticket ---------- */}
          <section className="card trade-ticket" aria-labelledby="ticket-title">
            <h2 id="ticket-title" className="card__title">
              Order ticket
            </h2>

            <div className="side-toggle" role="group" aria-label="Order side">
              <button type="button" className={`side-toggle__buy${side === 'BUY' ? ' active' : ''}`} aria-pressed={side === 'BUY'} onClick={() => choose({ side: 'BUY' })}>
                Buy
              </button>
              <button type="button" className={`side-toggle__sell${side === 'SELL' ? ' active' : ''}`} aria-pressed={side === 'SELL'} onClick={() => choose({ side: 'SELL' })}>
                Sell
              </button>
            </div>

            <label className="ta-field">
              <span>Company</span>
              <select className="input" value={symbol} onChange={(e) => choose({ symbol: e.target.value })}>
                <option value="">Choose a company…</option>
                {/* A company you hold that is no longer listed can still be chosen, to sell it */}
                {currentQuote && !currentQuote.canBuy && !companies.some((c) => c.symbol === symbol) && (
                  <option value={symbol}>
                    {symbol} — {currentQuote.company.name} (no longer listed — sell only)
                  </option>
                )}
                {companies.map((c) => (
                  <option key={c.symbol} value={c.symbol}>
                    {c.symbol} — {c.name}
                    {c.isSample ? ' (sample)' : ''}
                  </option>
                ))}
              </select>
            </label>

            <div className="ta-field">
              <label htmlFor="qty">
                <span>Quantity (shares)</span>
              </label>
              <div className="qty-row">
                <input
                  id="qty"
                  className={`input${quantityText !== '' && !quantityValid ? ' input--error' : ''}`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100000}
                  step={1}
                  value={quantityText}
                  onChange={(e) => {
                    setQuantityText(e.target.value);
                    setResult(null);
                  }}
                />
                {[10, 50, 100].map((n) => (
                  <button key={n} type="button" className="btn btn--outline btn--sm" onClick={() => setQuantityText(String(n))}>
                    {n}
                  </button>
                ))}
                {currentQuote && (
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    disabled={side === 'BUY' ? currentQuote.maxBuyQuantity === 0 : currentQuote.position.quantity === 0}
                    onClick={() => setQuantityText(String(side === 'BUY' ? currentQuote.maxBuyQuantity : currentQuote.position.quantity))}
                  >
                    Max
                  </button>
                )}
              </div>
              {quantityText !== '' && !quantityValid && <p className="form-error">Enter a whole number from 1 to 1,00,000.</p>}
            </div>

            {!symbol && <p className="text-muted">Choose a company to see its price and a cost preview.</p>}
            {symbol && quantityText === '' && <p className="text-muted">Enter how many shares to see the cost preview.</p>}
            {currentQuote && !currentQuote.canBuy && (
              <Alert type="info">
                <p>{currentQuote.company.symbol} is no longer listed on this platform. You can still sell the shares you hold.</p>
              </Alert>
            )}

            {/* ---------- Preview ---------- */}
            {symbol && quantityValid && !p && preview.status !== 'error' && <Loader text="Calculating…" />}
            {preview.status === 'error' && symbol && (
              <Alert type="error">
                <p>{preview.error}</p>
              </Alert>
            )}
            {p && <OrderBreakdown preview={p} />}

            <button type="button" className={`btn btn--lg btn--block ${side === 'BUY' ? 'btn--primary' : 'btn--sell'}`} disabled={!canReview} onClick={() => setConfirming(true)}>
              Review {side === 'BUY' ? 'buy' : 'sell'} order
            </button>
            <p className="trade-note">
              <Icon name="shield" size={14} /> Simulated trade with virtual money. Executed at the latest price stored in the educational dataset.
            </p>
          </section>

          {/* ---------- Quote & position ---------- */}
          <aside className="trade-side">
            {quoteError && (
              <Alert type="error">
                <p>{quoteError}</p>
              </Alert>
            )}
            {currentQuote && (
              <section className="card trade-quote">
                <p className="trade-quote__name">
                  <strong>{currentQuote.company.symbol}</strong> {currentQuote.company.isSample && <SampleBadge />}
                  <span>{currentQuote.company.name}</span>
                </p>
                <p className="trade-quote__price">
                  NPR {formatNumber(currentQuote.price, 1)} <PriceChange change={currentQuote.change} changePct={currentQuote.changePct} />
                </p>
                <p className="text-muted trade-quote__date">Price as of {formatTradeDate(currentQuote.priceDate)} (last day in the dataset)</p>
                <dl className="trade-quote__facts">
                  <div>
                    <dt>You own</dt>
                    <dd>{formatNumber(currentQuote.position.quantity)} shares</dd>
                  </div>
                  <div>
                    <dt>Average cost</dt>
                    <dd>{currentQuote.position.quantity ? npr2(currentQuote.position.averageCost) : '—'}</dd>
                  </div>
                  <div>
                    <dt>Cash available</dt>
                    <dd>{npr2(currentQuote.cash)}</dd>
                  </div>
                  <div>
                    <dt>Max you can buy</dt>
                    <dd>{formatNumber(currentQuote.maxBuyQuantity)} shares</dd>
                  </div>
                </dl>
                <div className="button-row">
                  <Link to={`/companies/${currentQuote.company.symbol}`} className="btn btn--outline btn--sm">
                    Profile & chart
                  </Link>
                  <Link to={`/analysis/technical?symbol=${currentQuote.company.symbol}`} className="btn btn--outline btn--sm">
                    Technical
                  </Link>
                  <Link to={`/analysis/fundamental?symbol=${currentQuote.company.symbol}`} className="btn btn--outline btn--sm">
                    Fundamental
                  </Link>
                </div>
              </section>
            )}

            {feeInfo && (
              <details className="card trade-fees">
                <summary>Fee assumptions used</summary>
                <ul>
                  <li>
                    Broker commission:{' '}
                    {feeInfo.fees.brokerageSlabs
                      .map((s) => `${(s.rate * 100).toFixed(2)}% ${s.upTo ? `up to NPR ${formatNumber(s.upTo)}` : 'above'}`)
                      .join('; ')}{' '}
                    (minimum NPR {feeInfo.fees.minBrokerage})
                  </li>
                  <li>SEBON fee: {(feeInfo.fees.sebonRate * 100).toFixed(3)}% on buy and sell</li>
                  <li>DP charge: NPR {feeInfo.fees.dpCharge} per sell</li>
                  <li>
                    Capital-gains tax on profit: {feeInfo.fees.cgtShortTermRate * 100}% if held ≤ {feeInfo.fees.longTermDays} days, {feeInfo.fees.cgtLongTermRate * 100}% if longer
                  </li>
                </ul>
                <p className="text-muted">{feeInfo.note}</p>
                <Link to="/learn/stock-market-basics/how-to-buy-and-sell-shares">See the worked example in the lesson →</Link>
              </details>
            )}
          </aside>
        </div>

        <HoldingsTable account={account} onSell={(s) => choose({ symbol: s, side: 'SELL' })} />

        <section className="card company__section">
          <div className="card__header">
            <h2 className="card__title">Recent virtual trades</h2>
            <Link to="/transactions">Full history</Link>
          </div>
          {recent.length === 0 ? (
            <p className="text-muted">No trades yet. Your first order will appear here.</p>
          ) : (
            <ul className="recent-trades">
              {recent.map((t) => (
                <li key={t._id}>
                  <span className={`badge ${t.type === 'BUY' ? 'badge--green' : 'badge--red'}`}>{t.type}</span>
                  <strong>
                    {t.quantity} {t.symbol}
                  </strong>{' '}
                  @ NPR {formatNumber(t.price, 1)}
                  <span className="text-muted"> · {npr2(t.netAmount)} · {formatRelativeTime(t.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <Disclaimer compact />
      </div>

      {/* ---------- Confirmation ---------- */}
      <Modal
        open={confirming && Boolean(p)}
        title={`Confirm virtual ${side === 'BUY' ? 'buy' : 'sell'}`}
        onClose={() => setConfirming(false)}
        busy={placing}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setConfirming(false)} disabled={placing}>
              Cancel
            </button>
            <button type="button" className={`btn ${side === 'BUY' ? 'btn--primary' : 'btn--sell'}`} onClick={placeOrder} disabled={placing}>
              {placing ? 'Placing…' : `Confirm ${side === 'BUY' ? 'buy' : 'sell'}`}
            </button>
          </>
        }
      >
        {p && (
          <>
            <p className="confirm-line">
              {side === 'BUY' ? 'Buy' : 'Sell'} <strong>{formatNumber(quantity)}</strong> shares of <strong>{p.company.symbol}</strong> at <strong>NPR {formatNumber(p.price, 1)}</strong>
            </p>
            <OrderBreakdown preview={p} compact />
            <Alert type="info">
              <p>This is a simulated order using virtual money and stored historical prices. No real shares are bought or sold.</p>
            </Alert>
          </>
        )}
      </Modal>
    </>
  );
}

/** Cost / proceeds breakdown table used in the ticket and the confirmation. */
function OrderBreakdown({ preview, compact = false }) {
  const b = preview.breakdown;
  const isBuy = preview.type === 'BUY';
  return (
    <div className={`breakdown${compact ? ' breakdown--compact' : ''}`}>
      {preview.errors.length > 0 && (
        <Alert type="error">
          {preview.errors.map((e) => (
            <p key={e}>{e}</p>
          ))}
        </Alert>
      )}
      {b && (
        <table>
          <tbody>
            <tr>
              <th scope="row">
                {formatNumber(preview.quantity)} × NPR {formatNumber(preview.price, 1)}
              </th>
              <td>{npr2(b.amount)}</td>
            </tr>
            <tr>
              <th scope="row">Broker commission ({(b.brokerageRate * 100).toFixed(2)}%)</th>
              <td>{isBuy ? '+' : '−'} {npr2(b.brokerage)}</td>
            </tr>
            <tr>
              <th scope="row">SEBON fee (0.015%)</th>
              <td>{isBuy ? '+' : '−'} {npr2(b.sebon)}</td>
            </tr>
            {!isBuy && (
              <>
                <tr>
                  <th scope="row">DP charge</th>
                  <td>− {npr2(b.dp)}</td>
                </tr>
                <tr>
                  <th scope="row">
                    Capital-gains tax ({(b.cgtRate * 100).toFixed(1)}% of profit {npr2(Math.max(b.profitBeforeTax, 0))})
                  </th>
                  <td>− {npr2(b.cgt)}</td>
                </tr>
              </>
            )}
            <tr className="breakdown__total">
              <th scope="row">{isBuy ? 'Total you pay' : 'Total you receive'}</th>
              <td>{npr2(b.total)}</td>
            </tr>
            {!isBuy && (
              <tr>
                <th scope="row">Realized profit / loss (after fees and tax)</th>
                <td className={b.realizedPL >= 0 ? 'text-gain' : 'text-loss'}>
                  {b.realizedPL >= 0 ? '+' : '−'} {npr2(Math.abs(b.realizedPL))}
                </td>
              </tr>
            )}
            {!compact && preview.valid && (
              <tr className="breakdown__after">
                <th scope="row">Cash after this order</th>
                <td>{npr2(preview.cashAfter)}</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}

function HoldingsTable({ account, onSell }) {
  if (!account) return null;
  return (
    <section className="card company__section">
      <div className="card__header">
        <h2 className="card__title">Your virtual holdings</h2>
        <span className="text-muted">Valued at the latest stored prices</span>
      </div>
      {account.holdings.length === 0 ? (
        <EmptyState icon="wallet" title="No holdings yet" text="Buy your first virtual shares using the order ticket above." />
      ) : (
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Company</th>
                <th scope="col" className="num">Shares</th>
                <th scope="col" className="num">Avg. cost</th>
                <th scope="col" className="num">Price</th>
                <th scope="col" className="num">Value</th>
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
                  <td className="num">{formatNumber(h.quantity)}</td>
                  <td className="num">{formatNumber(h.averageCost, 2)}</td>
                  <td className="num">{formatNumber(h.price, 1)}</td>
                  <td className="num">{formatNumber(h.marketValue, 2)}</td>
                  <td className={`num ${h.unrealizedPL >= 0 ? 'text-gain' : 'text-loss'}`}>
                    {h.unrealizedPL >= 0 ? '+' : '−'}
                    {formatNumber(Math.abs(h.unrealizedPL), 2)} ({formatPct(h.unrealizedPct)})
                  </td>
                  <td>
                    <button type="button" className="btn btn--outline btn--sm" onClick={() => onSell(h.symbol)}>
                      Sell
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="chart-help">Unrealized profit/loss compares today’s value with what you paid (including buy fees). Selling would also cost commission, DP charge and possibly tax.</p>
    </section>
  );
}
