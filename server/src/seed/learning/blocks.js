/*
 * Small helpers that make lesson content files shorter and easier to read.
 * Each returns one content block for the Lesson model.
 */
module.exports = {
  h: (text) => ({ type: 'heading', text }),
  p: (text) => ({ type: 'paragraph', text }),
  list: (items) => ({ type: 'list', items, ordered: false }),
  olist: (items) => ({ type: 'list', items, ordered: true }),
  steps: (items) => ({ type: 'steps', items }),
  table: (headers, rows, caption) => ({ type: 'table', headers, rows, ...(caption && { caption }) }),
  example: (title, text) => ({ type: 'example', title, text }),
  tip: (text) => ({ type: 'tip', text }),
  warning: (text) => ({ type: 'warning', text }),
  formula: (title, text, caption) => ({ type: 'formula', title, text, ...(caption && { caption }) }),
};
