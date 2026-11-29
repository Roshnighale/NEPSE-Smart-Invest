import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, EmptyState, Loader } from '../../components/common/Feedback';
import { adminApi } from '../../api/adminApi';
import { getErrorMessage } from '../../api/axios';
import { actionLabel } from './activityLabels';

/* /admin/activity — searchable, filterable system activity log. */
const dateTime = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });

export default function AdminActivityPage() {
  const [params, setParams] = useSearchParams();
  const action = params.get('action') || '';
  const q = params.get('q') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [input, setInput] = useState(q);
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });

  useEffect(() => {
    let cancelled = false;
    adminApi
      .activity({ ...(action && { action }), ...(q && { q }), page })
      .then((data) => !cancelled && setState({ status: 'ready', data, error: '' }))
      .catch((err) => !cancelled && setState({ status: 'error', data: null, error: getErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [action, q, page]);

  function update(next) {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, String(v)) : p.delete(k)));
    if (!('page' in next)) p.delete('page');
    setParams(p, { replace: true });
  }

  const data = state.data;

  return (
    <>
      <h1 className="admin__title">Activity log</h1>
      <p className="text-muted">Logins, account changes, trades and admin actions. Entries are kept for 180 days.</p>
      <form
        className="explorer-tools"
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: input.trim() });
        }}
      >
        <label className="search-box">
          <span className="sr-only">Search by user or details</span>
          <input className="input" type="search" placeholder="Search user name, email or details" maxLength={50} value={input} onChange={(e) => setInput(e.target.value)} />
        </label>
        <label className="select-field">
          <span className="sr-only">Action</span>
          <select className="input" value={action} onChange={(e) => update({ action: e.target.value })}>
            <option value="">All actions</option>
            {(data?.actions || []).map((a) => (
              <option key={a} value={a}>
                {actionLabel(a)}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn btn--outline">
          Search
        </button>
      </form>

      {state.status === 'loading' && !data && <Loader text="Loading activity…" />}
      {state.status === 'error' && (
        <Alert type="error">
          <p>{state.error}</p>
        </Alert>
      )}
      {data && data.total === 0 && <EmptyState icon="clock" title="No matching activity" text="Try a different action or search." />}
      {data && data.total > 0 && (
        <>
          <p className="text-muted table-caption">
            {data.total} entr{data.total === 1 ? 'y' : 'ies'} · page {data.page} of {data.pages}
          </p>
          <div className="data-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">User</th>
                  <th scope="col">Action</th>
                  <th scope="col">Details</th>
                  <th scope="col">IP</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((a) => (
                  <tr key={a.id}>
                    <td>{dateTime.format(new Date(a.createdAt))}</td>
                    <td>{a.user ? `${a.user.fullName} (${a.user.email})` : '—'}</td>
                    <td>
                      <span className={`badge ${a.action === 'LOGIN_FAILED' ? 'badge--red' : a.action.startsWith('ADMIN') ? 'badge--gold' : ''}`}>{actionLabel(a.action)}</span>
                    </td>
                    <td className="watch-note">{a.details || '—'}</td>
                    <td className="text-muted">{a.ip || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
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
    </>
  );
}
