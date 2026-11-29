import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import FormField from '../../components/common/FormField';
import { Alert, Loader } from '../../components/common/Feedback';
import { journalApi } from '../../api/tradingApi';
import { marketApi } from '../../api/marketApi';
import { getErrorMessage, getFieldErrors } from '../../api/axios';

/*
 * /journal/new                         -> new entry
 * /journal/new?tx=<id>&symbol=ECBL&title=…  -> new entry linked to a trade (from the history page)
 * /journal/:id/edit                    -> edit an existing entry
 */
const TYPES = ['Trade', 'Observation', 'Lesson learned'];
const EMPTY = { title: '', entryType: 'Trade', symbol: '', transactionId: '', tradeReason: '', observations: '', lessonsLearned: '', tags: '' };

const PROMPTS = {
  tradeReason: 'Why did you buy or sell? E.g. “EPS grew 11% and the price moved above its 20-day SMA.”',
  observations: 'What did you notice? Price, volume, news, how you felt…',
  lessonsLearned: 'What would you do the same or differently next time?',
};

export default function JournalFormPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState(() =>
    isEdit
      ? EMPTY
      : {
          ...EMPTY,
          symbol: (params.get('symbol') || '').toUpperCase(),
          transactionId: params.get('tx') || '',
          title: params.get('title') || '',
          entryType: TYPES.includes(params.get('type')) ? params.get('type') : 'Trade',
        },
  );
  const [linkedTrade, setLinkedTrade] = useState(isEdit ? null : params.get('tx') ? params.get('title') || 'Selected trade' : null);
  const [companies, setCompanies] = useState([]);
  const [status, setStatus] = useState(isEdit ? 'loading' : 'ready');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    marketApi
      .listCompanies()
      .then((d) => setCompanies(d.companies))
      .catch(() => setCompanies([]));
  }, []);

  useEffect(() => {
    if (!isEdit) return undefined;
    let cancelled = false;
    journalApi
      .get(id)
      .then((e) => {
        if (cancelled) return;
        setForm({
          title: e.title,
          entryType: e.entryType,
          symbol: e.symbol || '',
          transactionId: e.transaction?.id || '',
          tradeReason: e.tradeReason,
          observations: e.observations,
          lessonsLearned: e.lessonsLearned,
          tags: e.tags.join(', '),
        });
        setLinkedTrade(e.transaction ? `${e.transaction.type} ${e.transaction.quantity} @ NPR ${e.transaction.price}` : null);
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setServerError(getErrorMessage(err));
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [id, isEdit]);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  }

  function validate(tags) {
    const found = {};
    const title = form.title.trim();
    if (title.length < 3 || title.length > 100) found.title = 'Title must be 3–100 characters';
    if (!form.tradeReason.trim() && !form.observations.trim() && !form.lessonsLearned.trim()) {
      found.tradeReason = 'Write at least one of: reason, observations or lessons learned';
    }
    for (const f of ['tradeReason', 'observations', 'lessonsLearned']) if (form[f].length > 2000) found[f] = 'Maximum 2000 characters';
    if (tags.length > 5) found.tags = 'Use at most 5 tags';
    if (tags.some((t) => t.length > 20)) found.tags = 'Each tag can be at most 20 characters';
    return found;
  }

  async function submit(e) {
    e.preventDefault();
    setServerError('');
    const tags = form.tags
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);
    const found = validate(tags);
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = {
      title: form.title.trim(),
      entryType: form.entryType,
      symbol: form.symbol || undefined,
      transactionId: form.transactionId || undefined,
      tradeReason: form.tradeReason.trim(),
      observations: form.observations.trim(),
      lessonsLearned: form.lessonsLearned.trim(),
      tags,
    };
    setSaving(true);
    try {
      if (isEdit) await journalApi.update(id, payload);
      else await journalApi.create(payload);
      navigate('/journal', { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err));
      setErrors(getFieldErrors(err));
      setSaving(false);
    }
  }

  const textArea = (name, label) => (
    <div className="form-group">
      <label className="form-label" htmlFor={`field-${name}`}>
        {label}
      </label>
      <textarea
        id={`field-${name}`}
        name={name}
        rows={4}
        maxLength={2000}
        className={`input textarea${errors[name] ? ' input--error' : ''}`}
        placeholder={PROMPTS[name]}
        value={form[name]}
        onChange={change}
      />
      <p className="form-hint">{form[name].length} / 2000</p>
      {errors[name] && <p className="form-error">{errors[name]}</p>}
    </div>
  );

  return (
    <>
      <PageHeader
        title={isEdit ? 'Edit journal entry' : 'New journal entry'}
        subtitle="Honest notes about your decisions turn mistakes into lessons."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Journal', to: '/journal' }, { label: isEdit ? 'Edit' : 'New' }]}
      />
      <div className="container page">
        {status === 'loading' && <Loader text="Loading entry…" />}
        {serverError && (
          <Alert type="error">
            <p>{serverError}</p>
          </Alert>
        )}

        {status === 'ready' && (
          <form className="card journal-form" onSubmit={submit} noValidate>
            <FormField label="Title" name="title" value={form.title} onChange={change} error={errors.title} maxLength={100} placeholder="e.g. Bought ECBL after strong results" />

            <div className="journal-form__row">
              <label className="ta-field">
                <span>Type</span>
                <select className="input" name="entryType" value={form.entryType} onChange={change}>
                  {TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ta-field">
                <span>Company (optional)</span>
                <select className="input" name="symbol" value={form.symbol} onChange={change}>
                  <option value="">None</option>
                  {companies.map((c) => (
                    <option key={c.symbol} value={c.symbol}>
                      {c.symbol} — {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {form.transactionId && (
              <Alert type="info">
                <p>
                  Linked to your trade: <strong>{linkedTrade}</strong>{' '}
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => {
                      setForm({ ...form, transactionId: '' });
                      setLinkedTrade(null);
                    }}
                  >
                    Remove link
                  </button>
                </p>
              </Alert>
            )}

            {textArea('tradeReason', 'Reason for the trade')}
            {textArea('observations', 'Observations')}
            {textArea('lessonsLearned', 'Lessons learned')}

            <FormField label="Tags (optional, comma-separated, up to 5)" name="tags" value={form.tags} onChange={change} error={errors.tags} placeholder="banking, breakout, patience" />

            <div className="button-row">
              <button type="submit" className="btn btn--primary" disabled={saving}>
                {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Save entry'}
              </button>
              <Link to="/journal" className="btn btn--outline">
                Cancel
              </Link>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
