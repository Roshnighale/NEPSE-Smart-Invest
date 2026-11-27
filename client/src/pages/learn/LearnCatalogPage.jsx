import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Icon from '../../components/common/Icon';
import { Alert, Loader } from '../../components/common/Feedback';
import NotFoundPage from '../NotFoundPage';
import useAuth from '../../hooks/useAuth';
import { learnApi } from '../../api/learnApi';
import { getErrorMessage } from '../../api/axios';
import { learningCategories as plannedCategories } from '../../data/learningCatalog';

/*
 * /learn                 -> all categories with their lessons and progress
 * /learn/:categorySlug   -> one category
 * Lessons come from the API. Planned lessons that are not written yet are
 * listed as "coming soon" so the full curriculum is always visible.
 */
export default function LearnCatalogPage() {
  const { categorySlug } = useParams();
  const { user } = useAuth();
  const [state, setState] = useState({ status: 'loading', categories: [], error: '' });

  useEffect(() => {
    let cancelled = false;
    learnApi
      .getCategories()
      .then((data) => !cancelled && setState({ status: 'ready', categories: data.categories, error: '' }))
      .catch((err) => !cancelled && setState({ status: 'error', categories: [], error: getErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const planned = categorySlug ? plannedCategories.find((c) => c.slug === categorySlug) : null;
  if (categorySlug && !planned) return <NotFoundPage />;

  const live = state.categories;
  const shown = categorySlug ? plannedCategories.filter((c) => c.slug === categorySlug) : plannedCategories;

  const totalPublished = live.reduce((sum, c) => sum + c.lessons.length, 0);
  const totalCompleted = live.reduce((sum, c) => sum + (c.completedCount || 0), 0);
  const percent = totalPublished ? Math.round((totalCompleted / totalPublished) * 100) : 0;

  const crumbs = [{ label: 'Home', to: '/' }, { label: 'Learn', to: planned ? '/learn' : undefined }];
  if (planned) crumbs.push({ label: planned.title });

  return (
    <>
      <PageHeader
        title={planned ? planned.title : 'Learn NEPSE'}
        subtitle={planned ? planned.description : 'A structured path from stock market basics to risk management. Start with lesson 1 and follow the order, or jump to any topic.'}
        crumbs={crumbs}
      />
      <div className="container page">
        {state.status === 'loading' && <Loader text="Loading lessons…" />}
        {state.status === 'error' && (
          <Alert type="error" title="Could not load lessons">
            <p>{state.error}</p>
          </Alert>
        )}

        {state.status === 'ready' && (
          <>
            {user && !planned && totalPublished > 0 && (
              <div className="learn-progress card">
                <div>
                  <strong>Your progress</strong>
                  <span className="text-muted">
                    {totalCompleted} of {totalPublished} available lessons completed
                  </span>
                </div>
                <div className="progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Learning progress">
                  <span style={{ width: `${percent}%` }} />
                </div>
                <strong className="learn-progress__pct">{percent}%</strong>
              </div>
            )}
            {!user && (
              <Alert type="info">
                <p>
                  All lessons are free to read. <Link to="/register">Create a free account</Link> to track which lessons you have completed.
                </p>
              </Alert>
            )}

            <div className={`catalog${planned ? ' catalog--single' : ''}`}>
              {shown.map((plannedCategory) => {
                const liveCategory = live.find((c) => c.slug === plannedCategory.slug);
                const liveLessons = liveCategory?.lessons || [];
                const liveSlugs = new Set(liveLessons.map((l) => l.slug));
                const upcoming = plannedCategory.lessons.filter((l) => !liveSlugs.has(l.slug));
                const number = plannedCategories.indexOf(plannedCategory) + 1;

                return (
                  <section key={plannedCategory.slug} className="catalog__category card" style={{ '--cat-color': plannedCategory.color }}>
                    <header className="catalog__head">
                      <span className="catalog__num">{number}</span>
                      <div>
                        <h2>
                          <Link to={`/learn/${plannedCategory.slug}`}>{plannedCategory.title}</Link>
                        </h2>
                        <span className="badge">{plannedCategory.level}</span>{' '}
                        <span className="badge badge--green">{liveLessons.length} lessons available</span>{' '}
                        {user && liveLessons.length > 0 && (
                          <span className="badge badge--blue">
                            {liveCategory.completedCount}/{liveLessons.length} completed
                          </span>
                        )}
                      </div>
                    </header>
                    {!planned && <p className="text-muted">{plannedCategory.description}</p>}

                    <ol className="catalog__lessons">
                      {liveLessons.map((lesson) => (
                        <li key={lesson.slug} className={lesson.completed ? 'is-done' : ''}>
                          <Link to={lesson.path}>
                            <span>
                              {lesson.title}
                              {planned && <small>{lesson.summary}</small>}
                            </span>
                            <span className="catalog__meta">{lesson.estimatedMinutes} min</span>
                            {lesson.completed ? <Icon name="check" size={16} strokeWidth={3} className="catalog__tick" title="Completed" /> : <Icon name="chevronRight" size={16} />}
                          </Link>
                        </li>
                      ))}
                      {upcoming.map((lesson) => (
                        <li key={lesson.slug} className="is-upcoming">
                          <span className="catalog__soon">
                            <span>{lesson.title}</span>
                            <span className="badge">Coming soon</span>
                          </span>
                        </li>
                      ))}
                    </ol>

                    {liveLessons.length > 0 && planned && (
                      <Link to={liveLessons.find((l) => !l.completed)?.path || liveLessons[0].path} className="btn btn--primary" style={{ marginTop: 'var(--sp-4)' }}>
                        {liveLessons.some((l) => l.completed) ? 'Continue this category' : 'Start this category'}
                      </Link>
                    )}
                  </section>
                );
              })}
            </div>
          </>
        )}
      </div>
    </>
  );
}
