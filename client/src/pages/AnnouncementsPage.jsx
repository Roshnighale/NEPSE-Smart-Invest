import { useEffect, useState } from 'react';
import PageHeader from '../components/common/PageHeader';
import { Alert, EmptyState, Loader } from '../components/common/Feedback';
import { announcementsApi } from '../api/adminApi';
import { getErrorMessage } from '../api/axios';
import { formatDate } from '../utils/format';

/* /announcements — published platform news (public). */
const TYPE = { info: ['Information', 'badge--blue'], update: ['Update', 'badge--green'], maintenance: ['Maintenance', 'badge--gold'] };

export default function AnnouncementsPage() {
  const [state, setState] = useState({ status: 'loading', items: [], error: '' });

  useEffect(() => {
    announcementsApi
      .list({ limit: 50 })
      .then((d) => setState({ status: 'ready', items: d.announcements, error: '' }))
      .catch((err) => setState({ status: 'error', items: [], error: getErrorMessage(err) }));
  }, []);

  return (
    <>
      <PageHeader title="Announcements" subtitle="News and updates about NEPSE Smart Invest from the platform administrators." crumbs={[{ label: 'Home', to: '/' }, { label: 'Announcements' }]} />
      <div className="container page prose">
        {state.status === 'loading' && <Loader text="Loading announcements…" />}
        {state.status === 'error' && (
          <Alert type="error">
            <p>{state.error}</p>
          </Alert>
        )}
        {state.status === 'ready' && state.items.length === 0 && <EmptyState icon="info" title="No announcements yet" text="Platform news will appear here." />}
        <div className="journal-list">
          {state.items.map((a) => (
            <article key={a.id} className="card journal-entry">
              <span className={`badge ${TYPE[a.type][1]}`}>{TYPE[a.type][0]}</span>
              <h2 className="announcement-title">{a.title}</h2>
              <p className="text-muted journal-entry__meta">{formatDate(a.publishedAt)}</p>
              <p className="announcement-body">{a.body}</p>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
