import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import FormField from '../../components/common/FormField';
import Icon from '../../components/common/Icon';
import { Alert, Loader } from '../../components/common/Feedback';
import BlockRenderer from '../../components/learn/BlockRenderer';
import { adminApi } from '../../api/adminApi';
import { getErrorMessage } from '../../api/axios';

/*
 * /admin/learning/lessons/new  and  /admin/learning/lessons/:id
 *
 * Lesson editor with a live preview. A lesson is a list of typed blocks
 * (heading, paragraph, list, steps, table, example, tip, warning, formula).
 * Lists are typed one item per line; tables use " | " between cells.
 * The server cleans and checks everything again before saving.
 */
const BLOCK_INFO = {
  heading: { label: 'Heading', hint: 'Section title — also appears in “On this page”.' },
  paragraph: { label: 'Paragraph', hint: 'Use **bold** for bold text. Leave a blank line between paragraphs.' },
  list: { label: 'Bullet list', hint: 'One item per line.' },
  steps: { label: 'Numbered steps', hint: 'One step per line.' },
  table: { label: 'Table', hint: 'First box: column headers separated by |. Second box: one row per line, cells separated by |.' },
  example: { label: 'Example', hint: 'A worked example, ideally with NPR amounts from Nepal.' },
  tip: { label: 'Tip', hint: 'A short helpful tip.' },
  warning: { label: 'Warning', hint: 'Something important the learner must not miss.' },
  formula: { label: 'Formula', hint: 'Title, the formula itself, and a short explanation.' },
};
const BLOCK_TYPES = Object.keys(BLOCK_INFO);
const MAX_RELATED = 6;

