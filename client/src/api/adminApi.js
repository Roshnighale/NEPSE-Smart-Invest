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

  // Learning content
  learning: () => api.get('/admin/learning').then((r) => r.data),
  createCategory: (c) => api.post('/admin/categories', c).then((r) => r.data),
  updateCategory: (id, c) => api.put(`/admin/categories/${id}`, c).then((r) => r.data),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`).then((r) => r.data),
  lesson: (id) => api.get(`/admin/lessons/${id}`).then((r) => r.data.lesson),
  createLesson: (l) => api.post('/admin/lessons', l).then((r) => r.data),
  updateLesson: (id, l) => api.put(`/admin/lessons/${id}`, l).then((r) => r.data),
  publishLesson: (id, isPublished) => api.patch(`/admin/lessons/${id}/publish`, { isPublished }).then((r) => r.data),
  deleteLesson: (id) => api.delete(`/admin/lessons/${id}`).then((r) => r.data),

  // Companies and market data
  companies: (params = {}) => api.get('/admin/companies', { params }).then((r) => r.data),
  createCompany: (c) => api.post('/admin/companies', c).then((r) => r.data),
  updateCompany: (symbol, c) => api.put(`/admin/companies/${symbol}`, c).then((r) => r.data),
  deleteCompany: (symbol) => api.delete(`/admin/companies/${symbol}`).then((r) => r.data),
  priceSummary: (symbol) => api.get(`/admin/companies/${symbol}/prices`).then((r) => r.data),
  uploadPrices: (symbol, body) => api.post(`/admin/companies/${symbol}/prices`, body, { timeout: 120000 }).then((r) => r.data),
  deletePrices: (symbol) => api.delete(`/admin/companies/${symbol}/prices`).then((r) => r.data),
  financials: (symbol) => api.get(`/admin/companies/${symbol}/financials`).then((r) => r.data),
  saveFinancials: (symbol, body) => api.put(`/admin/companies/${symbol}/financials`, body).then((r) => r.data),
  deleteFinancials: (symbol, id) => api.delete(`/admin/companies/${symbol}/financials/${id}`).then((r) => r.data),
};

export const announcementsApi = {
  list: (params = {}) => api.get('/announcements', { params }).then((r) => r.data),
};
