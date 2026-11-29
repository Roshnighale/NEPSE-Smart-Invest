import { Suspense } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import { Loader } from '../../components/common/Feedback';

/*
 * Shared layout for all /admin pages: a sidebar menu and the page content.
 * Access is already restricted by <ProtectedRoute roles={['admin']} /> and,
 * more importantly, by the server on every admin API call.
 */
const LINKS = [
  { to: '/admin', label: 'Dashboard', icon: 'bars', end: true },
  { to: '/admin/users', label: 'Users', icon: 'user' },
  { to: '/admin/learning', label: 'Lessons', icon: 'book' },
  { to: '/admin/companies', label: 'Companies & data', icon: 'building' },
  { to: '/admin/announcements', label: 'Announcements', icon: 'info' },
  { to: '/admin/activity', label: 'Activity log', icon: 'clock' },
];

export default function AdminLayout() {
  return (
    <div className="admin">
      <div className="admin__bar">
        <div className="container admin__bar-inner">
          <strong>
            <Icon name="shield" size={16} /> Admin panel
          </strong>
          <span>Changes here affect all users of NEPSE Smart Invest.</span>
        </div>
      </div>
      <div className="container admin__body">
        <nav className="admin__nav" aria-label="Admin">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'active' : undefined)}>
              <Icon name={l.icon} size={16} /> {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="admin__content">
          <Suspense fallback={<Loader text="Loading…" />}>
            <Outlet />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
