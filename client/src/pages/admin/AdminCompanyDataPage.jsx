import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import FormField from '../../components/common/FormField';
import Modal from '../../components/common/Modal';
import { Alert, Loader } from '../../components/common/Feedback';
import { adminApi } from '../../api/adminApi';
import { getErrorMessage, getFieldErrors } from '../../api/axios';
import { formatDate, formatNumber } from '../../utils/format';

/*
 * /admin/companies/:symbol — historical prices (CSV upload) and financial figures.
 *
 * Upload flow: choose a CSV file -> "Check file" (nothing is saved, every
 * problem row is listed) -> "Import" with a stated source.
 */
const MAX_FILE_BYTES = 1.9 * 1024 * 1024; // the server accepts up to 2 MB
const FIGURE_LABELS = {
  netProfit: 'Net profit (NPR)',
  totalEquity: 'Total equity (NPR)',
  totalAssets: 'Total assets (NPR)',
  sharesOutstanding: 'Shares outstanding',
  cashDividendPct: 'Cash dividend (%)',
  bonusSharePct: 'Bonus shares (%)',
};
const PERIODS = ['Annual', 'Q1', 'Q2', 'Q3', 'Q4'];
const EMPTY_REPORT = { fiscalYear: '', period: 'Annual', reportDate: '', source: '', ...Object.fromEntries(Object.keys(FIGURE_LABELS).map((k) => [k, ''])) };

export default function AdminCompanyDataPage() {
  const { symbol } = useParams();
  const [prices, setPrices] = useState({ status: 'loading', data: null, error: '' });
  const [fin, setFin] = useState({ status: 'loading', data: null, error: '' });
  const [message, setMessage] = useState(null);

  const loadPrices = useCallback(() => {
    adminApi
      .priceSummary(symbol)
      .then((data) => setPrices({ status: 'ready', data, error: '' }))
      .catch((err) => setPrices({ status: 'error', data: null, error: getErrorMessage(err) }));
  }, [symbol]);
  const loadFinancials = useCallback(() => {
    adminApi
      .financials(symbol)
      .then((data) => setFin({ status: 'ready', data, error: '' }))
      .catch((err) => setFin({ status: 'error', data: null, error: getErrorMessage(err) }));
  }, [symbol]);

  useEffect(() => {
    loadPrices();
    loadFinancials();
  }, [loadPrices, loadFinancials]);

  if (prices.status === 'loading') return <Loader text="Loading company data…" />;
  if (prices.status === 'error') {
    return (
      <Alert type="error" title="Could not load this company">
        <p>{prices.error}</p>
        <p>
          <Link to="/admin/companies">Back to companies</Link>
        </p>
      </Alert>
    );
  }

  const company = prices.data.company;

  return (
    <>
      <Link to="/admin/companies" className="link-button">
        ← Back to companies
      </Link>
      <div className="admin__title-row">
        <h1 className="admin__title">
          {company.symbol} · {company.name}
        </h1>
        <span className={`badge ${company.isSample ? 'badge--gold' : 'badge--blue'}`}>{company.isSample ? 'Sample company' : 'Real company'}</span>
      </div>

      {message && (
        <Alert type={message.type}>
          <p>{message.text}</p>
        </Alert>
      )}

      <PricesSection data={prices.data} symbol={symbol} onChanged={loadPrices} setMessage={setMessage} />
      <FinancialsSection state={fin} company={company} symbol={symbol} onChanged={loadFinancials} setMessage={setMessage} />
    </>
  );
}

