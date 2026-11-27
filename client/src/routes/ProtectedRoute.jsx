import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import { EmptyState, Loader } from '../components/common/Feedback';

/*
 * Wrap routes that need login:
 *   <Route element={<ProtectedRoute />}> ...user pages... </Route>
 *   <Route element={<ProtectedRoute roles={['admin']} />}> ...admin pages... </Route>
 * Not logged in  -> sent to /login (and back here after logging in)
 * Just logged out -> sent to the home page
 * Wrong role     -> "Access denied" message
 */
export default function ProtectedRoute({ roles }) {
  const { user, isLoading, loggedOutByUser } = useAuth();
  const location = useLocation();

  if (isLoading) return <Loader text="Checking your session…" />;

  if (!user) {
    // Clicked "Log out" on a private page -> go home. Otherwise ask them to log in.
    if (loggedOutByUser) return <Navigate to="/" replace />;
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return <AccessDenied />;
  }

  return <Outlet />;
}

/** Pages like /login and /register: logged-in users are sent to their dashboard. */
export function GuestOnlyRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <Loader text="Checking your session…" />;
  if (user) {
    // After logging in, return to the page the user originally asked for.
    const from = location.state?.from?.pathname;
    return <Navigate to={from || (user.role === 'admin' ? '/admin' : '/dashboard')} replace />;
  }
  return <Outlet />;
}

function AccessDenied() {
  return (
    <div className="container page">
      <EmptyState
        icon="shield"
        title="Access denied (403)"
        text="This page is only available to administrators. If you think this is a mistake, contact the site administrator."
        action={
          <Link to="/dashboard" className="btn btn--primary">
            Go to my dashboard
          </Link>
        }
      />
    </div>
  );
}
