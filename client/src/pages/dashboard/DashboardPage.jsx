import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { dashboardApi } from '../../api/dashboardApi';
import { getErrorMessage } from '../../api/axios';
import StatCard from '../../components/common/StatCard';
import Icon from '../../components/common/Icon';
import { Alert, Disclaimer, EmptyState, Loader } from '../../components/common/Feedback';
import { allLessons } from '../../data/learningCatalog';
import { daysSince, formatDate, formatNPR, formatRelativeTime } from '../../utils/format';

/*
 * Personal dashboard.
 * Shows only REAL data: account details, recent activity and learning
 * progress, the virtual portfolio, watchlist and trading journal.
 */

const activityLabels = {
  REGISTER: { text: 'Created your account', icon: 'user' },
  LOGIN: { text: 'Logged in', icon: 'check' },
  LOGIN_FAILED: { text: 'Failed login attempt (wrong password)', icon: 'alert' },
  PASSWORD_RESET_REQUEST: { text: 'Requested a password reset link', icon: 'shield' },
  PASSWORD_RESET: { text: 'Reset your password', icon: 'shield' },
  PASSWORD_CHANGE: { text: 'Changed your password', icon: 'shield' },
  PROFILE_UPDATE: { text: 'Updated your profile', icon: 'journal' },
  LESSON_COMPLETE: { text: 'Completed a lesson', icon: 'book' },
  TRADE_BUY: { text: 'Placed a virtual buy order', icon: 'wallet' },
  TRADE_SELL: { text: 'Placed a virtual sell order', icon: 'wallet' },
  PORTFOLIO_RESET: { text: 'Reset your virtual portfolio', icon: 'swap' },
  WATCHLIST_ADD: { text: 'Added a company to your watchlist', icon: 'eye' },
  JOURNAL_CREATE: { text: 'Wrote a journal entry', icon: 'journal' },
};

const quickLinks = [
  { to: '/learn', icon: 'book', label: 'Learning topics' },
  { to: '/companies', icon: 'building', label: 'Companies' },
  { to: '/portfolio', icon: 'pie', label: 'Portfolio' },
  { to: '/profile', icon: 'user', label: 'Profile settings' },
  { to: '/disclaimer', icon: 'shield', label: 'Disclaimer' },
];

