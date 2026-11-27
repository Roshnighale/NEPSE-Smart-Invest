import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { dashboardApi } from '../../api/dashboardApi';
import { getErrorMessage } from '../../api/axios';
import StatCard from '../../components/common/StatCard';
import Icon from '../../components/common/Icon';
import { Alert, Disclaimer, EmptyState, Loader } from '../../components/common/Feedback';
import { learningCategories, totalLessons, allLessons } from '../../data/learningCatalog';
import { INITIAL_VIRTUAL_CAPITAL } from '../../data/siteConfig';
import { daysSince, formatDate, formatNPR, formatRelativeTime } from '../../utils/format';

/*
 * Personal dashboard (Phase 4).
 * Shows only REAL data that exists today: account details and recent activity.
 * Learning progress (Phase 5) and portfolio figures (Phase 9–10) will be
 * added to this page when those modules are built — until then they are
 * listed under "Coming to your dashboard" instead of showing fake numbers.
 */

const activityLabels = {
  REGISTER: { text: 'Created your account', icon: 'user' },
  LOGIN: { text: 'Logged in', icon: 'check' },
  LOGIN_FAILED: { text: 'Failed login attempt (wrong password)', icon: 'alert' },
  PASSWORD_RESET_REQUEST: { text: 'Requested a password reset link', icon: 'shield' },
  PASSWORD_RESET: { text: 'Reset your password', icon: 'shield' },
  PASSWORD_CHANGE: { text: 'Changed your password', icon: 'shield' },
  PROFILE_UPDATE: { text: 'Updated your profile', icon: 'journal' },
};

const upcoming = [
  { icon: 'book', title: 'Learning progress', text: 'Lessons completed, progress by category and your next lesson.', phase: 5 },
  { icon: 'wallet', title: 'Virtual portfolio', text: `Cash balance from ${formatNPR(INITIAL_VIRTUAL_CAPITAL)}, holdings and profit/loss.`, phase: 9 },
  { icon: 'eye', title: 'Watchlist & journal', text: 'Saved companies and your latest trading-journal notes.', phase: 10 },
];

const quickLinks = [
  { to: '/learn', icon: 'book', label: 'Learning topics' },
  { to: '/search', icon: 'search', label: 'Search lessons' },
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
  const firstLesson = allLessons[0];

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
            <Link to={firstLesson.path} className="btn btn--white btn--lg">
              <Icon name="book" size={18} /> Start learning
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
              <StatCard icon="book" label="Lessons available" value={totalLessons} note={`In ${learningCategories.length} learning categories`} tone="gold" />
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
                <GettingStarted profileComplete={data.account.profileComplete} />
                <LearningPath />
              </div>

              <aside className="dash__side">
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

            {/* ---------- Honest roadmap of what will appear here ---------- */}
            <section className="dash__upcoming">
              <h2>Coming to your dashboard</h2>
              <p className="text-muted">These sections appear automatically as each module is completed.</p>
              <div className="grid grid--3">
                {upcoming.map((item) => (
                  <div key={item.title} className="card upcoming-card">
                    <div className="upcoming-card__top">
                      <span className="icon-circle">
                        <Icon name={item.icon} size={20} />
                      </span>
                      <span className="badge badge--blue">Phase {item.phase}</span>
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                ))}
              </div>
            </section>

            <Disclaimer compact />
          </>
        )}
      </div>
    </>
  );
}

/* Checklist based only on things we can really check today. */
function GettingStarted({ profileComplete }) {
  const steps = [
    { label: 'Create your free account', done: true },
    { label: 'Complete your profile (add a mobile number)', done: profileComplete, to: '/profile', action: 'Complete profile' },
    { label: 'Complete your first lesson', done: false, locked: 'Phase 5' },
    { label: 'Place your first virtual trade', done: false, locked: 'Phase 9' },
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

function LearningPath() {
  return (
    <section className="card">
      <div className="card__header">
        <h2 className="card__title">Your learning path</h2>
        <Link to="/learn">View all</Link>
      </div>
      <ol className="path-list">
        {learningCategories.map((category, i) => (
          <li key={category.slug}>
            <Link to={`/learn/${category.slug}`} style={{ '--cat-color': category.color }}>
              <span className="path-list__num">{i + 1}</span>
              <span className="path-list__text">
                <strong>{category.title}</strong>
                <small>
                  {category.level} · {category.lessons.length} lessons
                </small>
              </span>
              <Icon name="chevronRight" size={16} />
            </Link>
          </li>
        ))}
      </ol>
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
