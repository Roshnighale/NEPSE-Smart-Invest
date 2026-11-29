/*
 * Administrator API calls (server checks the admin role on every request).
 */
import api from './axios';

export const adminApi = {
  overview: () => api.get('/admin/overview').then((r) => r.data),
  users: (params = {}) => api.get('/admin/users', { params }).then((r) => r.data),
  updateUser: (id, changes) => api.patch(`/admin/users/${id}`, changes).then((r) => r.data),
  activity: (params = {}) => api.get('/admin/activity', { params }).then((r) => r.data),
  announcements: () => api.get('/admin/announcements').then((r) => r.data.announcements),
  createAnnouncement: (a) => api.post('/admin/announcements', a).then((r) => r.data),
  updateAnnouncement: (id, a) => api.put(`/admin/announcements/${id}`, a).then((r) => r.data),
  deleteAnnouncement: (id) => api.delete(`/admin/announcements/${id}`).then((r) => r.data),
};

export const announcementsApi = {
  list: (params = {}) => api.get('/announcements', { params }).then((r) => r.data),
};
