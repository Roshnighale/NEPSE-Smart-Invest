/*
 * One shared Axios instance for every API call.
 *  - Adds the login token to each request.
 *  - If the server says the session is no longer valid (401), it logs the user out.
 */
import axios from 'axios';

export const TOKEN_KEY = 'nsi_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  // 60 s: the free Render plan puts the API to sleep when unused, and the first
  // request after that can take up to about a minute while it wakes up.
  timeout: 60000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    // A wrong password on /auth/login is also 401 — that is not a session problem.
    const isLoginAttempt = url.includes('/auth/login');
    if (status === 401 && !isLoginAttempt && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(error);
  },
);

/** Turn any Axios error into a friendly message for the user. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ECONNABORTED') return 'The server took too long to respond. If the site has not been used for a while it may be waking up — please try again in a moment.';
  if (error.request && !error.response) return 'Cannot reach the server. Check that the backend is running.';
  return fallback;
}

/** Field errors from the server as { fieldName: 'message' }. */
export function getFieldErrors(error) {
  const list = error.response?.data?.errors || [];
  return list.reduce((acc, e) => ({ ...acc, [e.field]: e.message }), {});
}

export default api;
