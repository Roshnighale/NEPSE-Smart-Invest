import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FormField from '../../components/common/FormField';
import Modal from '../../components/common/Modal';
import { Alert, EmptyState, Loader } from '../../components/common/Feedback';
import { adminApi } from '../../api/adminApi';
import { getErrorMessage, getFieldErrors } from '../../api/axios';
import { formatDate } from '../../utils/format';

/*
 * /admin/learning — every learning category and lesson, drafts included.
 * Categories are edited in a dialog; lessons open in the full lesson editor.
 */
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const EMPTY_CATEGORY = { title: '', slug: '', description: '', level: 'Beginner', color: '#0b7a4b', order: '', isPublished: true };

export default function AdminLearningPage() {
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });
  const [message, setMessage] = useState(null);
  const [category, setCategory] = useState(null); // category being edited
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(null); // { kind: 'lesson'|'category', item }
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    adminApi
      .learning()
      .then((data) => setState({ status: 'ready', data, error: '' }))
      .catch((err) => setState({ status: 'error', data: null, error: getErrorMessage(err) }));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function run(action) {
    setBusy(true);
    try {
      const data = await action();
      setMessage({ type: 'success', text: data.message });
      load();
      return true;
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
      setErrors(getFieldErrors(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveCategory(e) {
    e.preventDefault();
    const c = category;
    const found = {};
    if (c.title.trim().length < 3) found.title = 'Title must be at least 3 characters';
    if (c.order !== '' && !(Number.isInteger(Number(c.order)) && Number(c.order) >= 1)) found.order = 'Order must be a whole number from 1';
    setErrors(found);
    if (Object.keys(found).length) return;
    const payload = {
      title: c.title.trim(),
      slug: c.slug.trim(),
      description: c.description.trim(),
      level: c.level,
      color: c.color,
      isPublished: c.isPublished,
      ...(c.order !== '' && { order: Number(c.order) }),
    };
    const ok = await run(() => (c.id ? adminApi.updateCategory(c.id, payload) : adminApi.createCategory(payload)));
    if (ok) setCategory(null);
  }

  async function confirmDelete() {
    const { kind, item } = confirm;
    await run(() => (kind === 'lesson' ? adminApi.deleteLesson(item.id) : adminApi.deleteCategory(item.id)));
    setConfirm(null);
  }

  const categories = state.data?.categories || [];
  const lessonCount = categories.reduce((n, c) => n + c.lessons.length, 0);
  const draftCount = categories.reduce((n, c) => n + c.lessons.filter((l) => !l.isPublished).length, 0);

  return (
    <>
      <div className="admin__title-row">
        <h1 className="admin__title">Lessons</h1>
        <div className="button-row">
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => {
              setErrors({});
              setCategory({ ...EMPTY_CATEGORY });
            }}
          >
            New category
          </button>
          <Link to="/admin/learning/lessons/new" className="btn btn--primary">
            New lesson
          </Link>
        </div>
      </div>

      {message && (
        <Alert type={message.type}>
          <p>{message.text}</p>
        </Alert>
      )}
      {state.status === 'loading' && <Loader text="Loading lessons…" />}
      {state.status === 'error' && (
        <Alert type="error" title="Could not load lessons">
          <p>{state.error}</p>
        </Alert>
      )}

      {state.status === 'ready' && (
        <p className="text-muted table-caption">
          {categories.length} categories · {lessonCount} lessons{draftCount > 0 && ` (${draftCount} draft${draftCount === 1 ? '' : 's'})`}. Drafts are hidden from learners.
        </p>
      )}
      {state.status === 'ready' && categories.length === 0 && <EmptyState icon="book" title="No categories yet" text="Create a category first, then add lessons to it." />}

      {categories.map((c) => (
        <section key={c.id} className="card admin-cat" style={{ '--cat-color': c.color }}>
          <header className="admin-cat__head">
            <div>
              <h2>
                {c.order}. {c.title}
              </h2>
              <p className="text-muted">
                <span className="badge">{c.level}</span> {!c.isPublished && <span className="badge badge--red">Hidden</span>} /learn/{c.slug} · {c.lessons.length} lesson
                {c.lessons.length === 1 ? '' : 's'}
              </p>
            </div>
            <div className="journal-entry__actions">
              <Link to={`/admin/learning/lessons/new?category=${c.id}`} className="btn btn--outline btn--sm">
                Add lesson
              </Link>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => {
                  setErrors({});
                  setCategory({ ...c, order: String(c.order) });
                }}
              >
                Edit category
              </button>
              <button type="button" className="btn btn--outline btn--sm btn--danger-outline" onClick={() => setConfirm({ kind: 'category', item: c })}>
                Delete
              </button>
            </div>
          </header>

          {c.lessons.length === 0 ? (
            <p className="text-muted admin-cat__empty">No lessons in this category yet.</p>
          ) : (
            <div className="data-table">
              <table>
                <thead>
                  <tr>
                    <th scope="col" className="num">
                      #
                    </th>
                    <th scope="col">Lesson</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="num">
                      Completed by
                    </th>
                    <th scope="col">Last edited</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {c.lessons.map((l) => (
                    <tr key={l.id}>
                      <td className="num">{l.order}</td>
                      <td>
                        <strong>{l.title}</strong>
                        <br />
                        <small className="text-muted">
                          {l.slug} · {l.estimatedMinutes} min
                        </small>
                      </td>
                      <td>
                        <span className={`badge ${l.isPublished ? 'badge--green' : ''}`}>{l.isPublished ? 'Published' : 'Draft'}</span>
                      </td>
                      <td className="num">{l.completions}</td>
                      <td>{formatDate(l.updatedAt)}</td>
                      <td className="watch-actions">
                        <Link to={`/admin/learning/lessons/${l.id}`} className="btn btn--outline btn--sm">
                          Edit
                        </Link>
                        <button type="button" className="btn btn--outline btn--sm" disabled={busy} onClick={() => run(() => adminApi.publishLesson(l.id, !l.isPublished))}>
                          {l.isPublished ? 'Unpublish' : 'Publish'}
                        </button>
                        {l.isPublished && c.isPublished && (
                          <Link to={l.path} className="btn btn--outline btn--sm">
                            View
                          </Link>
                        )}
                        <button type="button" className="btn btn--outline btn--sm btn--danger-outline" onClick={() => setConfirm({ kind: 'lesson', item: l })}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}

      {/* ---- Category dialog ---- */}
      <Modal
        open={Boolean(category)}
        title={category?.id ? 'Edit category' : 'New category'}
        onClose={() => setCategory(null)}
        busy={busy}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setCategory(null)} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="category-form" className="btn btn--primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save category'}
            </button>
          </>
        }
      >
        {category && (
          <form id="category-form" onSubmit={saveCategory} noValidate>
            <FormField label="Title" name="cat-title" value={category.title} maxLength={100} onChange={(e) => setCategory({ ...category, title: e.target.value })} error={errors.title} />
            <FormField
              label="Web address (slug)"
              name="cat-slug"
              value={category.slug}
              maxLength={80}
              placeholder="made from the title if empty"
              hint={category.id ? 'Changing it breaks links people have saved to this category.' : 'Lowercase letters, numbers and hyphens.'}
              onChange={(e) => setCategory({ ...category, slug: e.target.value })}
              error={errors.slug}
            />
            <div className="form-group">
              <label className="form-label" htmlFor="cat-desc">
                Description
              </label>
              <textarea id="cat-desc" className="input textarea" rows={3} maxLength={500} value={category.description} onChange={(e) => setCategory({ ...category, description: e.target.value })} />
            </div>
            <div className="form-row">
              <label className="ta-field form-group">
                <span>Level</span>
                <select className="input" value={category.level} onChange={(e) => setCategory({ ...category, level: e.target.value })}>
                  {LEVELS.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </label>
              <FormField label="Order" name="cat-order" type="number" min={1} max={999} value={category.order} placeholder="last" onChange={(e) => setCategory({ ...category, order: e.target.value })} error={errors.order} />
              <label className="ta-field form-group">
                <span>Colour</span>
                <input type="color" className="input input--color" value={category.color} onChange={(e) => setCategory({ ...category, color: e.target.value })} />
              </label>
            </div>
            <label className="checkbox">
              <input type="checkbox" checked={category.isPublished} onChange={(e) => setCategory({ ...category, isPublished: e.target.checked })} />
              <span>Visible to learners</span>
            </label>
          </form>
        )}
      </Modal>

      {/* ---- Delete confirmation ---- */}
      <Modal
        open={Boolean(confirm)}
        title={confirm?.kind === 'lesson' ? 'Delete lesson?' : 'Delete category?'}
        onClose={() => setConfirm(null)}
        busy={busy}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setConfirm(null)} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn btn--sell" onClick={confirmDelete} disabled={busy}>
              Delete permanently
            </button>
          </>
        }
      >
        {confirm?.kind === 'lesson' && (
          <>
            <p>
              “<strong>{confirm.item.title}</strong>” will be permanently deleted.
            </p>
            {confirm.item.completions > 0 && (
              <p>
                {confirm.item.completions} learner{confirm.item.completions === 1 ? ' has' : 's have'} completed it; those progress records are removed too. To hide it without losing progress, use <strong>Unpublish</strong> instead.
              </p>
            )}
          </>
        )}
        {confirm?.kind === 'category' && (
          <p>
            “<strong>{confirm.item.title}</strong>” can only be deleted when it has no lessons
            {confirm.item.lessons.length > 0 && ` (it has ${confirm.item.lessons.length})`}.
          </p>
        )}
      </Modal>
    </>
  );
}