let nextKey = 1;
const newKey = () => `b${nextKey++}`;
const splitCells = (line) => line.split('|').map((c) => c.trim());
const lines = (text) =>
  String(text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

/** Server block -> editor block (lists and tables become plain text). */
function toEditable(block) {
  return {
    key: newKey(),
    type: block.type,
    text: block.text || '',
    title: block.title || '',
    caption: block.caption || '',
    ordered: Boolean(block.ordered),
    itemsText: (block.items || []).join('\n'),
    headersText: (block.headers || []).join(' | '),
    rowsText: (block.rows || []).map((r) => r.join(' | ')).join('\n'),
  };
}

/** Editor block -> the shape the API (and BlockRenderer) uses. */
function toApiBlock(b) {
  switch (b.type) {
    case 'list':
      return { type: 'list', items: lines(b.itemsText), ordered: b.ordered };
    case 'steps':
      return { type: 'steps', items: lines(b.itemsText) };
    case 'table': {
      const headers = splitCells(b.headersText).filter(Boolean);
      const rows = lines(b.rowsText).map((l) => headers.map((_, i) => splitCells(l)[i] || ''));
      return { type: 'table', headers, rows, ...(b.caption.trim() && { caption: b.caption.trim() }) };
    }
    case 'example':
      return { type: 'example', text: b.text.trim(), ...(b.title.trim() && { title: b.title.trim() }) };
    case 'formula':
      return { type: 'formula', text: b.text.trim(), ...(b.title.trim() && { title: b.title.trim() }), ...(b.caption.trim() && { caption: b.caption.trim() }) };
    default:
      return { type: b.type, text: b.text.trim() };
  }
}

/** True when a block has enough content to be shown in the preview. */
function hasContent(block) {
  if (block.type === 'list' || block.type === 'steps') return block.items.length > 0;
  if (block.type === 'table') return block.headers.length > 0 && block.rows.length > 0;
  return Boolean(block.text);
}

const emptyForm = (categoryId = '') => ({
  categoryId,
  title: '',
  slug: '',
  summary: '',
  estimatedMinutes: '5',
  order: '',
  isPublished: false,
  blocks: [toEditable({ type: 'heading', text: '' }), toEditable({ type: 'paragraph', text: '' })],
  keyTerms: [],
  takeawaysText: '',
  relatedLessons: [],
});

function formFromLesson(l) {
  return {
    categoryId: l.categoryId,
    title: l.title,
    slug: l.slug,
    summary: l.summary,
    estimatedMinutes: String(l.estimatedMinutes),
    order: String(l.order),
    isPublished: l.isPublished,
    blocks: l.blocks.map(toEditable),
    keyTerms: l.keyTerms.map((t) => ({ ...t })),
    takeawaysText: l.keyTakeaways.join('\n'),
    relatedLessons: l.relatedLessons,
  };
}

function toPayload(form) {
  return {
    categoryId: form.categoryId,
    title: form.title.trim(),
    slug: form.slug.trim(),
    summary: form.summary.trim(),
    estimatedMinutes: Number(form.estimatedMinutes) || 5,
    ...(form.order !== '' && { order: Number(form.order) }),
    isPublished: form.isPublished,
    blocks: form.blocks.map(toApiBlock),
    keyTerms: form.keyTerms.map((t) => ({ term: t.term.trim(), definition: t.definition.trim() })).filter((t) => t.term || t.definition),
    keyTakeaways: lines(form.takeawaysText),
    relatedLessons: form.relatedLessons,
  };
}

export default function AdminLessonEditorPage() {
  const { id } = useParams();
  const isNew = !id;
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [load, setLoad] = useState({ status: 'loading', error: '' });
  const [catalog, setCatalog] = useState([]); // categories with their lessons
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(''); // JSON of the last saved version (for "unsaved changes")
  const [lessonPath, setLessonPath] = useState(null);
  const [errors, setErrors] = useState({ fields: {}, list: [] });
  const [message, setMessage] = useState(() => (location.state?.created ? { type: 'success', text: 'Lesson created.' } : null));
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState('split'); // split | edit | preview
  const messageRef = useRef(null);

  // ---- Load categories (and the lesson when editing) ----
  useEffect(() => {
    let active = true;
    Promise.all([adminApi.learning(), isNew ? null : adminApi.lesson(id)])
      .then(([learning, lesson]) => {
        if (!active) return;
        setCatalog(learning.categories);
        const initial = lesson ? formFromLesson(lesson) : emptyForm(params.get('category') || learning.categories[0]?.id || '');
        setForm(initial);
        setSaved(JSON.stringify(toPayload(initial)));
        setLessonPath(lesson?.isPublished ? lesson.path : null);
        setLoad({ status: 'ready', error: '' });
      })
      .catch((err) => active && setLoad({ status: 'error', error: getErrorMessage(err) }));
    return () => {
      active = false;
    };
  }, [id, isNew, params]);

  const payload = useMemo(() => (form ? toPayload(form) : null), [form]);
  const dirty = Boolean(payload) && JSON.stringify(payload) !== saved;

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);

    // Also ask before following any link inside the site (admin sidebar, top
    // menu, footer…). Runs in the capture phase, before React Router's <Link>
    // handles the click; preventDefault stops the navigation.
    const guardLinks = (e) => {
      const link = e.target.closest?.('a[href]');
      if (!link || link.target === '_blank' || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      if (!window.confirm('You have unsaved changes. Leave without saving?')) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    document.addEventListener('click', guardLinks, true);

    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('click', guardLinks, true);
    };
  }, [dirty]);

  const set = (changes) => setForm((f) => ({ ...f, ...changes }));
  const setBlock = (index, changes) => setForm((f) => ({ ...f, blocks: f.blocks.map((b, i) => (i === index ? { ...b, ...changes } : b)) }));
  const moveBlock = (index, delta) =>
    setForm((f) => {
      const blocks = [...f.blocks];
      const [b] = blocks.splice(index, 1);
      blocks.splice(index + delta, 0, b);
      return { ...f, blocks };
    });
  const removeBlock = (index) => setForm((f) => ({ ...f, blocks: f.blocks.filter((_, i) => i !== index) }));
  const addBlock = (type) => setForm((f) => ({ ...f, blocks: [...f.blocks, toEditable({ type })] }));

  const showMessage = useCallback((m) => {
    setMessage(m);
    requestAnimationFrame(() => messageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }, []);

  async function save(e) {
    e.preventDefault();
    // Quick checks here; the server checks everything again.
    const fields = {};
    if (!form.categoryId) fields.categoryId = 'Choose a category';
    if (form.title.trim().length < 3) fields.title = 'Title must be at least 3 characters';
    if (form.summary.trim().length < 10) fields.summary = 'Summary must be at least 10 characters';
    if (form.blocks.length === 0) fields.blocks = 'Add at least one content block';
    if (Object.keys(fields).length) {
      setErrors({ fields, list: Object.values(fields) });
      showMessage({ type: 'error', text: 'Please fix the highlighted fields.' });
      return;
    }

    setBusy(true);
    try {
      const data = isNew ? await adminApi.createLesson(payload) : await adminApi.updateLesson(id, payload);
      setErrors({ fields: {}, list: [] });
      const fresh = formFromLesson(data.lesson);
      setForm(fresh);
      setSaved(JSON.stringify(toPayload(fresh)));
      setLessonPath(data.lesson.isPublished ? data.lesson.path : null);
      showMessage({ type: 'success', text: data.message });
      if (isNew) navigate(`/admin/learning/lessons/${data.lesson.id}`, { replace: true, state: { created: true } });
    } catch (err) {
      const list = err.response?.data?.errors || [];
      setErrors({ fields: Object.fromEntries(list.map((x) => [x.field, x.message])), list: list.map((x) => x.message) });
      showMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  function leave() {
    if (dirty && !window.confirm('You have unsaved changes. Leave without saving?')) return;
    navigate('/admin/learning');
  }

  if (load.status === 'loading') return <Loader text="Loading lesson editor…" />;
  if (load.status === 'error') {
    return (
      <Alert type="error" title="Could not open the lesson">
        <p>{load.error}</p>
        <p>
          <Link to="/admin/learning">Back to lessons</Link>
        </p>
      </Alert>
    );
  }
  if (catalog.length === 0) {
    return (
      <Alert type="info" title="Create a category first">
        <p>
          Every lesson belongs to a category. <Link to="/admin/learning">Go to Lessons</Link> and choose “New category”.
        </p>
      </Alert>
    );
  }

  const category = catalog.find((c) => c.id === form.categoryId);
  const otherLessons = catalog.flatMap((c) => c.lessons.filter((l) => l.id !== id).map((l) => ({ ...l, categoryTitle: c.title })));
  const previewBlocks = payload.blocks.filter(hasContent);

  return (
    <form onSubmit={save} noValidate className="lesson-editor">
      <div className="admin__title-row">
        <div>
          <button type="button" className="link-button" onClick={leave}>
            ← Back to lessons
          </button>
          <h1 className="admin__title">{isNew ? 'New lesson' : 'Edit lesson'}</h1>
        </div>
        <div className="button-row">
          <div className="segmented" role="group" aria-label="Editor layout">
            {[
              ['edit', 'Editor'],
              ['split', 'Both'],
              ['preview', 'Preview'],
            ].map(([v, label]) => (
              <button key={v} type="button" className={view === v ? 'active' : undefined} aria-pressed={view === v} onClick={() => setView(v)}>
                {label}
              </button>
            ))}
          </div>
          {lessonPath && !dirty && (
            <Link to={lessonPath} className="btn btn--outline">
              View live
            </Link>
          )}
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'Saving…' : form.isPublished ? 'Save and publish' : 'Save draft'}
          </button>
        </div>
      </div>

      <div ref={messageRef}>
        {message && (
          <Alert type={message.type}>
            <p>{message.text}</p>
            {message.type === 'error' && errors.list.length > 1 && (
              <ul className="editor-errors">
                {errors.list.slice(0, 12).map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            )}
          </Alert>
        )}
        {dirty && <p className="editor-dirty">Unsaved changes</p>}
      </div>

      <div className={`lesson-editor__grid lesson-editor__grid--${view}`}>
        {/* ================= Editor ================= */}
        {view !== 'preview' && (
          <div className="lesson-editor__form">
            <fieldset className="card editor-section">
              <legend>Lesson details</legend>
              <label className="ta-field form-group">
                <span>Category</span>
                <select className={`input${errors.fields.categoryId ? ' input--error' : ''}`} value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
                  {catalog.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                      {c.isPublished ? '' : ' (hidden)'}
                    </option>
                  ))}
                </select>
                {errors.fields.categoryId && <span className="form-error">{errors.fields.categoryId}</span>}
              </label>
              <FormField label="Title" name="title" value={form.title} maxLength={150} onChange={(e) => set({ title: e.target.value })} error={errors.fields.title} />
              <FormField
                label="Web address (slug)"
                name="slug"
                value={form.slug}
                maxLength={80}
                placeholder="made from the title if empty"
                hint={isNew ? 'Lowercase letters, numbers and hyphens.' : 'Changing it breaks links people have saved to this lesson.'}
                onChange={(e) => set({ slug: e.target.value })}
                error={errors.fields.slug}
              />
              <div className="form-group">
                <label className="form-label" htmlFor="summary">
                  Summary
                </label>
                <textarea
                  id="summary"
                  className={`input textarea${errors.fields.summary ? ' input--error' : ''}`}
                  rows={2}
                  maxLength={400}
                  value={form.summary}
                  onChange={(e) => set({ summary: e.target.value })}
                />
                <p className="form-hint">{form.summary.length} / 400 — shown under the title and in lesson lists.</p>
                {errors.fields.summary && <p className="form-error">{errors.fields.summary}</p>}
              </div>
              <div className="form-row">
                <FormField label="Reading time (minutes)" name="minutes" type="number" min={1} max={120} value={form.estimatedMinutes} onChange={(e) => set({ estimatedMinutes: e.target.value })} error={errors.fields.estimatedMinutes} />
                <FormField label="Order in category" name="order" type="number" min={1} max={999} placeholder="last" value={form.order} onChange={(e) => set({ order: e.target.value })} error={errors.fields.order} />
              </div>
              <label className="checkbox">
                <input type="checkbox" checked={form.isPublished} onChange={(e) => set({ isPublished: e.target.checked })} />
                <span>Published (visible to learners{category && !category.isPublished ? ' — but its category is hidden' : ''})</span>
              </label>
            </fieldset>

            <fieldset className="card editor-section">
              <legend>Content blocks</legend>
              {errors.fields.blocks && <p className="form-error">{errors.fields.blocks}</p>}
              <ol className="block-list">
                {form.blocks.map((b, i) => (
                  <BlockEditor
                    key={b.key}
                    block={b}
                    index={i}
                    count={form.blocks.length}
                    error={errors.fields[`blocks.${i}`]}
                    onChange={(changes) => setBlock(i, changes)}
                    onMove={(delta) => moveBlock(i, delta)}
                    onRemove={() => removeBlock(i)}
                  />
                ))}
              </ol>
              <div className="block-add">
                <span>Add a block:</span>
                {BLOCK_TYPES.map((t) => (
                  <button key={t} type="button" className="btn btn--outline btn--sm" onClick={() => addBlock(t)}>
                    + {BLOCK_INFO[t].label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="card editor-section">
              <legend>Important terminology</legend>
              {form.keyTerms.length === 0 && <p className="text-muted">No key terms yet.</p>}
              {form.keyTerms.map((t, i) => (
                <div key={i} className="term-row">
                  <input className="input" aria-label={`Term ${i + 1}`} placeholder="Term" maxLength={100} value={t.term} onChange={(e) => set({ keyTerms: form.keyTerms.map((x, j) => (j === i ? { ...x, term: e.target.value } : x)) })} />
                  <input
                    className="input"
                    aria-label={`Definition ${i + 1}`}
                    placeholder="Short definition"
                    maxLength={500}
                    value={t.definition}
                    onChange={(e) => set({ keyTerms: form.keyTerms.map((x, j) => (j === i ? { ...x, definition: e.target.value } : x)) })}
                  />
                  <button type="button" className="icon-btn" aria-label={`Remove term ${i + 1}`} onClick={() => set({ keyTerms: form.keyTerms.filter((_, j) => j !== i) })}>
                    <Icon name="close" size={16} />
                  </button>
                  {errors.fields[`keyTerms.${i}`] && <p className="form-error term-row__error">{errors.fields[`keyTerms.${i}`]}</p>}
                </div>
              ))}
              <button type="button" className="btn btn--outline btn--sm" onClick={() => set({ keyTerms: [...form.keyTerms, { term: '', definition: '' }] })}>
                + Add key term
              </button>
            </fieldset>

            <fieldset className="card editor-section">
              <legend>Key takeaways</legend>
              <textarea className="input textarea" rows={4} aria-label="Key takeaways, one per line" value={form.takeawaysText} onChange={(e) => set({ takeawaysText: e.target.value })} />
              <p className="form-hint">One takeaway per line.</p>
              {errors.fields.keyTakeaways && <p className="form-error">{errors.fields.keyTakeaways}</p>}
            </fieldset>

            <fieldset className="card editor-section">
              <legend>Related lessons ({form.relatedLessons.length} / {MAX_RELATED})</legend>
              <div className="related-picker">
                {otherLessons.map((l) => {
                  const checked = form.relatedLessons.includes(l.id);
                  return (
                    <label key={l.id} className="checkbox">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!checked && form.relatedLessons.length >= MAX_RELATED}
                        onChange={() => set({ relatedLessons: checked ? form.relatedLessons.filter((x) => x !== l.id) : [...form.relatedLessons, l.id] })}
                      />
                      <span>
                        {l.title} <small className="text-muted">· {l.categoryTitle}{l.isPublished ? '' : ' · draft'}</small>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>
        )}

        {/* ================= Live preview ================= */}
        {view !== 'edit' && (
          <aside className="lesson-editor__preview" aria-label="Preview">
            <p className="preview-label">
              <Icon name="eye" size={14} /> Preview — how learners will see it {!form.isPublished && '(draft: not visible yet)'}
            </p>
            <div className="card preview-card">
              <header className="lesson-header" style={{ '--cat-color': category?.color }}>
                <h1>{form.title || 'Lesson title'}</h1>
                <p className="lesson-header__summary">{form.summary || 'Lesson summary.'}</p>
                <div className="lesson-header__meta">
                  {category && <span className="badge">{category.level}</span>}
                  <span>
                    <Icon name="clock" size={14} /> {payload.estimatedMinutes} min read
                  </span>
                </div>
              </header>
              <div className="lesson-content">
                {previewBlocks.length ? <BlockRenderer blocks={previewBlocks} /> : <p className="text-muted">Content blocks will appear here.</p>}
              </div>
              {payload.keyTerms.length > 0 && (
                <section className="lesson-terms">
                  <h2>Important terminology</h2>
                  <dl>
                    {payload.keyTerms.map((t, i) => (
                      <div key={i}>
                        <dt>{t.term}</dt>
                        <dd>{t.definition}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
              {payload.keyTakeaways.length > 0 && (
                <section className="lesson-takeaways">
                  <h2>Key takeaways</h2>
                  <ul>
                    {payload.keyTakeaways.map((t, i) => (
                      <li key={i}>
                        <Icon name="check" size={16} strokeWidth={3} /> {t}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </aside>
        )}
      </div>
    </form>
  );
}

/* ---------------- One block in the editor ---------------- */
function BlockEditor({ block, index, count, error, onChange, onMove, onRemove }) {
  const info = BLOCK_INFO[block.type];
  const id = `block-${block.key}`;
  const textArea = (field, label, rows = 3, extra = {}) => (
    <div className="form-group">
      <label className="form-label" htmlFor={`${id}-${field}`}>
        {label}
      </label>
      <textarea id={`${id}-${field}`} className="input textarea" rows={rows} value={block[field]} onChange={(e) => onChange({ [field]: e.target.value })} {...extra} />
    </div>
  );
  const input = (field, label, max) => (
    <div className="form-group">
      <label className="form-label" htmlFor={`${id}-${field}`}>
        {label}
      </label>
      <input id={`${id}-${field}`} className="input" maxLength={max} value={block[field]} onChange={(e) => onChange({ [field]: e.target.value })} />
    </div>
  );

  return (
    <li className={`block-editor block-editor--${block.type}${error ? ' block-editor--error' : ''}`}>
      <div className="block-editor__head">
        <strong>
          {index + 1}. {info.label}
        </strong>
        <div className="block-editor__tools">
          <button type="button" className="icon-btn" aria-label={`Move block ${index + 1} up`} disabled={index === 0} onClick={() => onMove(-1)}>
            ↑
          </button>
          <button type="button" className="icon-btn" aria-label={`Move block ${index + 1} down`} disabled={index === count - 1} onClick={() => onMove(1)}>
            ↓
          </button>
          <button type="button" className="icon-btn icon-btn--danger" aria-label={`Remove block ${index + 1}`} onClick={onRemove}>
            <Icon name="close" size={16} />
          </button>
        </div>
      </div>
      <p className="form-hint block-editor__hint">{info.hint}</p>

      {block.type === 'heading' && input('text', 'Heading text', 200)}
      {['paragraph', 'tip', 'warning'].includes(block.type) && textArea('text', 'Text', block.type === 'paragraph' ? 4 : 2)}
      {block.type === 'example' && (
        <>
          {input('title', 'Example title (optional)', 200)}
          {textArea('text', 'Example text', 4)}
        </>
      )}
      {block.type === 'formula' && (
        <>
          {input('title', 'Formula name (optional)', 200)}
          {input('text', 'Formula', 500)}
          {textArea('caption', 'Explanation (optional)', 2)}
        </>
      )}
      {(block.type === 'list' || block.type === 'steps') && (
        <>
          {textArea('itemsText', block.type === 'list' ? 'Items (one per line)' : 'Steps (one per line)', 4)}
          {block.type === 'list' && (
            <label className="checkbox">
              <input type="checkbox" checked={block.ordered} onChange={(e) => onChange({ ordered: e.target.checked })} />
              <span>Numbered list (1, 2, 3…)</span>
            </label>
          )}
        </>
      )}
      {block.type === 'table' && (
        <>
          {input('headersText', 'Column headers (separate with |)', 2000)}
          {textArea('rowsText', 'Rows (one per line, cells separated with |)', 4, { spellCheck: false })}
          {input('caption', 'Caption (optional)', 1000)}
        </>
      )}
      {error && <p className="form-error">{error}</p>}
    </li>
  );
}
