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

const longDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/** 2026-11-27 -> "27 November 2026" */
export function formatDate(value) {
  if (!value) return '—';
  return longDate.format(new Date(value));
}

/** "just now", "5 minutes ago", "3 days ago" … falls back to a date after 30 days. */
export function formatRelativeTime(value, now = Date.now()) {
  if (!value) return '—';
  const seconds = Math.round((now - new Date(value).getTime()) / 1000);
  if (seconds < 45) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  if (days <= 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return formatDate(value);
}

/** Whole days between a date and now (minimum 0). */
export function daysSince(value, now = Date.now()) {
  if (!value) return 0;
  return Math.max(0, Math.floor((now - new Date(value).getTime()) / 86400000));
}

/**
 * Large NPR amounts in Nepali units, e.g. 500000000 -> "NPR 50 crore",
 * 2500000 -> "NPR 25 lakh". Returns "Not available" for null.
 */
export function formatAmount(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return 'Not available';
  const n = Number(value);
  const sign = n < 0 ? '−' : '';
  const abs = Math.abs(n);
  if (abs >= 1e7) return `${sign}NPR ${formatNumber(abs / 1e7, abs / 1e7 >= 100 ? 0 : 2)} crore`;
  if (abs >= 1e5) return `${sign}NPR ${formatNumber(abs / 1e5, 2)} lakh`;
  return `${sign}NPR ${formatNumber(abs)}`;
}

/** Signed percentage, e.g. 2.5 -> "+2.50%", -1 -> "−1.00%". */
export function formatPct(value, decimals = 2) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  const n = Number(value);
  const sign = n > 0 ? '+' : n < 0 ? '−' : '';
  return `${sign}${Math.abs(n).toFixed(decimals)}%`;
}

const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Trading dates are stored at 00:00 UTC, so format them in UTC: "26 Nov 2026". */
export function formatTradeDate(value) {
  if (!value) return '—';
  return shortDate.format(new Date(value));
}
