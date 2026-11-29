import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Icon from '../../components/common/Icon';
import Modal from '../../components/common/Modal';
import { Alert, EmptyState, Loader } from '../../components/common/Feedback';
import { journalApi } from '../../api/tradingApi';
import { getErrorMessage } from '../../api/axios';
import { formatDate, formatNumber } from '../../utils/format';

/*
 * /journal — the user's trading journal: why they traded, what they observed
 * and what they learned. Search, filter by type, edit and delete entries.
 */
const TYPES = ['Trade', 'Observation', 'Lesson learned'];

export default function JournalPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const type = params.get('type') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [input, setInput] = useState(q);
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });
  const [deleting, setDeleting] = useState(null); // entry to delete
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const load = useCallback(() => {
    journalApi
      .list({ ...(q && { q }), ...(type && { type }), page })
      .then((data) => setState({ status: 'ready', data, error: '' }))
      .catch((err) => setState({ status: 'error', data: null, error: getErrorMessage(err) }));
  }, [q, type, page]);

  useEffect(() => {
    load();
  }, [load]);

  function update(next) {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, String(v)) : p.delete(k)));
    if (!('page' in next)) p.delete('page');
    setParams(p, { replace: true });
  }

  async function confirmDelete() {
    setBusy(true);
    try {
      await journalApi.remove(deleting.id);
      setMessage({ type: 'success', text: `Deleted “${deleting.title}”.` });
      setDeleting(null);
      load();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  const data = state.data;
  const filtered = Boolean(q || type);

  return (
    <>
      <PageHeader
        title="Trading Journal"
        subtitle="Write down why you made each decision and what you learned. Reviewing your journal is one of the best ways to improve."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Journal' }]}
      />
      <div className="container page">
        <form
          className="explorer-tools"
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: input.trim() });
          }}
        >
          <label className="search-box">
            <span className="sr-only">Search journal</span>
            <Icon name="search" size={16} className="search-box__icon" />
            <input className="input" type="search" maxLength={50} placeholder="Search titles, notes and tags" value={input} onChange={(e) => setInput(e.target.value)} />
          </label>
          <label className="select-field">
            <span className="sr-only">Entry type</span>
            <select className="input" value={type} onChange={(e) => update({ type: e.target.value })}>
              <option value="">All types</option>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn btn--outline">
            Search
          </button>
          <Link to="/journal/new" className="btn btn--primary">
            <Icon name="journal" size={16} /> New entry
          </Link>
        </form>

        {message && (
          <Alert type={message.type}>
            <p>{message.text}</p>
          </Alert>
        )}
        {state.status === 'loading' && <Loader text="Loading your journal…" />}
        {state.status === 'error' && (
          <Alert type="error" title="Could not load your journal">
            <p>{state.error}</p>
          </Alert>
        )}

        {data && data.total === 0 && (
          <EmptyState
            icon="journal"
            title={filtered ? 'No matching entries' : 'Your journal is empty'}
            text={filtered ? 'Try different words or clear the filters.' : 'Write your first entry — for example why you bought a share, or what you noticed in the market today.'}
            action={
              filtered ? (
                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={() => {
                    setInput('');
                    setParams({}, { replace: true });
                  }}
                >
                  Clear filters
                </button>
              ) : (
                <Link to="/journal/new" className="btn btn--primary">
                  Write your first entry
                </Link>
              )
            }
          />
        )}

        {data && data.total > 0 && (
          <>
            <p className="text-muted table-caption">
              {data.total} entr{data.total === 1 ? 'y' : 'ies'}
            </p>
            <div className="journal-list">
              {data.entries.map((e) => (
                <article key={e.id} className="card journal-entry">
                  <header className="journal-entry__head">
                    <div>
                      <span className={`badge ${e.entryType === 'Trade' ? 'badge--green' : e.entryType === 'Observation' ? 'badge--blue' : 'badge--gold'}`}>{e.entryType}</span>
                      {e.symbol && (
                        <Link to={`/companies/${e.symbol}`} className="symbol-link journal-entry__symbol">
                          {e.symbol}
                        </Link>
                      )}
                      <h2>{e.title}</h2>
                      <p className="text-muted journal-entry__meta">
                        {formatDate(e.createdAt)}
                        {e.updatedAt !== e.createdAt && ' · edited'}
                        {e.transaction && (
                          <>
                            {' '}
                            · linked trade: {e.transaction.type} {formatNumber(e.transaction.quantity)} @ NPR {formatNumber(e.transaction.price, 1)}
                          </>
                        )}
                      </p>
                    </div>
                    <div className="journal-entry__actions">
                      <Link to={`/journal/${e.id}/edit`} className="btn btn--outline btn--sm">
                        Edit
                      </Link>
                      <button type="button" className="btn btn--outline btn--sm btn--danger-outline" onClick={() => setDeleting(e)}>
                        Delete
                      </button>
                    </div>
                  </header>
                  {e.tradeReason && (
                    <section>
                      <h3>Reason</h3>
                      <p>{e.tradeReason}</p>
                    </section>
                  )}
                  {e.observations && (
                    <section>
                      <h3>Observations</h3>
                      <p>{e.observations}</p>
                    </section>
                  )}
                  {e.lessonsLearned && (
                    <section className="journal-entry__lesson">
                      <h3>Lesson learned</h3>
                      <p>{e.lessonsLearned}</p>
                    </section>
                  )}
                  {e.tags.length > 0 && (
                    <p className="journal-entry__tags">
                      {e.tags.map((t) => (
                        <span key={t} className="badge">
                          #{t}
                        </span>
                      ))}
                    </p>
                  )}
                </article>
              ))}
            </div>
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
          </>
        )}
      </div>

      <Modal
        open={Boolean(deleting)}
        title="Delete this journal entry?"
        onClose={() => setDeleting(null)}
        busy={busy}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setDeleting(null)} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn btn--sell" onClick={confirmDelete} disabled={busy}>
              {busy ? 'Deleting…' : 'Delete entry'}
            </button>
          </>
        }
      >
        <p>
          “<strong>{deleting?.title}</strong>” will be permanently deleted. This cannot be undone.
        </p>
      </Modal>
    </>
  );
}
