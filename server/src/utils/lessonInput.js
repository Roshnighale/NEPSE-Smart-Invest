/*
 * Cleans and checks lesson content sent by the admin lesson editor.
 *
 * Only the fields each block type uses are kept (anything else is dropped),
 * strings are trimmed, empty list items are removed, and every problem is
 * reported with a friendly message such as "Block 4 (list): add at least one item".
 *
 * Content is stored as plain text blocks — never HTML — so it is rendered
 * safely by React.
 */
const { BLOCK_TYPES } = require('../models/Lesson');

const LIMITS = {
  blocks: 150,
  text: 5000,
  title: 200,
  caption: 1000,
  items: 40,
  item: 1000,
  headers: 10,
  header: 200,
  rows: 60,
  cell: 500,
  keyTerms: 25,
  keyTakeaways: 15,
  takeaway: 500,
  related: 6,
};

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const strList = (v) => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);

/**
 * @returns {{ blocks: Array, errors: Array<{field, message}> }}
 */
function normaliseBlocks(input) {
  const errors = [];
  if (!Array.isArray(input) || input.length === 0) {
    return { blocks: [], errors: [{ field: 'blocks', message: 'A lesson needs at least one content block' }] };
  }
  if (input.length > LIMITS.blocks) {
    return { blocks: [], errors: [{ field: 'blocks', message: `A lesson can have at most ${LIMITS.blocks} blocks` }] };
  }

  const blocks = input.map((raw, i) => {
    const field = `blocks.${i}`;
    const fail = (message) => errors.push({ field, message: `Block ${i + 1} (${raw?.type || 'unknown'}): ${message}` });
    const type = raw && typeof raw === 'object' ? raw.type : undefined;
    if (!BLOCK_TYPES.includes(type)) {
      fail(`unknown block type. Use one of: ${BLOCK_TYPES.join(', ')}`);
      return { type: 'paragraph', text: '' };
    }

    const text = str(raw.text);
    const title = str(raw.title);
    const caption = str(raw.caption);
    const tooLong = (value, max, label) => value.length > max && fail(`${label} is too long (maximum ${max} characters)`);

    switch (type) {
      case 'heading':
      case 'paragraph':
      case 'tip':
      case 'warning':
        if (!text) fail('text is required');
        tooLong(text, LIMITS.text, 'Text');
        return { type, text };

      case 'example':
      case 'formula':
        if (!text) fail(type === 'formula' ? 'the formula is required' : 'text is required');
        tooLong(text, LIMITS.text, 'Text');
        tooLong(title, LIMITS.title, 'Title');
        tooLong(caption, LIMITS.caption, 'Caption');
        return { type, text, ...(title && { title }), ...(type === 'formula' && caption && { caption }) };

      case 'list':
      case 'steps': {
        const items = strList(raw.items);
        if (items.length === 0) fail('add at least one item');
        if (items.length > LIMITS.items) fail(`at most ${LIMITS.items} items`);
        if (items.some((it) => it.length > LIMITS.item)) fail(`each item can be at most ${LIMITS.item} characters`);
        return type === 'list' ? { type, items, ordered: Boolean(raw.ordered) } : { type, items };
      }

      case 'table': {
        const headers = strList(raw.headers);
        const rows = (Array.isArray(raw.rows) ? raw.rows : [])
          .map((row) => (Array.isArray(row) ? row.map(str) : []))
          .filter((row) => row.some(Boolean)); // drop completely empty rows
        if (headers.length === 0) fail('add at least one column header');
        if (headers.length > LIMITS.headers) fail(`at most ${LIMITS.headers} columns`);
        if (rows.length === 0) fail('add at least one row');
        if (rows.length > LIMITS.rows) fail(`at most ${LIMITS.rows} rows`);
        if (headers.some((h) => h.length > LIMITS.header) || rows.some((r) => r.some((c) => c.length > LIMITS.cell))) {
          fail('a header or cell is too long');
        }
        // Every row gets exactly one cell per column.
        const fixed = rows.map((r) => headers.map((_, c) => r[c] || ''));
        tooLong(caption, LIMITS.caption, 'Caption');
        return { type, headers, rows: fixed, ...(caption && { caption }) };
      }

      default:
        return { type };
    }
  });

  return { blocks, errors };
}

function normaliseKeyTerms(input) {
  const errors = [];
  const terms = (Array.isArray(input) ? input : [])
    .map((t) => ({ term: str(t?.term), definition: str(t?.definition) }))
    .filter((t) => t.term || t.definition);
  terms.forEach((t, i) => {
    if (!t.term || !t.definition) errors.push({ field: `keyTerms.${i}`, message: `Key term ${i + 1}: both the term and its definition are required` });
    if (t.term.length > 100 || t.definition.length > 500) errors.push({ field: `keyTerms.${i}`, message: `Key term ${i + 1} is too long` });
  });
  if (terms.length > LIMITS.keyTerms) errors.push({ field: 'keyTerms', message: `At most ${LIMITS.keyTerms} key terms` });
  return { keyTerms: terms, errors };
}

function normaliseTakeaways(input) {
  const errors = [];
  const items = strList(input);
  if (items.length > LIMITS.keyTakeaways) errors.push({ field: 'keyTakeaways', message: `At most ${LIMITS.keyTakeaways} key takeaways` });
  if (items.some((t) => t.length > LIMITS.takeaway)) errors.push({ field: 'keyTakeaways', message: `Each takeaway can be at most ${LIMITS.takeaway} characters` });
  return { keyTakeaways: items, errors };
}

/** "Reading Share Prices!" -> "reading-share-prices" */
function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

module.exports = { normaliseBlocks, normaliseKeyTerms, normaliseTakeaways, slugify, LIMITS };
