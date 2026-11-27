/** Make a URL-friendly id from heading text, e.g. "Why does it exist?" -> "why-does-it-exist". */
export function headingId(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}
