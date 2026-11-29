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
};
