/*
 * Learning module and glossary API calls.
 */
import api from './axios';

export const learnApi = {
  getCategories: () => api.get('/learn/categories').then((r) => r.data),
  getLesson: (categorySlug, lessonSlug) => api.get(`/learn/lessons/${categorySlug}/${lessonSlug}`).then((r) => r.data),
  getProgress: () => api.get('/learn/progress').then((r) => r.data.progress),
  markComplete: (lessonId) => api.post(`/learn/progress/${lessonId}`).then((r) => r.data),
  unmarkComplete: (lessonId) => api.delete(`/learn/progress/${lessonId}`).then((r) => r.data),
};

export const searchApi = {
  search: (q) => api.get('/search', { params: { q } }).then((r) => r.data),
};

export const glossaryApi = {
  list: (params = {}) => api.get('/glossary', { params }).then((r) => r.data),
};
