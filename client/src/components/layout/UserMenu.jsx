import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { initials } from '../../utils/format';
import Icon from '../common/Icon';

/*
 * Navbar area on the right:
 *   logged out -> "Log in" and "Sign up free" buttons
 *   logged in  -> avatar button with a dropdown (Dashboard, Profile, Admin, Log out)
 */
export default function UserMenu({ onNavigate }) {
  const { user, isAdmin, isLoading, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    function handleKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  if (isLoading) return <div className="nav-actions" aria-hidden="true" />;

  if (!user) {
    return (
      <div className="nav-actions">
        <Link to="/login" className="btn btn--outline btn--sm">
          Log in
        </Link>
        <Link to="/register" className="btn btn--primary btn--sm">
          Sign up free
        </Link>
      </div>
    );
  }

  function handleLogout() {
    setOpen(false);
    if (onNavigate) onNavigate();
    logout();
    navigate('/', { replace: true });
  }

  const close = () => setOpen(false);

  return (
    <div className="nav-actions user-menu" ref={ref}>
      <button
        type="button"
        className="user-menu__toggle"
        aria-label={`Account menu for ${user.fullName}`}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="avatar" aria-hidden="true">
          {initials(user.fullName)}
        </span>
        <span className="user-menu__name">{user.fullName.split(' ')[0]}</span>
        <Icon name="chevronDown" size={14} />
      </button>

      {open && (
        <ul className="nav-dropdown__menu user-menu__list">
          <li className="user-menu__header">
            <strong>{user.fullName}</strong>
            <small>{user.email}</small>
          </li>
          <li><Link to="/dashboard" onClick={close}>My dashboard</Link></li>
          <li><Link to="/portfolio" onClick={close}>Virtual portfolio</Link></li>
          <li><Link to="/watchlist" onClick={close}>Watchlist</Link></li>
          <li><Link to="/journal" onClick={close}>Trading journal</Link></li>
          <li><Link to="/profile" onClick={close}>Profile settings</Link></li>
          {isAdmin && (
            <li><Link to="/admin" onClick={close}>Admin panel</Link></li>
          )}
          <li>
            <button type="button" className="user-menu__logout" onClick={handleLogout}>
              Log out
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