function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // Ask the server for the dashboard data (state is only set when it answers).
  const fetchDashboard = useCallback(() => {
    dashboardApi
      .get()
      .then((result) => {
        setData(result);
        setError('');
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  function retry() {
    setLoading(true);
    setError('');
    fetchDashboard();
  }

  const firstName = user.fullName.split(' ')[0];
  const learning = data?.learning;
  const started = learning?.completedCount > 0;
  const continuePath = learning?.nextLesson?.path || allLessons[0].path;

  return (
    <>
      {/* ---------- Welcome banner ---------- */}
      <section className="dash-hero">
        <div className="container dash-hero__inner">
          <div>
            <p className="dash-hero__greeting">{greeting()},</p>
            <h1>{firstName}</h1>
            <p className="dash-hero__sub">
              Welcome to your NEPSE Smart Invest dashboard. Continue learning at your own pace — everything here is
              risk-free.
            </p>
          </div>
          <div className="button-row">
            <Link to={continuePath} className="btn btn--white btn--lg">
              <Icon name="book" size={18} /> {started ? 'Continue learning' : 'Start learning'}
            </Link>
            <Link to="/learn" className="btn btn--ghost-light btn--lg">
              Browse all topics
            </Link>
          </div>
        </div>
      </section>

      <div className="container page dash">
        {loading && <Loader text="Loading your dashboard…" />}

        {!loading && error && (
          <Alert type="error" title="Could not load your dashboard">
            <p>{error}</p>
            <button type="button" className="btn btn--outline btn--sm" onClick={retry}>
              Try again
            </button>
          </Alert>
        )}

        {!loading && data && (
          <>
            {/* ---------- Account statistics (real data) ---------- */}
            <section className="grid grid--4 dash__stats" aria-label="Account summary">
              <StatCard icon="clock" label="Member for" value={`${daysSince(data.account.memberSince)} days`} note={`Since ${formatDate(data.account.memberSince)}`} />
              <StatCard icon="check" label="Total sign-ins" value={data.account.loginCount} note={data.account.lastLoginAt ? `Last: ${formatRelativeTime(data.account.lastLoginAt)}` : 'Welcome!'} tone="blue" />
              <StatCard
                icon="book"
                label="Learning progress"
                value={`${learning.completedCount} / ${learning.totalLessons}`}
                note={`${learning.percent}% of available lessons completed`}
                tone="gold"
              />
              <StatCard
                icon="user"
                label="Account type"
                value={data.account.role === 'admin' ? 'Administrator' : 'Learner'}
                note={data.account.profileComplete ? 'Profile complete' : 'Profile incomplete'}
                tone={data.account.profileComplete ? 'green' : 'red'}
              />
            </section>

            <div className="dash__columns">
              <div className="dash__main">
                <GettingStarted profileComplete={data.account.profileComplete} learning={learning} trading={data.trading} />
                <LearningProgress learning={learning} />
              </div>

              <aside className="dash__side">
                <PortfolioCard trading={data.trading} />
                <WatchJournalCard watchlistCount={data.watchlistCount} journal={data.journal} />
                <RecentActivity items={data.recentActivity} />
                <section className="card">
                  <h2 className="card__title">Quick links</h2>
                  <ul className="quick-links">
                    {quickLinks.map((link) => (
                      <li key={link.to}>
                        <Link to={link.to}>
                          <Icon name={link.icon} size={18} />
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              </aside>
            </div>

            <Disclaimer compact />
          </>
        )}
      </div>
    </>
  );
}

/* Checklist based only on things we can really check today. */
function GettingStarted({ profileComplete, learning, trading }) {
  const steps = [
    { label: 'Create your free account', done: true },
    { label: 'Complete your profile (add a mobile number)', done: profileComplete, to: '/profile', action: 'Complete profile' },
    {
      label: 'Complete your first lesson',
      done: learning.completedCount > 0,
      to: learning.nextLesson?.path || '/learn',
      action: 'Start lesson',
    },
    { label: 'Place your first virtual trade', done: trading.tradeCount > 0, to: '/trade?symbol=ECBL', action: 'Start trading' },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const percent = Math.round((doneCount / steps.length) * 100);

  return (
    <section className="card">
      <div className="card__header">
        <h2 className="card__title">Getting started</h2>
        <span className="text-muted">
          {doneCount} of {steps.length} done
        </span>
      </div>
      <div className="progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Getting started progress">
        <span style={{ width: `${percent}%` }} />
      </div>
      <ul className="checklist">
        {steps.map((step) => (
          <li key={step.label} className={step.done ? 'is-done' : ''}>
            <span className="checklist__mark">{step.done && <Icon name="check" size={14} strokeWidth={3} />}</span>
            <span className="checklist__label">{step.label}</span>
            {!step.done && step.to && (
              <Link to={step.to} className="btn btn--outline btn--sm">
                {step.action}
              </Link>
            )}
            {!step.done && step.locked && <span className="badge">Available in {step.locked}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* Real learning progress from the API: overall, per category, next and recent lessons. */
function LearningProgress({ learning }) {
  return (
    <section className="card">
      <div className="card__header">
        <h2 className="card__title">Learning progress</h2>
        <Link to="/learn">All topics</Link>
      </div>

      {learning.nextLesson ? (
        <Link to={learning.nextLesson.path} className="next-lesson">
          <span className="icon-circle">
            <Icon name="book" size={20} />
          </span>
          <span>
            <small>
              {learning.completedCount > 0 ? 'Up next' : 'Start here'} · {learning.nextLesson.categoryTitle}
            </small>
            <strong>{learning.nextLesson.title}</strong>
          </span>
          <Icon name="arrowRight" size={18} />
        </Link>
      ) : (
        learning.totalLessons > 0 && (
          <p className="next-lesson next-lesson--done">You have completed every available lesson. New lessons are being added.</p>
        )
      )}

      <ul className="category-progress">
        {learning.byCategory.map((c) => {
          const pct = c.total ? Math.round((c.completed / c.total) * 100) : 0;
          return (
            <li key={c.slug}>
              <Link to={`/learn/${c.slug}`}>
                <span className="category-progress__title">{c.title}</span>
                <span className="category-progress__count">{c.total ? `${c.completed}/${c.total}` : 'Coming soon'}</span>
              </Link>
              <div className="progress progress--thin" aria-hidden="true">
                <span style={{ width: `${pct}%`, background: c.color }} />
              </div>
            </li>
          );
        })}
      </ul>

      {learning.recentlyCompleted.length > 0 && (
        <>
          <h3 className="dash__subheading">Recently completed</h3>
          <ul className="recent-lessons">
            {learning.recentlyCompleted.map((l) => (
              <li key={l.path}>
                <Icon name="check" size={14} strokeWidth={3} />
                <Link to={l.path}>{l.title}</Link>
                <time dateTime={l.completedAt}>{formatRelativeTime(l.completedAt)}</time>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/* Virtual portfolio snapshot (real data from the trading engine). */
function PortfolioCard({ trading }) {
  const up = trading.totalReturn >= 0;
  return (
    <section className="card">
      <div className="card__header">
        <h2 className="card__title">Virtual portfolio</h2>
        <Link to="/trade">Trade</Link>
      </div>
      <div className="portfolio-mini">
        <div>
          <span>Total value</span>
          <strong>{formatNPR(trading.totalValue, { decimals: 2 })}</strong>
        </div>
        <div>
          <span>Total return</span>
          <strong className={up ? 'text-gain' : 'text-loss'}>
            {up ? '▲' : '▼'} {formatNPR(Math.abs(trading.totalReturn), { decimals: 2 })} ({trading.totalReturnPct.toFixed(2)}%)
          </strong>
        </div>
        <div>
          <span>Cash</span>
          <strong>{formatNPR(trading.cash, { decimals: 2 })}</strong>
        </div>
        <div>
          <span>Holdings / trades</span>
          <strong>
            {trading.holdingsCount} / {trading.tradeCount}
          </strong>
        </div>
      </div>
      {trading.tradeCount === 0 ? (
        <p className="text-muted">
          You have {formatNPR(trading.initialCapital)} of virtual cash. <Link to="/trade?symbol=ECBL">Place your first practice trade →</Link>
        </p>
      ) : (
        <p className="text-muted">
          Largest holdings: {trading.topHoldings.map((h) => `${h.symbol} (${h.quantity})`).join(', ') || 'none — all cash'} · <Link to="/transactions">History</Link>
        </p>
      )}
    </section>
  );
}

function WatchJournalCard({ watchlistCount, journal }) {
  return (
    <section className="card">
      <h2 className="card__title">Watchlist & journal</h2>
      <div className="portfolio-mini">
        <div>
          <span>Companies watched</span>
          <strong>{watchlistCount}</strong>
        </div>
        <div>
          <span>Journal entries</span>
          <strong>{journal.count}</strong>
        </div>
      </div>
      {journal.latest.length > 0 ? (
        <ul className="recent-lessons">
          {journal.latest.map((j) => (
            <li key={j.id}>
              <Icon name="journal" size={14} />
              <Link to={`/journal/${j.id}/edit`}>{j.title}</Link>
              <time dateTime={j.createdAt}>{formatRelativeTime(j.createdAt)}</time>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">Record why you trade — it is the fastest way to learn from mistakes.</p>
      )}
      <div className="button-row" style={{ marginTop: 'var(--sp-3)' }}>
        <Link to="/watchlist" className="btn btn--outline btn--sm">
          Watchlist
        </Link>
        <Link to="/journal/new" className="btn btn--outline btn--sm">
          New journal entry
        </Link>
      </div>
    </section>
  );
}

function RecentActivity({ items }) {
  return (
    <section className="card">
      <h2 className="card__title">Recent account activity</h2>
      {items.length === 0 ? (
        <EmptyState icon="clock" title="No activity yet" text="Your logins and account changes will appear here." />
      ) : (
        <ul className="activity">
          {items.map((item, index) => {
            const label = activityLabels[item.action] || { text: item.action, icon: 'info' };
            return (
              <li key={`${item.createdAt}-${index}`} className={item.action === 'LOGIN_FAILED' ? 'is-warning' : ''}>
                <span className="activity__icon">
                  <Icon name={label.icon} size={14} />
                </span>
                <span>
                  {label.text}
                  <time dateTime={item.createdAt} title={new Date(item.createdAt).toLocaleString()}>
                    {formatRelativeTime(item.createdAt)}
                  </time>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="activity__note">Don’t recognise an activity? Change your password from your profile.</p>
    </section>
  );
}
