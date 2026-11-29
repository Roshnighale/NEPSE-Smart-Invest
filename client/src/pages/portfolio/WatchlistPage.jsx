import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Icon from '../../components/common/Icon';
import { Alert, EmptyState, Loader } from '../../components/common/Feedback';
import { PriceChange, SampleBadge } from '../../components/market/MarketBits';
import { watchlistApi } from '../../api/tradingApi';
import { marketApi } from '../../api/marketApi';
import { getErrorMessage } from '../../api/axios';
import { formatDate, formatNumber, formatPct } from '../../utils/format';

/*
 * /watchlist — companies the user wants to follow, with the latest stored
 * price, day change, change since added and a personal note.
 */
export default function WatchlistPage() {
  const [state, setState] = useState({ status: 'loading', items: [], max: 50, error: '' });
  const [companies, setCompanies] = useState([]);
  const [form, setForm] = useState({ symbol: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [editing, setEditing] = useState(null); // { symbol, note }

  const load = useCallback(() => {
    watchlistApi
      .list()
      .then((d) => setState({ status: 'ready', items: d.items, max: d.max, error: '' }))
      .catch((err) => setState((s) => ({ ...s, status: 'error', error: getErrorMessage(err) })));
  }, []);

  useEffect(() => {
    load();
    marketApi
      .listCompanies()
      .then((d) => setCompanies(d.companies))
      .catch(() => setCompanies([]));
  }, [load]);

  async function run(action, successText) {
    setBusy(true);
    setMessage(null);
    try {
      const data = await action();
      setMessage({ type: 'success', text: successText || data.message });
      load();
      return true;
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function add(e) {
    e.preventDefault();
    if (!form.symbol) {
      setMessage({ type: 'error', text: 'Choose a company to add.' });
      return;
    }
    if (await run(() => watchlistApi.add(form.symbol, form.note.trim()))) setForm({ symbol: '', note: '' });
  }

  async function saveNote(e) {
    e.preventDefault();
    if (await run(() => watchlistApi.updateNote(editing.symbol, editing.note.trim()))) setEditing(null);
  }

  const onList = new Set(state.items.map((i) => i.symbol));
  const choices = companies.filter((c) => !onList.has(c.symbol));

  return (
    <>
      <PageHeader
        title="My Watchlist"
        subtitle="Keep an eye on companies you are interested in — before deciding whether to analyse or trade them."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Watchlist' }]}
      />
      <div className="container page">
        <form className="card watch-add" onSubmit={add}>
          <label className="ta-field">
            <span>Add a company</span>
            <select className="input" value={form.symbol} onChange={(e) => setForm({ ...form, symbol: e.target.value })} disabled={state.items.length >= state.max}>
              <option value="">Choose a company…</option>
              {choices.map((c) => (
                <option key={c.symbol} value={c.symbol}>
                  {c.symbol} — {c.name}
                  {c.isSample ? ' (sample)' : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="ta-field watch-add__note">
            <span>Note (optional)</span>
            <input className="input" maxLength={200} placeholder="Why are you watching it?" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </label>
          <button type="submit" className="btn btn--primary" disabled={busy || !form.symbol}>
            <Icon name="eye" size={16} /> Add to watchlist
          </button>
        </form>

        {message && (
          <Alert type={message.type}>
            <p>{message.text}</p>
          </Alert>
        )}
        {state.status === 'loading' && <Loader text="Loading your watchlist…" />}
        {state.status === 'error' && (
          <Alert type="error" title="Could not load your watchlist">
            <p>{state.error}</p>
          </Alert>
        )}

        {state.status === 'ready' && state.items.length === 0 && (
          <EmptyState
            icon="eye"
            title="Your watchlist is empty"
            text="Add companies above, or use the “Add to watchlist” button on any company profile."
            action={
              <Link to="/companies" className="btn btn--outline">
                Browse companies
              </Link>
            }
          />
        )}

        {state.items.length > 0 && (
          <>
            <p className="text-muted table-caption">
              {state.items.length} of {state.max} companies · prices are the latest stored dataset prices
            </p>
            <div className="data-table">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Company</th>
                    <th scope="col" className="num">Price</th>
                    <th scope="col" className="num">Day change</th>
                    <th scope="col" className="num">Since added</th>
                    <th scope="col">Note</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {state.items.map((i) => (
                    <tr key={i.symbol}>
                      <td>
                        <Link to={`/companies/${i.symbol}`} className="symbol-link">
                          {i.symbol}
                        </Link>{' '}
                        {i.isSample && <SampleBadge />}
                        <small className="watch-name">{i.name}</small>
                      </td>
                      {i.price === null ? (
                        <td colSpan={3} className="num text-muted">
                          No price data imported yet
                        </td>
                      ) : (
                        <>
                          <td className="num">{formatNumber(i.price, 1)}</td>
                          <td className="num">
                            <PriceChange changePct={i.changePct} showAmount={false} />
                          </td>
                          <td className={`num ${i.changeSinceAddedPct > 0 ? 'text-gain' : i.changeSinceAddedPct < 0 ? 'text-loss' : ''}`} title={`Added ${formatDate(i.addedAt)} at NPR ${i.priceWhenAdded ?? '—'}`}>
                            {formatPct(i.changeSinceAddedPct)}
                          </td>
                        </>
                      )}
                      <td className="watch-note">
                        {editing?.symbol === i.symbol ? (
                          <form onSubmit={saveNote} className="watch-note__form">
                            <label className="sr-only" htmlFor={`note-${i.symbol}`}>
                              Note for {i.symbol}
                            </label>
                            <input id={`note-${i.symbol}`} className="input" maxLength={200} value={editing.note} onChange={(e) => setEditing({ ...editing, note: e.target.value })} autoFocus />
                            <button type="submit" className="btn btn--primary btn--sm" disabled={busy}>
                              Save
                            </button>
                            <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditing(null)}>
                              Cancel
                            </button>
                          </form>
                        ) : (
                          <>
                            <span className={i.note ? '' : 'text-muted'}>{i.note || 'No note'}</span>{' '}
                            <button type="button" className="link-button" onClick={() => setEditing({ symbol: i.symbol, note: i.note })}>
                              Edit
                            </button>
                          </>
                        )}
                      </td>
                      <td className="watch-actions">
                        {i.price !== null && (
                          <>
                            <Link to={`/trade?symbol=${i.symbol}`} className="btn btn--outline btn--sm">
                              Trade
                            </Link>
                            <Link to={`/analysis/technical?symbol=${i.symbol}`} className="btn btn--outline btn--sm">
                              Analyse
                            </Link>
                          </>
                        )}
                        <button type="button" className="btn btn--outline btn--sm btn--danger-outline" disabled={busy} onClick={() => run(() => watchlistApi.remove(i.symbol))} aria-label={`Remove ${i.symbol} from watchlist`}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </>
  );
}
