import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatCard from '../../components/common/StatCard';
import { Alert, Loader } from '../../components/common/Feedback';
import { adminApi } from '../../api/adminApi';
import { getErrorMessage } from '../../api/axios';
import { formatNumber, formatRelativeTime } from '../../utils/format';
import { actionLabel } from './activityLabels';

/* /admin — platform statistics and the latest activity. */
export default function AdminDashboardPage() {
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });

  useEffect(() => {
    adminApi
      .overview()
      .then((data) => setState({ status: 'ready', data, error: '' }))
      .catch((err) => setState({ status: 'error', data: null, error: getErrorMessage(err) }));
  }, []);

  if (state.status === 'loading') return <Loader text="Loading statistics…" />;
  if (state.status === 'error') {
    return (
      <Alert type="error" title="Could not load statistics">
        <p>{state.error}</p>
      </Alert>
    );
  }
  const d = state.data;

  return (
    <>
      <h1 className="admin__title">Dashboard</h1>

      <h2 className="admin__section">Users</h2>
      <div className="grid grid--4 admin__stats">
        <StatCard icon="user" label="Total users" value={formatNumber(d.stats.totalUsers)} note={`${d.stats.newUsers7d} new in the last 7 days`} />
        <StatCard icon="check" label="Active accounts" value={formatNumber(d.stats.activeUsers)} note={`${d.stats.totalUsers - d.stats.activeUsers} deactivated`} tone="blue" />
        <StatCard icon="clock" label="Logged in (24 h)" value={formatNumber(d.stats.activeToday)} note="Users with a login in the last day" tone="gold" />
        <StatCard icon="shield" label="Administrators" value={formatNumber(d.stats.admins)} note="Accounts with admin access" tone="grey" />
      </div>

      <h2 className="admin__section">Learning, market data and trading</h2>
      <div className="grid grid--4 admin__stats">
        <StatCard icon="book" label="Lessons" value={`${d.learning.publishedLessons} / ${d.learning.lessons}`} note={`Published / total · ${formatNumber(d.learning.completions)} completions`} />
        <StatCard icon="building" label="Companies" value={formatNumber(d.market.companies)} note={`${d.market.companiesWithPrices} with prices · ${formatNumber(d.market.priceRows)} price rows`} tone="blue" />
        <StatCard icon="wallet" label="Virtual trades" value={formatNumber(d.trading.trades)} note={`${d.trading.trades7d} in the last 7 days · ${d.trading.portfolios} portfolios`} tone="gold" />
        <StatCard icon="journal" label="Watchlist / journal" value={`${formatNumber(d.community.watchlistItems)} / ${formatNumber(d.community.journalEntries)}`} note={`${d.community.announcements} published announcements`} tone="grey" />
      </div>

      <section className="card">
        <div className="card__header">
          <h2 className="card__title">Recent activity</h2>
          <Link to="/admin/activity">Full activity log</Link>
        </div>
        {d.recentActivity.length === 0 ? (
          <p className="text-muted">No activity yet.</p>
        ) : (
          <ul className="activity">
            {d.recentActivity.map((a) => (
              <li key={a.id} className={a.action === 'LOGIN_FAILED' ? 'is-warning' : ''}>
                <span>
                  <strong>{a.user ? a.user.fullName : 'Unknown user'}</strong> — {actionLabel(a.action)}
                  {a.details && <span className="text-muted"> · {a.details}</span>}
                  <time dateTime={a.createdAt}>{formatRelativeTime(a.createdAt)}</time>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
