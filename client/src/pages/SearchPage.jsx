import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import SearchBox from '../components/common/SearchBox';
import { Alert, EmptyState } from '../components/common/Feedback';
import { allLessons, learningCategories } from '../data/learningCatalog';

/*
 * /search?q=...
 * Phase 2: searches learning categories and lesson titles (stored in the app).
 * Phase 6: company search (name / symbol) will be added from the API.
 */
export default function SearchPage() {
  const [params] = useSearchParams();
  const query = (params.get('q') || '').trim();
  const q = query.toLowerCase();

  const categoryResults = q
    ? learningCategories.filter((c) => c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
    : [];
  const lessonResults = q
    ? allLessons.filter((l) => l.title.toLowerCase().includes(q) || l.categoryTitle.toLowerCase().includes(q))
    : [];
  const total = categoryResults.length + lessonResults.length;

  return (
    <>
      <PageHeader
        title="Search"
        subtitle={query ? `${total} result${total === 1 ? '' : 's'} for "${query}"` : 'Search learning topics and lessons.'}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Search' }]}
      />
      <div className="container page">
        <div className="search-page__box">
          {/* key forces the box to refresh its text when the query changes */}
          <SearchBox key={query} size="lg" initialValue={query} placeholder="Try: RSI, IPO, dividend…" />
        </div>

        <Alert type="info">
          <p>Company search by name and symbol will be added with the Company Explorer (Phase 6).</p>
        </Alert>

        {!query && (
          <EmptyState icon="search" title="Start typing to search" text="Search covers all learning categories and lesson titles." />
        )}

        {query && total === 0 && (
          <EmptyState
            icon="search"
            title="No matching topics"
            text="Try a shorter word such as “share”, “risk” or “ratio”, or browse all topics."
            action={
              <Link to="/learn" className="btn btn--primary">
                Browse all topics
              </Link>
            }
          />
        )}

        {categoryResults.length > 0 && (
          <section className="search-results">
            <h2>Categories</h2>
            <ul>
              {categoryResults.map((c) => (
                <li key={c.slug}>
                  <Link to={`/learn/${c.slug}`}>{c.title}</Link>
                  <p className="text-muted">{c.description}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {lessonResults.length > 0 && (
          <section className="search-results">
            <h2>Lessons</h2>
            <ul>
              {lessonResults.map((l) => (
                <li key={l.path}>
                  <Link to={l.path}>{l.title}</Link>
                  <p className="text-muted">
                    {l.categoryTitle} · {l.level}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
