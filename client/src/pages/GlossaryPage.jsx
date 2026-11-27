import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import Icon from '../components/common/Icon';
import { Alert, EmptyState, Loader } from '../components/common/Feedback';
import { glossaryApi } from '../api/learnApi';
import { getErrorMessage } from '../api/axios';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/*
 * Searchable A–Z glossary of NEPSE and investment terms.
 * The search text and letter are kept in the URL (?q=…&letter=…) so results can be shared.
 */
export default function GlossaryPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const letter = params.get('letter') || '';
  const [input, setInput] = useState(q);
  const [state, setState] = useState({ status: 'loading', terms: [], letters: [], error: '' });

  // Wait 300 ms after typing stops before searching (fewer requests).
  useEffect(() => {
    const timer = setTimeout(() => {
      if (input.trim() === q) return;
      const next = new URLSearchParams();
      if (input.trim()) next.set('q', input.trim());
      setParams(next, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [input, q, setParams]);

  useEffect(() => {
    let cancelled = false;
    glossaryApi
      .list({ ...(q && { q }), ...(letter && { letter }) })
      .then((data) => !cancelled && setState({ status: 'ready', terms: data.terms, letters: data.lettersWithTerms, error: '' }))
      .catch((err) => !cancelled && setState((s) => ({ ...s, status: 'error', error: getErrorMessage(err) })));
    return () => {
      cancelled = true;
    };
  }, [q, letter]);

  function chooseLetter(value) {
    setInput('');
    setParams(value ? { letter: value } : {}, { replace: true });
  }

  return (
    <>
      <PageHeader
        title="Financial Glossary"
        subtitle="Simple definitions of NEPSE and investment terms, with Nepal-focused examples."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Glossary' }]}
      />
      <div className="container page">
        <div className="glossary-tools">
          <div className="search-box">
            <label htmlFor="glossary-search" className="sr-only">
              Search the glossary
            </label>
            <Icon name="search" size={16} className="search-box__icon" />
            <input
              id="glossary-search"
              type="search"
              className="input"
              placeholder="Search terms, e.g. dividend, BOID, IPO…"
              value={input}
              maxLength={50}
              onChange={(e) => setInput(e.target.value)}
            />
          </div>

          <nav className="az" aria-label="Filter by letter">
            <button type="button" className={!letter ? 'active' : ''} onClick={() => chooseLetter('')}>
              All
            </button>
            {ALPHABET.map((l) => {
              const hasTerms = state.letters.includes(l);
              return (
                <button key={l} type="button" className={letter === l ? 'active' : ''} disabled={!hasTerms} onClick={() => chooseLetter(l)}>
                  {l}
                </button>
              );
            })}
          </nav>
        </div>

        {state.status === 'loading' && <Loader text="Loading glossary…" />}
        {state.status === 'error' && (
          <Alert type="error" title="Could not load the glossary">
            <p>{state.error}</p>
          </Alert>
        )}

        {state.status === 'ready' && (
          <>
            <p className="text-muted glossary-count">
              {state.terms.length} term{state.terms.length === 1 ? '' : 's'}
              {q && ` matching “${q}”`}
              {letter && ` starting with ${letter}`}
            </p>

            {state.terms.length === 0 ? (
              <EmptyState
                icon="search"
                title="No matching terms"
                text="Try a different word or browse all terms."
                action={
                  <button type="button" className="btn btn--primary" onClick={() => chooseLetter('')}>
                    Show all terms
                  </button>
                }
              />
            ) : (
              <dl className="glossary-list">
                {state.terms.map((t) => (
                  <div key={t.id} className="glossary-item card">
                    <dt>{t.term}</dt>
                    <dd>
                      <p>{t.definition}</p>
                      {t.example && (
                        <p className="glossary-item__example">
                          <strong>Example:</strong> {t.example}
                        </p>
                      )}
                      {t.relatedLesson && (
                        <Link to={t.relatedLesson.path} className="glossary-item__link">
                          <Icon name="book" size={14} /> Lesson: {t.relatedLesson.title}
                        </Link>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        )}
      </div>
    </>
  );
}