/* ================= Prices ================= */
function PricesSection({ data, symbol, onChanged, setMessage }) {
  const { company } = data;
  const [file, setFile] = useState(null); // { name, size, text }
  const [source, setSource] = useState('');
  const [check, setCheck] = useState(null); // dry-run result
  const [result, setResult] = useState(null); // import result
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function chooseFile(e) {
    const f = e.target.files[0];
    setCheck(null);
    setResult(null);
    setError('');
    if (!f) return setFile(null);
    if (!/\.csv$/i.test(f.name)) {
      setFile(null);
      return setError('Please choose a .csv file.');
    }
    if (f.size > MAX_FILE_BYTES) {
      setFile(null);
      return setError('The file is larger than 1.9 MB. Split it into smaller files and upload them one by one.');
    }
    const reader = new FileReader();
    reader.onload = () => setFile({ name: f.name, size: f.size, text: String(reader.result) });
    reader.onerror = () => setError('The file could not be read.');
    reader.readAsText(f);
    return undefined;
  }

  async function runCheck() {
    setBusy(true);
    setError('');
    setResult(null);
    try {
      setCheck(await adminApi.uploadPrices(symbol, { csvText: file.text, dryRun: true }));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function runImport() {
    if (source.trim().length < 3) return setError('Say where the data came from, e.g. “NEPSE website, downloaded 2026-11-27”.');
    setBusy(true);
    setError('');
    try {
      const res = await adminApi.uploadPrices(symbol, { csvText: file.text, source: source.trim() });
      setResult(res);
      setCheck(null);
      setFile(null);
      setMessage({ type: 'success', text: res.message });
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
    return undefined;
  }

  async function deleteAll() {
    setBusy(true);
    try {
      const res = await adminApi.deletePrices(symbol);
      setMessage({ type: 'success', text: res.message });
      onChanged();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setConfirmDelete(false);
      setBusy(false);
    }
  }

  return (
    <section className="card admin-panel">
      <h2>Historical prices</h2>
      <p>
        <strong>{formatNumber(data.priceDays)}</strong> trading day{data.priceDays === 1 ? '' : 's'} stored.
      </p>
      {data.datasets.map((d) => (
        <p key={d.id} className="dataset-line">
          <span className={`badge ${d.isSample ? 'badge--gold' : 'badge--blue'}`}>{d.isSample ? 'SAMPLE' : 'Real data'}</span> {d.name} · Source: {d.source}
          {d.coverageFrom && ` · ${formatDate(d.coverageFrom)} – ${formatDate(d.coverageTo)}`} · updated {formatDate(d.lastUpdated)}
        </p>
      ))}

      {data.recent.length > 0 && (
        <details className="admin-details">
          <summary>Latest {data.recent.length} days</summary>
          <div className="data-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col" className="num">Open</th>
                  <th scope="col" className="num">High</th>
                  <th scope="col" className="num">Low</th>
                  <th scope="col" className="num">Close</th>
                  <th scope="col" className="num">Volume</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((r) => (
                  <tr key={r.date}>
                    <td>{formatDate(r.date)}</td>
                    <td className="num">{formatNumber(r.open, 2)}</td>
                    <td className="num">{formatNumber(r.high, 2)}</td>
                    <td className="num">{formatNumber(r.low, 2)}</td>
                    <td className="num">{formatNumber(r.close, 2)}</td>
                    <td className="num">{formatNumber(r.volume)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}

      {company.isSample ? (
        <Alert type="info">
          <p>Sample companies use generated sample prices from the seed script, so CSV upload is turned off for them.</p>
        </Alert>
      ) : (
        <div className="upload-box">
          <h3>Upload prices from a CSV file</h3>
          <p className="form-hint">
            Columns: <code>Date, Open, High, Low, Close (or LTP), Volume (or Qty)</code>. Dates as YYYY-MM-DD. Existing days are updated, new days added. Maximum 1.9 MB.
          </p>
          <div className="form-group">
            <label className="form-label" htmlFor="csv-file">
              CSV file
            </label>
            <input id="csv-file" type="file" accept=".csv,text/csv" className="input" onChange={chooseFile} />
            {file && (
              <p className="form-hint">
                {file.name} · {formatNumber(file.size / 1024, 1)} KB
              </p>
            )}
          </div>
          {file && !check && (
            <button type="button" className="btn btn--outline" disabled={busy} onClick={runCheck}>
              {busy ? 'Checking…' : 'Check file'}
            </button>
          )}

          {check && (
            <div className="upload-check">
              <p>
                <strong>{formatNumber(check.validRows)}</strong> valid row(s){check.validRows > 0 && ` from ${formatDate(check.firstDate)} to ${formatDate(check.lastDate)}`}:{' '}
                {check.newDays} new day(s), {check.existingDays} already stored (will be updated).
              </p>
              {check.errorCount > 0 && (
                <>
                  <p className="form-error">
                    {check.errorCount} row(s) have problems and will be skipped{check.errorCount > check.errors.length && ` (first ${check.errors.length} shown)`}:
                  </p>
                  <ul className="upload-errors">
                    {check.errors.map((e) => (
                      <li key={`${e.line}-${e.message}`}>
                        {e.line > 0 ? `Line ${e.line}: ` : ''}
                        {e.message}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {check.validRows > 0 && (
                <>
                  <FormField
                    label="Source of this data"
                    name="source"
                    value={source}
                    maxLength={300}
                    placeholder="e.g. NEPSE website (nepalstock.com), downloaded 2026-11-27"
                    hint="Shown to users next to the prices."
                    onChange={(e) => setSource(e.target.value)}
                  />
                  <button type="button" className="btn btn--primary" disabled={busy} onClick={runImport}>
                    {busy ? 'Importing…' : `Import ${formatNumber(check.validRows)} row(s)`}
                  </button>
                </>
              )}
            </div>
          )}
          {result && result.errorCount > 0 && <p className="text-muted">{result.errorCount} row(s) were skipped.</p>}
          {error && <p className="form-error">{error}</p>}

          {data.priceDays > 0 && (
            <p className="upload-delete">
              <button type="button" className="btn btn--outline btn--sm btn--danger-outline" onClick={() => setConfirmDelete(true)}>
                Delete all prices for {company.symbol}
              </button>
            </p>
          )}
        </div>
      )}

      <Modal
        open={confirmDelete}
        title={`Delete all ${company.symbol} prices?`}
        onClose={() => setConfirmDelete(false)}
        busy={busy}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setConfirmDelete(false)} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn btn--sell" onClick={deleteAll} disabled={busy}>
              Delete prices
            </button>
          </>
        }
      >
        <p>All {formatNumber(data.priceDays)} stored days will be permanently deleted. Charts, analysis and trading for this company will stop working until new prices are uploaded.</p>
        <p className="text-muted">This is refused while any user holds the company in their virtual portfolio.</p>
      </Modal>
    </section>
  );
}

/* ================= Financial figures ================= */
function FinancialsSection({ state, company, symbol, onChanged, setMessage }) {
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const toNumber = (v) => (String(v).trim() === '' ? null : Number(String(v).replace(/,/g, '')));

  async function save(e) {
    e.preventDefault();
    const found = {};
    if (!/^\d{4}\/\d{2}$/.test(editing.fiscalYear.trim())) found.fiscalYear = 'Fiscal year must look like 2081/82';
    for (const k of Object.keys(FIGURE_LABELS)) {
      const n = toNumber(editing[k]);
      if (n !== null && !Number.isFinite(n)) found[k] = 'Enter a number, or leave empty if not available';
    }
    if (!company.isSample && editing.source.trim().length < 3) found.source = 'Say where these figures came from';
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = {
      fiscalYear: editing.fiscalYear.trim(),
      period: editing.period,
      ...Object.fromEntries(Object.keys(FIGURE_LABELS).map((k) => [k, toNumber(editing[k])])),
      ...(editing.reportDate && { reportDate: editing.reportDate }),
      ...(!company.isSample && { source: editing.source.trim() }),
    };
    setBusy(true);
    try {
      const data = await adminApi.saveFinancials(symbol, payload);
      setMessage({ type: 'success', text: data.message });
      setEditing(null);
      onChanged();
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
      const data = await adminApi.deleteFinancials(symbol, deleting.id);
      setMessage({ type: 'success', text: data.message });
      onChanged();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setDeleting(null);
      setBusy(false);
    }
  }

  const reports = state.data?.reports || [];
  const lastSource = reports.find((r) => r.dataset && !r.dataset.isSample)?.dataset.source || '';

  return (
    <section className="card admin-panel">
      <div className="admin__title-row">
        <h2>Financial figures</h2>
        <button
          type="button"
          className="btn btn--primary btn--sm"
          onClick={() => {
            setErrors({});
            setEditing({ ...EMPTY_REPORT, source: lastSource });
          }}
        >
          Add fiscal year
        </button>
      </div>
      <p className="form-hint">Ratios (EPS, P/E, ROE, ROA, book value, dividend yield) are calculated from these figures automatically. Leave a figure empty when it is not available.</p>

      {state.status === 'loading' && <Loader text="Loading financial figures…" />}
      {state.status === 'error' && (
        <Alert type="error">
          <p>{state.error}</p>
        </Alert>
      )}
      {state.status === 'ready' && reports.length === 0 && <p className="text-muted">No financial figures yet.</p>}
      {reports.length > 0 && (
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Year</th>
                {Object.values(FIGURE_LABELS).map((l) => (
                  <th key={l} scope="col" className="num">
                    {l}
                  </th>
                ))}
                <th scope="col">Source</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.fiscalYear}
                    {r.period !== 'Annual' && ` ${r.period}`}
                  </td>
                  {Object.keys(FIGURE_LABELS).map((k) => (
                    <td key={k} className="num">
                      {r[k] === null ? <span className="text-muted">n/a</span> : formatNumber(r[k], k.endsWith('Pct') ? 2 : 0)}
                    </td>
                  ))}
                  <td>
                    {r.dataset ? (
                      <>
                        <span className={`badge ${r.dataset.isSample ? 'badge--gold' : 'badge--blue'}`}>{r.dataset.isSample ? 'SAMPLE' : 'Real'}</span> <small>{r.dataset.source}</small>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="watch-actions">
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => {
                        setErrors({});
                        setEditing({
                          ...EMPTY_REPORT,
                          fiscalYear: r.fiscalYear,
                          period: r.period,
                          reportDate: r.reportDate ? r.reportDate.slice(0, 10) : '',
                          source: r.dataset && !r.dataset.isSample ? r.dataset.source : '',
                          ...Object.fromEntries(Object.keys(FIGURE_LABELS).map((k) => [k, r[k] === null ? '' : String(r[k])])),
                          existing: true,
                        });
                      }}
                    >
                      Edit
                    </button>
                    <button type="button" className="btn btn--outline btn--sm btn--danger-outline" onClick={() => setDeleting(r)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        title={editing?.existing ? `Edit ${editing.fiscalYear} (${editing.period})` : 'Add financial figures'}
        onClose={() => setEditing(null)}
        busy={busy}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setEditing(null)} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="financials-form" className="btn btn--primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save figures'}
            </button>
          </>
        }
      >
        {editing && (
          <form id="financials-form" onSubmit={save} noValidate>
            {company.isSample && (
              <Alert type="warning">
                <p>This is a sample company, so these figures are stored as SAMPLE data.</p>
              </Alert>
            )}
            <div className="form-row">
              <FormField
                label="Fiscal year"
                name="fiscalYear"
                placeholder="2081/82"
                maxLength={7}
                value={editing.fiscalYear}
                disabled={editing.existing}
                onChange={(e) => setEditing({ ...editing, fiscalYear: e.target.value })}
                error={errors.fiscalYear}
              />
              <label className="ta-field form-group">
                <span>Period</span>
                <select className="input" value={editing.period} disabled={editing.existing} onChange={(e) => setEditing({ ...editing, period: e.target.value })}>
                  {PERIODS.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
            </div>
            <p className="form-hint">Saving a year that already exists replaces its figures.</p>
            <div className="form-row form-row--2">
              {Object.entries(FIGURE_LABELS).map(([k, label]) => (
                <FormField key={k} label={label} name={k} inputMode="decimal" value={editing[k]} placeholder="not available" onChange={(e) => setEditing({ ...editing, [k]: e.target.value })} error={errors[k]} />
              ))}
            </div>
            <FormField label="Report date (optional)" name="reportDate" type="date" value={editing.reportDate} onChange={(e) => setEditing({ ...editing, reportDate: e.target.value })} error={errors.reportDate} />
            {!company.isSample && (
              <FormField
                label="Source"
                name="source"
                maxLength={300}
                placeholder="e.g. Annual report 2081/82, page 12"
                hint="Shown to users with the ratios. One source is kept per company (the latest one entered)."
                value={editing.source}
                onChange={(e) => setEditing({ ...editing, source: e.target.value })}
                error={errors.source}
              />
            )}
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(deleting)}
        title="Delete financial figures?"
        onClose={() => setDeleting(null)}
        busy={busy}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setDeleting(null)} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn btn--sell" onClick={confirmDelete} disabled={busy}>
              Delete
            </button>
          </>
        }
      >
        <p>
          The {deleting?.fiscalYear} ({deleting?.period}) figures for {company.symbol} will be permanently deleted.
        </p>
      </Modal>
    </section>
  );
}
