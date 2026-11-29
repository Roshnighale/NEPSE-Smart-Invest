import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Modal from '../../components/common/Modal';
import { Alert, EmptyState, Loader } from '../../components/common/Feedback';
import { adminApi } from '../../api/adminApi';
import { getErrorMessage } from '../../api/axios';
import { formatDate, formatRelativeTime } from '../../utils/format';

/*
 * /admin/users — search users, activate/deactivate accounts, change roles.
 * Every change asks for confirmation; the server refuses changes to your own account.
 */
export default function AdminUsersPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const role = params.get('role') || '';
  const status = params.get('status') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [input, setInput] = useState(q);
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });
  const [pending, setPending] = useState(null); // { user, changes, text }
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const load = useCallback(() => {
    adminApi
      .users({ ...(q && { q }), ...(role && { role }), ...(status && { status }), page })
      .then((data) => setState({ status: 'ready', data, error: '' }))
      .catch((err) => setState({ status: 'error', data: null, error: getErrorMessage(err) }));
  }, [q, role, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  function update(next) {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, String(v)) : p.delete(k)));
    if (!('page' in next)) p.delete('page');
    setParams(p, { replace: true });
  }

  async function confirmChange() {
    setBusy(true);
    try {
      const data = await adminApi.updateUser(pending.user.id, pending.changes);
      setMessage({ type: 'success', text: data.message });
      setPending(null);
      load();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
      setPending(null);
    } finally {
      setBusy(false);
    }
  }

  const data = state.data;

  return (
    <>
      <h1 className="admin__title">Users</h1>
      <form
        className="explorer-tools"
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: input.trim() });
        }}
      >
        <label className="search-box">
          <span className="sr-only">Search users</span>
          <input className="input" type="search" placeholder="Search name or email" maxLength={50} value={input} onChange={(e) => setInput(e.target.value)} />
        </label>
        <label className="select-field">
          <span className="sr-only">Role</span>
          <select className="input" value={role} onChange={(e) => update({ role: e.target.value })}>
            <option value="">All roles</option>
            <option value="user">Users</option>
            <option value="admin">Admins</option>
          </select>
        </label>
        <label className="select-field">
          <span className="sr-only">Status</span>
          <select className="input" value={status} onChange={(e) => update({ status: e.target.value })}>
            <option value="">Any status</option>
            <option value="active">Active</option>
            <option value="inactive">Deactivated</option>
          </select>
        </label>
        <button type="submit" className="btn btn--outline">
          Search
        </button>
      </form>

      {message && (
        <Alert type={message.type}>
          <p>{message.text}</p>
        </Alert>
      )}
      {state.status === 'loading' && <Loader text="Loading users…" />}
      {state.status === 'error' && (
        <Alert type="error" title="Could not load users">
          <p>{state.error}</p>
        </Alert>
      )}
      {data && data.total === 0 && <EmptyState icon="user" title="No users found" text="Try a different search or filter." />}

      {data && data.total > 0 && (
        <>
          <p className="text-muted table-caption">
            {data.total} user{data.total === 1 ? '' : 's'} · page {data.page} of {data.pages}
          </p>
          <div className="data-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Joined</th>
                  <th scope="col">Last login</th>
                  <th scope="col" className="num">Lessons</th>
                  <th scope="col" className="num">Trades</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      {u.fullName} {u.isYou && <span className="badge badge--blue">You</span>}
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`badge ${u.role === 'admin' ? 'badge--gold' : ''}`}>{u.role}</span>
                    </td>
                    <td>
                      <span className={`badge ${u.isActive ? 'badge--green' : 'badge--red'}`}>{u.isActive ? 'Active' : 'Deactivated'}</span>
                    </td>
                    <td>{formatDate(u.createdAt)}</td>
                    <td>{u.lastLoginAt ? formatRelativeTime(u.lastLoginAt) : '—'}</td>
                    <td className="num">{u.lessonsCompleted}</td>
                    <td className="num">{u.trades}</td>
                    <td className="watch-actions">
                      {u.isYou ? (
                        <span className="text-muted">—</span>
                      ) : (
                        <>
                          <button
                            type="button"
                            className={`btn btn--sm ${u.isActive ? 'btn--outline btn--danger-outline' : 'btn--outline'}`}
                            onClick={() =>
                              setPending({
                                user: u,
                                changes: { isActive: !u.isActive },
                                text: u.isActive ? `Deactivate ${u.fullName}? They will be logged out and unable to log in.` : `Reactivate ${u.fullName}? They will be able to log in again.`,
                              })
                            }
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            className="btn btn--outline btn--sm"
                            onClick={() =>
                              setPending({
                                user: u,
                                changes: { role: u.role === 'admin' ? 'user' : 'admin' },
                                text: u.role === 'admin' ? `Remove admin rights from ${u.fullName}?` : `Make ${u.fullName} an administrator? They will be able to manage users and content.`,
                              })
                            }
                          >
                            {u.role === 'admin' ? 'Make user' : 'Make admin'}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.pages > 1 && (
            <nav className="pagination" aria-label="Pages">
              <button type="button" className="btn btn--outline btn--sm" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>
                ← Previous
              </button>
              <span>
                Page {data.page} of {data.pages}
              </span>
              <button type="button" className="btn btn--outline btn--sm" disabled={page >= data.pages} onClick={() => update({ page: page + 1 })}>
                Next →
              </button>
            </nav>
          )}
        </>
      )}

      <Modal
        open={Boolean(pending)}
        title="Confirm change"
        onClose={() => setPending(null)}
        busy={busy}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setPending(null)} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn btn--primary" onClick={confirmChange} disabled={busy}>
              {busy ? 'Saving…' : 'Confirm'}
            </button>
          </>
        }
      >
        <p>{pending?.text}</p>
      </Modal>
    </>
  );
}
