import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { learnApi } from '../../api/learnApi';
import { getErrorMessage } from '../../api/axios';
import useAuth from '../../hooks/useAuth';
import Icon from '../../components/common/Icon';
import { Alert, Disclaimer, Loader } from '../../components/common/Feedback';
import BlockRenderer from '../../components/learn/BlockRenderer';
import LessonSidebar from '../../components/learn/LessonSidebar';
import TableOfContents from '../../components/learn/TableOfContents';
import ComingSoonPage from '../ComingSoonPage';
import NotFoundPage from '../NotFoundPage';
import { allLessons } from '../../data/learningCatalog';
import { formatDate } from '../../utils/format';

/*
 * W3Schools-style lesson page:
 *   left  = lesson sidebar        centre = lesson content        right = "On this page"
 * Previous / Next buttons at the top and bottom, plus "Mark as completed".
 */
export default function LessonPage() {
  const { categorySlug, lessonSlug } = useParams();
  const { user } = useAuth();
  const location = useLocation();

  const [state, setState] = useState({ status: 'loading', data: null, error: '' });
  const [categories, setCategories] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Which lesson to load: key changes when the URL or login state changes.
  const key = `${categorySlug}/${lessonSlug}/${user?.id || 'guest'}`;
  const [loadedKey, setLoadedKey] = useState(key);
  if (loadedKey !== key) {
    // Reset to "loading" during render when the lesson changes (no extra effect needed).
    setLoadedKey(key);
    setState({ status: 'loading', data: null, error: '' });
    setSaveError('');
    setSidebarOpen(false);
  }

  useEffect(() => {
    let cancelled = false;
    learnApi
      .getLesson(categorySlug, lessonSlug)
      .then((data) => !cancelled && setState({ status: 'ready', data, error: '' }))
      .catch((err) => {
        if (cancelled) return;
        if (err.response?.status === 404) setState({ status: 'notFound', data: null, error: '' });
        else setState({ status: 'error', data: null, error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [categorySlug, lessonSlug, user?.id]);

  // Sidebar curriculum (reloaded when login state changes, for completed ticks).
  useEffect(() => {
    let cancelled = false;
    learnApi
      .getCategories()
      .then((data) => !cancelled && setCategories(data.categories))
      .catch(() => {}); // the lesson itself still works without the sidebar
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  async function toggleComplete() {
    const { lesson, isCompleted } = state.data;
    setSaving(true);
    setSaveError('');
    try {
      if (isCompleted) await learnApi.unmarkComplete(lesson.id);
      else await learnApi.markComplete(lesson.id);
      const nowCompleted = !isCompleted;
      setState((s) => ({ ...s, data: { ...s.data, isCompleted: nowCompleted } }));
      // Update the tick in the sidebar without reloading it.
      setCategories((cats) =>
        cats.map((c) => {
          const lessons = c.lessons.map((l) => (l.id === lesson.id ? { ...l, completed: nowCompleted } : l));
          return { ...c, lessons, completedCount: lessons.filter((l) => l.completed).length };
        }),
      );
    } catch (err) {
      setSaveError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (state.status === 'notFound') {
    // The lesson is in the curriculum plan but its content is not published yet.
    const planned = allLessons.find((l) => l.categorySlug === categorySlug && l.slug === lessonSlug);
    if (planned) {
      return (
        <ComingSoonPage
          title={planned.title}
          phase={5}
          summary={`${planned.categoryTitle} · ${planned.level} — this lesson is being written.`}
          features={['Simple explanation with Nepal-focused examples', 'Key terms, tables and key takeaways', 'Previous / Next navigation and progress tracking']}
        />
      );
    }
    return <NotFoundPage />;
  }

  const data = state.data;

  return (
    <div className="lesson-layout container">
      {categories.length > 0 && (
        <LessonSidebar
          key={categorySlug}
          categories={categories}
          currentCategorySlug={categorySlug}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
      )}
      {sidebarOpen && <div className="lesson-overlay" onClick={() => setSidebarOpen(false)} aria-hidden="true" />}

      <article className="lesson-main">
        <button type="button" className="btn btn--outline btn--sm lesson-menu-btn" onClick={() => setSidebarOpen(true)}>
          <Icon name="menu" size={16} /> Lessons menu
        </button>

        {state.status === 'loading' && <Loader text="Loading lesson…" />}
        {state.status === 'error' && (
          <Alert type="error" title="Could not load this lesson">
            <p>{state.error}</p>
          </Alert>
        )}

        {state.status === 'ready' && (
          <>
            <nav aria-label="Breadcrumb">
              <ol className="breadcrumb">
                <li>
                  <Link to="/learn">Learn</Link>
                </li>
                <li>
                  <Link to={`/learn/${data.category.slug}`}>{data.category.title}</Link>
                </li>
                <li>{data.lesson.title}</li>
              </ol>
            </nav>

            <header className="lesson-header" style={{ '--cat-color': data.category.color }}>
              <h1>{data.lesson.title}</h1>
              <p className="lesson-header__summary">{data.lesson.summary}</p>
              <div className="lesson-header__meta">
                <span className="badge">{data.category.level}</span>
                <span>
                  <Icon name="clock" size={14} /> {data.lesson.estimatedMinutes} min read
                </span>
                <span>
                  Lesson {data.lesson.position} of {data.totalLessons}
                </span>
                {data.isCompleted && <span className="badge badge--green">✓ Completed</span>}
              </div>
            </header>

            <LessonNav prev={data.prev} next={data.next} />

            <div className="lesson-content">
              <BlockRenderer blocks={data.lesson.blocks} />
            </div>

            {data.lesson.keyTerms.length > 0 && (
              <section className="lesson-terms" aria-labelledby="key-terms">
                <h2 id="key-terms">Important terminology</h2>
                <dl>
                  {data.lesson.keyTerms.map((t) => (
                    <div key={t.term}>
                      <dt>{t.term}</dt>
                      <dd>{t.definition}</dd>
                    </div>
                  ))}
                </dl>
                <Link to="/glossary" className="lesson-terms__more">
                  Open the full glossary <Icon name="arrowRight" size={14} />
                </Link>
              </section>
            )}

            <section className="lesson-takeaways" aria-labelledby="key-takeaways">
              <h2 id="key-takeaways">Key takeaways</h2>
              <ul>
                {data.lesson.keyTakeaways.map((t) => (
                  <li key={t}>
                    <Icon name="check" size={16} strokeWidth={3} /> {t}
                  </li>
                ))}
              </ul>
            </section>

            {/* ---- Mark as completed ---- */}
            <section className={`lesson-complete${data.isCompleted ? ' is-done' : ''}`}>
              {user ? (
                <>
                  <div>
                    <strong>{data.isCompleted ? 'You have completed this lesson.' : 'Finished reading?'}</strong>
                    <p>{data.isCompleted ? 'It counts towards your learning progress.' : 'Mark it as completed to track your progress.'}</p>
                  </div>
                  <button
                    type="button"
                    className={`btn ${data.isCompleted ? 'btn--outline' : 'btn--primary'}`}
                    onClick={toggleComplete}
                    disabled={saving}
                  >
                    {saving ? 'Saving…' : data.isCompleted ? 'Mark as not completed' : 'Mark as completed'}
                  </button>
                </>
              ) : (
                <>
                  <div>
                    <strong>Track your progress</strong>
                    <p>Log in or create a free account to mark lessons as completed.</p>
                  </div>
                  <Link to="/login" state={{ from: location }} className="btn btn--primary">
                    Log in to track progress
                  </Link>
                </>
              )}
            </section>
            {saveError && <Alert type="error">{saveError}</Alert>}

            <LessonNav prev={data.prev} next={data.next} />

            {data.lesson.related.length > 0 && (
              <section className="lesson-related">
                <h2>Related topics</h2>
                <div className="lesson-related__grid">
                  {data.lesson.related.map((r) => (
                    <Link key={r.path} to={r.path} className="card card--hover">
                      <small>{r.categoryTitle}</small>
                      <strong>{r.title}</strong>
                      <span>{r.summary}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <p className="lesson-updated">Last updated {formatDate(data.lesson.updatedAt)}</p>
            <Disclaimer compact />
          </>
        )}
      </article>

      {state.status === 'ready' && (
        <div className="lesson-aside">
          <TableOfContents key={data.lesson.id} blocks={data.lesson.blocks} />
        </div>
      )}
    </div>
  );
}

function LessonNav({ prev, next }) {
  return (
    <nav className="lesson-nav" aria-label="Lesson navigation">
      {prev ? (
        <Link to={prev.path} className="btn btn--primary lesson-nav__btn" title={prev.title}>
          ❮ Previous
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link to={next.path} className="btn btn--primary lesson-nav__btn" title={next.title}>
          Next ❯
        </Link>
      ) : (
        <Link to="/learn" className="btn btn--outline lesson-nav__btn">
          Back to all topics
        </Link>
      )}
    </nav>
  );
}
