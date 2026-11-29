import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import FormField from '../../components/common/FormField';
import Modal from '../../components/common/Modal';
import { Alert, EmptyState, Loader } from '../../components/common/Feedback';
import { adminApi } from '../../api/adminApi';
import { getErrorMessage, getFieldErrors } from '../../api/axios';
import { formatDate } from '../../utils/format';

/*
 * /admin/companies — company profiles and an overview of their data.
 * New companies are always REAL company profiles; fictional sample companies
 * come only from the seed script and are clearly labelled.
 */
const EMPTY = { symbol: '', name: '', sector: '', description: '', website: '', isActive: true };

export default function AdminCompaniesPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const type = params.get('type') || '';
  const status = params.get('status') || '';
  const [input, setInput] = useState(q);
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const load = useCallback(() => {
    adminApi
      .companies({ ...(q && { q }), ...(type && { type }), ...(status && { status }) })
      .then((data) => setState({ status: 'ready', data, error: '' }))
      .catch((err) => setState({ status: 'error', data: null, error: getErrorMessage(err) }));
  }, [q, type, status]);

  useEffect(() => {
    load();
  }, [load]);

  function update(next) {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p, { replace: true });
  }

  async function save(e) {
    e.preventDefault();
    const c = editing;
    const found = {};
    if (!c.id && !/^[A-Za-z0-9]{2,10}$/.test(c.symbol.trim())) found.symbol = 'Symbol must be 2–10 letters or digits';
    if (c.name.trim().length < 2) found.name = 'Company name must be at least 2 characters';
    if (!c.sector) found.sector = 'Choose a sector';
    if (c.website.trim() && !/^https?:\/\/\S+\.\S+/.test(c.website.trim())) found.website = 'Website must start with https://';
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = { name: c.name.trim(), sector: c.sector, description: c.description.trim(), website: c.website.trim(), isActive: c.isActive };
    setBusy(true);
    try {
      const data = c.id ? await adminApi.updateCompany(c.symbol, payload) : await adminApi.createCompany({ ...payload, symbol: c.symbol.trim().toUpperCase() });
      setMessage({ type: 'success', text: data.message });
      setEditing(null);
      load();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    setBusy(true);
    try {
      const data = await adminApi.deleteCompany(deleting.symbol);
      setMessage({ type: 'success', text: data.message });
      load();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setDeleting(null);
      setBusy(false);
    }
  }

  const data = state.data;
  const sectors = data?.sectors || [];

  return (
    <>
      <div className="admin__title-row">
        <h1 className="admin__title">Companies &amp; data</h1>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => {
            setErrors({});
            setEditing({ ...EMPTY });
          }}
        >
          Add real company
        </button>
      </div>

      <Alert type="info">
        <p>
          <strong>Sample</strong> companies are fictional and use generated data for learning. <strong>Real</strong> companies are NEPSE-listed profiles; their prices and
          financial figures are added here with a stated source and are shown to users as historical data, never as live prices.
        </p>
      </Alert>

      <form
        className="explorer-tools"
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: input.trim() });
        }}
      >
        <label className="search-box">
          <span className="sr-only">Search companies</span>
          <input className="input" type="search" placeholder="Search symbol or name" maxLength={50} value={input} onChange={(e) => setInput(e.target.value)} />
        </label>
        <label className="select-field">
          <span className="sr-only">Type</span>
          <select className="input" value={type} onChange={(e) => update({ type: e.target.value })}>
            <option value="">Sample and real</option>
            <option value="sample">Sample only</option>
            <option value="real">Real only</option>
          </select>
        </label>
        <label className="select-field">
          <span className="sr-only">Status</span>
          <select className="input" value={status} onChange={(e) => update({ status: e.target.value })}>
            <option value="">Any status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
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
      {state.status === 'loading' && <Loader text="Loading companies…" />}
      {state.status === 'error' && (
        <Alert type="error" title="Could not load companies">
          <p>{state.error}</p>
        </Alert>
      )}
      {data && data.total === 0 && <EmptyState icon="building" title="No companies found" text="Try a different search or filter." />}

      {data && data.total > 0 && (
        <>
          <p className="text-muted table-caption">{data.total} companies</p>
          <div className="data-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Company</th>
                  <th scope="col">Sector</th>
                  <th scope="col">Type</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="num">
                    Price days
                  </th>
                  <th scope="col">Price data</th>
                  <th scope="col" className="num">
                    Reports
                  </th>
                  <th scope="col" className="num">
                    Holders
                  </th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.companies.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.symbol}</strong>
                      <br />
                      <small className="text-muted">{c.name}</small>
                    </td>
                    <td>{c.sector}</td>
                    <td>
                      <span className={`badge ${c.isSample ? 'badge--gold' : 'badge--blue'}`}>{c.isSample ? 'Sample' : 'Real'}</span>
                    </td>
                    <td>
                      <span className={`badge ${c.isActive ? 'badge--green' : 'badge--red'}`}>{c.isActive ? 'Active' : 'Inactive'}</span>
                    </td>
                    <td className="num">{c.priceDays}</td>
                    <td>{c.priceDays ? `${formatDate(c.priceFrom)} – ${formatDate(c.priceTo)}` : <span className="text-muted">No prices yet</span>}</td>
                    <td className="num">{c.financialReports}</td>
                    <td className="num">{c.holders}</td>
                    <td className="watch-actions">
                      <Link to={`/admin/companies/${c.symbol}`} className="btn btn--primary btn--sm">
                        Data
                      </Link>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => {
                          setErrors({});
                          setEditing({ ...c, id: c.id });
                        }}
                      >
                        Edit
                      </button>
                      {!c.isSample && (
                        <button type="button" className="btn btn--outline btn--sm btn--danger-outline" onClick={() => setDeleting(c)}>
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Modal
        open={Boolean(editing)}
        title={editing?.id ? `Edit ${editing.symbol}` : 'Add a real company'}
        onClose={() => setEditing(null)}
        busy={busy}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setEditing(null)} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="company-form" className="btn btn--primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save company'}
            </button>
          </>
        }
      >
        {editing && (
          <form id="company-form" onSubmit={save} noValidate>
            {editing.isSample && (
              <Alert type="warning">
                <p>This is a fictional sample company. Keep “(Sample)” in its name so users are never misled.</p>
              </Alert>
            )}
            {!editing.id && (
              <FormField
                label="NEPSE symbol"
                name="symbol"
                value={editing.symbol}
                maxLength={10}
                hint="Cannot be changed later."
                onChange={(e) => setEditing({ ...editing, symbol: e.target.value.toUpperCase() })}
                error={errors.symbol}
              />
            )}
            <FormField label="Company name" name="name" value={editing.name} maxLength={150} onChange={(e) => setEditing({ ...editing, name: e.target.value })} error={errors.name} />
            <label className="ta-field form-group">
              <span>Sector</span>
              <select className={`input${errors.sector ? ' input--error' : ''}`} value={editing.sector} onChange={(e) => setEditing({ ...editing, sector: e.target.value })}>
                <option value="">Choose a sector</option>
                {sectors.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              {errors.sector && <span className="form-error">{errors.sector}</span>}
            </label>
            <div className="form-group">
              <label className="form-label" htmlFor="company-desc">
                Description (optional)
              </label>
              <textarea id="company-desc" className="input textarea" rows={3} maxLength={1000} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </div>
            <FormField label="Website (optional)" name="website" type="url" placeholder="https://" maxLength={200} value={editing.website} onChange={(e) => setEditing({ ...editing, website: e.target.value })} error={errors.website} />
            <label className="checkbox">
              <input type="checkbox" checked={editing.isActive} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} />
              <span>Active (inactive companies are hidden from users and cannot be traded)</span>
            </label>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(deleting)}
        title={`Delete ${deleting?.symbol}?`}
        onClose={() => setDeleting(null)}
        busy={busy}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setDeleting(null)} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn btn--sell" onClick={confirmDelete} disabled={busy}>
              Delete permanently
            </button>
          </>
        }
      >
        <p>
          <strong>{deleting?.name}</strong> will be deleted together with its {deleting?.priceDays} price days and {deleting?.financialReports} financial report(s). Users’
          watchlist entries for it are removed; journal entries are kept without the company link.
        </p>
        <p className="text-muted">If any user has traded it, deleting is refused — mark it inactive instead.</p>
      </Modal>
    </>
  );
}
