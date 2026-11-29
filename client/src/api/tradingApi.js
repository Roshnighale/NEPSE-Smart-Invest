/*
 * Virtual trading API calls (simulated money only).
 */
import api from './axios';

export const tradingApi = {
  account: () => api.get('/trading/account').then((r) => r.data.account),
  quote: (symbol) => api.get(`/trading/quote/${encodeURIComponent(symbol)}`).then((r) => r.data.quote),
  preview: (order) => api.post('/trading/preview', order).then((r) => r.data.preview),
  placeOrder: (order) => api.post('/trading/orders', order).then((r) => r.data),
  transactions: (params = {}) => api.get('/trading/transactions', { params }).then((r) => r.data),
  fees: () => api.get('/trading/fees').then((r) => r.data),
  performance: () => api.get('/trading/performance').then((r) => r.data),
  reset: () => api.post('/trading/reset', { confirm: 'RESET' }).then((r) => r.data),
};

export const watchlistApi = {
  list: () => api.get('/watchlist').then((r) => r.data),
  add: (symbol, note = '') => api.post('/watchlist', { symbol, note }).then((r) => r.data),
  updateNote: (symbol, note) => api.patch(`/watchlist/${encodeURIComponent(symbol)}`, { note }).then((r) => r.data),
  remove: (symbol) => api.delete(`/watchlist/${encodeURIComponent(symbol)}`).then((r) => r.data),
};

export const journalApi = {
  list: (params = {}) => api.get('/journal', { params }).then((r) => r.data),
  get: (id) => api.get(`/journal/${id}`).then((r) => r.data.entry),
  create: (entry) => api.post('/journal', entry).then((r) => r.data),
  update: (id, entry) => api.put(`/journal/${id}`, entry).then((r) => r.data),
  remove: (id) => api.delete(`/journal/${id}`).then((r) => r.data),
};
