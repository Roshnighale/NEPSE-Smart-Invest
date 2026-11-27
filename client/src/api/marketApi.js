/*
 * Company explorer and market-summary API calls.
 */
import api from './axios';

export const marketApi = {
  listCompanies: (params = {}) => api.get('/companies', { params }).then((r) => r.data),
  listSectors: () => api.get('/companies/sectors').then((r) => r.data.sectors),
  getCompany: (symbol) => api.get(`/companies/${encodeURIComponent(symbol)}`).then((r) => r.data),
  getPrices: (symbol, range) => api.get(`/companies/${encodeURIComponent(symbol)}/prices`, { params: { range } }).then((r) => r.data),
  compare: (symbols, range = '1Y') => api.get('/companies/compare', { params: { symbols: symbols.join(','), range } }).then((r) => r.data),
  getSummary: () => api.get('/market/summary').then((r) => r.data),
};

export const analysisApi = {
  technical: (symbol, range, settings = {}) =>
    api.get(`/analysis/technical/${encodeURIComponent(symbol)}`, { params: { range, ...settings } }).then((r) => r.data),
  fundamental: (symbol) => api.get(`/analysis/fundamental/${encodeURIComponent(symbol)}`).then((r) => r.data),
};
