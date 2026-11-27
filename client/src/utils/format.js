/*
 * Formatting helpers used across the app.
 */

/** Format a number as Nepali Rupees, e.g. 100000 -> "NPR 1,00,000". */
export function formatNPR(amount, { decimals = 0 } = {}) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return '—';
  return (
    'NPR ' +
    Number(amount).toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  );
}

/** Format a number with Indian/Nepali digit grouping (1,00,000). */
export function formatNumber(value, decimals = 0) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return Number(value).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** "Ram Bahadur Thapa" -> "RB" (used for avatar circles). */
export function initials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}
