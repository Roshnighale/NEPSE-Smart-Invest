import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import SearchBox from '../components/common/SearchBox';
import Icon from '../components/common/Icon';
import { Alert, EmptyState, Loader } from '../components/common/Feedback';
import { searchApi } from '../api/learnApi';
import { getErrorMessage } from '../api/axios';
import { SampleBadge } from '../components/market/MarketBits';

/*
 * /search?q=...
 * Searches companies (name / symbol), learning categories, lessons
 * (titles, summaries, key terms) and glossary terms.
 */
export default function SearchPage() {
  const [params] = useSearchParams();
  const query = (params.get('q') || '').trim();
  const [result, setResult] = useState({ query: '', status: 'idle', data: null, error: '' });

  // Reset during render when the query changes (avoids an extra effect).
  if (result.query !== query) {
    setResult({ query, status: query.length >= 2 ? 'loading' : 'idle', data: null, error: '' });
  }

  useEffect(() => {
    if (query.length < 2) return undefined;
    let cancelled = false;
    searchApi
      .search(query)
      .then((data) => !cancelled && setResult({ query, status: 'ready', data, error: '' }))
      .catch((err) => !cancelled && setResult({ query, status: 'error', data: null, error: getErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [query]);

  const data = result.data;
  const total = data ? data.companies.length + data.categories.length + data.lessons.length + data.glossary.length : 0;

  return (
    <>
      <PageHeader
        title="Search"
        subtitle={
          result.status === 'ready' ? `${total} result${total === 1 ? '' : 's'} for “${query}”` : 'Search companies, lessons, topics and glossary terms.'
        }
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Search' }]}
      />
      <div className="container page">
        <div className="search-page__box">
          {/* key refreshes the box text when the query changes */}
          <SearchBox key={query} size="lg" initialValue={query} placeholder="Try: HHL, bank, RSI, IPO, dividend…" />
        </div>

        {result.status === 'idle' && (
          <EmptyState
            icon="search"
            title={query ? 'Type at least 2 characters' : 'What would you like to learn?'}
            text="Search covers companies (name or symbol), all lessons and their key terms, and the financial glossary."
          />
        )}

        {result.status === 'loading' && <Loader text="Searching…" />}

        {result.status === 'error' && (
          <Alert type="error" title="Search failed">
            <p>{result.error}</p>
          </Alert>
        )}

        {result.status === 'ready' && total === 0 && (
          <EmptyState
            icon="search"
            title="No results found"
            text="Try a shorter or different word, such as “share”, “risk” or “ratio”, or browse all topics."
            action={
              <Link to="/learn" className="btn btn--primary">
                Browse all topics
              </Link>
            }
          />
        )}

        {result.status === 'ready' && total > 0 && (
          <div className="search-results-grid">
            <div>
              {data.companies.length > 0 && (
                <section className="search-results">
                  <h2>Companies ({data.companies.length})</h2>
                  <ul>
                    {data.companies.map((c) => (
                      <li key={c.path}>
                        <Link to={c.path}>
                          {c.symbol} — {c.name}
                        </Link>{' '}
                        {c.isSample && <SampleBadge />}
                        <p className="text-muted">{c.sector}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {data.categories.length > 0 && (
                <section className="search-results">
                  <h2>Learning categories</h2>
                  <ul>
                    {data.categories.map((c) => (
                      <li key={c.path}>
                        <Link to={c.path}>{c.title}</Link>
                        <p className="text-muted">
                          {c.level} · {c.description}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {data.lessons.length > 0 && (
                <section className="search-results">
                  <h2>Lessons ({data.lessons.length})</h2>
                  <ul>
                    {data.lessons.map((l) => (
                      <li key={l.path}>
                        <Link to={l.path}>{l.title}</Link>
                        <small className="search-results__cat">{l.categoryTitle}</small>
                        <p className="text-muted">{l.summary}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            {data.glossary.length > 0 && (
              <aside className="search-results search-results--glossary card">
                <h2>
                  <Icon name="book" size={18} /> Glossary
                </h2>
                <dl>
                  {data.glossary.map((t) => (
                    <div key={t.term}>
                      <dt>
                        <Link to={t.path}>{t.term}</Link>
                      </dt>
                      <dd>{t.definition}</dd>
                    </div>
                  ))}
                </dl>
              </aside>
            )}
          </div>
        )}
      </div>
    </>
  );
}
