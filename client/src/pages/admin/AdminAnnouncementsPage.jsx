import { useCallback, useEffect, useState } from 'react';
import FormField from '../../components/common/FormField';
import Modal from '../../components/common/Modal';
import { Alert, EmptyState, Loader } from '../../components/common/Feedback';
import { adminApi } from '../../api/adminApi';
import { getErrorMessage, getFieldErrors } from '../../api/axios';
import { formatDate } from '../../utils/format';

/*
 * /admin/announcements — write, publish, edit and delete announcements.
 * Drafts are only visible here; published ones appear on /announcements and the home page.
 */
const EMPTY = { title: '', body: '', type: 'info', isPublished: true };
const TYPE_LABELS = { info: 'Information', update: 'Update', maintenance: 'Maintenance' };

export default function AdminAnnouncementsPage() {
  const [state, setState] = useState({ status: 'loading', items: [], error: '' });
  const [editing, setEditing] = useState(null); // null = closed, {id?, ...fields}
  const [errors, setErrors] = useState({});
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const load = useCallback(() => {
    adminApi
      .announcements()
      .then((items) => setState({ status: 'ready', items, error: '' }))
      .catch((err) => setState({ status: 'error', items: [], error: getErrorMessage(err) }));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function validate(f) {
    const found = {};
    if (f.title.trim().length < 3 || f.title.trim().length > 150) found.title = 'Title must be 3–150 characters';
    if (f.body.trim().length < 10 || f.body.trim().length > 3000) found.body = 'Message must be 10–3000 characters';
    return found;
  }

  async function save(e) {
    e.preventDefault();
    const found = validate(editing);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    const payload = { title: editing.title.trim(), body: editing.body.trim(), type: editing.type, isPublished: editing.isPublished };
    try {
      const data = editing.id ? await adminApi.updateAnnouncement(editing.id, payload) : await adminApi.createAnnouncement(payload);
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
      const data = await adminApi.deleteAnnouncement(deleting.id);
      setMessage({ type: 'success', text: data.message });
      setDeleting(null);
      load();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="admin__title-row">
        <h1 className="admin__title">Announcements</h1>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => {
            setErrors({});
            setEditing({ ...EMPTY });
          }}
        >
          New announcement
        </button>
      </div>

      {message && (
        <Alert type={message.type}>
          <p>{message.text}</p>
        </Alert>
      )}
      {state.status === 'loading' && <Loader text="Loading announcements…" />}
      {state.status === 'error' && (
        <Alert type="error">
          <p>{state.error}</p>
        </Alert>
      )}
      {state.status === 'ready' && state.items.length === 0 && <EmptyState icon="info" title="No announcements yet" text="Write the first one to inform users about new lessons, data updates or maintenance." />}

      <div className="journal-list">
        {state.items.map((a) => (
          <article key={a.id} className="card journal-entry">
            <header className="journal-entry__head">
              <div>
                <span className={`badge ${a.isPublished ? 'badge--green' : ''}`}>{a.isPublished ? 'Published' : 'Draft'}</span> <span className="badge badge--blue">{TYPE_LABELS[a.type]}</span>
                <h2>{a.title}</h2>
                <p className="text-muted journal-entry__meta">
                  {a.isPublished ? `Published ${formatDate(a.publishedAt)}` : `Created ${formatDate(a.createdAt)}`} · by {a.author || 'unknown'}
                </p>
              </div>
              <div className="journal-entry__actions">
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={() => {
                    setErrors({});
                    setEditing({ id: a.id, title: a.title, body: a.body, type: a.type, isPublished: a.isPublished });
                  }}
                >
                  Edit
                </button>
                <button type="button" className="btn btn--outline btn--sm btn--danger-outline" onClick={() => setDeleting(a)}>
                  Delete
                </button>
              </div>
            </header>
            <p className="announcement-body">{a.body}</p>
          </article>
        ))}
      </div>

      <Modal
        open={Boolean(editing)}
        title={editing?.id ? 'Edit announcement' : 'New announcement'}
        onClose={() => setEditing(null)}
        busy={busy}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setEditing(null)} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="announcement-form" className="btn btn--primary" disabled={busy}>
              {busy ? 'Saving…' : editing?.isPublished ? 'Save and publish' : 'Save draft'}
            </button>
          </>
        }
      >
        {editing && (
          <form id="announcement-form" onSubmit={save} noValidate>
            <FormField label="Title" name="title" value={editing.title} maxLength={150} onChange={(e) => setEditing({ ...editing, title: e.target.value })} error={errors.title} />
            <div className="form-group">
              <label className="form-label" htmlFor="ann-body">
                Message
              </label>
              <textarea id="ann-body" className={`input textarea${errors.body ? ' input--error' : ''}`} rows={6} maxLength={3000} value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} />
              <p className="form-hint">{editing.body.length} / 3000</p>
              {errors.body && <p className="form-error">{errors.body}</p>}
            </div>
            <label className="ta-field form-group">
              <span>Type</span>
              <select className="input" value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value })}>
                {Object.entries(TYPE_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className="checkbox">
              <input type="checkbox" checked={editing.isPublished} onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })} />
              <span>Published (visible to everyone)</span>
            </label>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(deleting)}
        title="Delete announcement?"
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
          “<strong>{deleting?.title}</strong>” will be permanently deleted.
        </p>
      </Modal>
    </>
  );
}
