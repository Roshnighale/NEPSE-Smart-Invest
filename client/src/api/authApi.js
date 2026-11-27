/*
 * Authentication and profile API calls.
 * Each function returns the response data from the server.
 */
import api from './axios';

export const authApi = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (token, password) => api.post(`/auth/reset-password/${token}`, { password }).then((r) => r.data),
  updateProfile: (data) => api.patch('/users/me', data).then((r) => r.data),
  changePassword: (data) => api.patch('/users/me/password', data).then((r) => r.data),
};
