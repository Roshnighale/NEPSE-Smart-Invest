/*
 * AuthContext keeps track of who is logged in and shares it with every page.
 *
 *   const { user, isAuthenticated, isAdmin, login, register, logout } = useAuth();
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { TOKEN_KEY } from '../api/axios';
import { authApi } from '../api/authApi';
import { AuthContext } from './authContextObject';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // "checking" while we verify a saved token when the site first loads
  const [status, setStatus] = useState(() => (localStorage.getItem(TOKEN_KEY) ? 'checking' : 'ready'));
  // true right after the user clicks "Log out" (so protected pages send them home, not to /login)
  const [loggedOutByUser, setLoggedOutByUser] = useState(false);

  const saveSession = useCallback((data) => {
    localStorage.setItem(TOKEN_KEY, data.token);
    setUser(data.user);
    setLoggedOutByUser(false);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setLoggedOutByUser(true);
  }, []);

  // The flag is only needed for the render right after logging out; reset it
  // so a later visit to a private page asks the user to log in as normal.
  useEffect(() => {
    if (!loggedOutByUser) return undefined;
    const timer = setTimeout(() => setLoggedOutByUser(false), 0);
    return () => clearTimeout(timer);
  }, [loggedOutByUser]);

  // On first load: if a token is saved, ask the server who it belongs to.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    authApi
      .me()
      .then((data) => setUser(data.user))
      .catch((err) => {
        // Only forget the token if the server rejected it. If the server was
        // simply unreachable, keep it so the user stays logged in next time.
        if (err.response) localStorage.removeItem(TOKEN_KEY);
      })
      .finally(() => setStatus('ready'));
  }, []);

  // The Axios interceptor fires this event when the server rejects our token.
  useEffect(() => {
    const handle = () => setUser(null);
    window.addEventListener('auth:logout', handle);
    return () => window.removeEventListener('auth:logout', handle);
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    saveSession(data);
    return data.user;
  }, [saveSession]);

  const register = useCallback(async (details) => {
    const data = await authApi.register(details);
    saveSession(data);
    return data.user;
  }, [saveSession]);

  /** Replace the stored user (after a profile update) and optionally the token. */
  const updateSession = useCallback((data) => {
    if (data.token) localStorage.setItem(TOKEN_KEY, data.token);
    if (data.user) setUser(data.user);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoading: status === 'checking',
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      loggedOutByUser,
      login,
      register,
      logout,
      updateSession,
    }),
    [user, status, loggedOutByUser, login, register, logout, updateSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
