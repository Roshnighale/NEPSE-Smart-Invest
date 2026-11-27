/*
 * Client-side form checks. They mirror the server rules so users see
 * mistakes instantly. (The server still checks everything again.)
 * Each function returns an error message, or '' when the value is fine.
 */
export function validateFullName(value) {
  const v = value.trim();
  if (!v) return 'Full name is required';
  if (v.length < 2 || v.length > 100) return 'Full name must be 2–100 characters';
  if (!/^[\p{L} .'-]+$/u.test(v)) return 'Use letters, spaces, dots, hyphens and apostrophes only';
  return '';
}

export function validateEmail(value) {
  const v = value.trim();
  if (!v) return 'Email is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Please enter a valid email address';
  return '';
}

export function validatePassword(value) {
  if (!value) return 'Password is required';
  if (value.length < 8 || value.length > 128) return 'Password must be 8–128 characters';
  if (!/[A-Za-z]/.test(value)) return 'Password must contain at least one letter';
  if (!/\d/.test(value)) return 'Password must contain at least one number';
  return '';
}

export function validatePhone(value) {
  const v = value.trim();
  if (!v) return ''; // optional
  if (!/^9\d{9}$/.test(v)) return 'Enter a 10-digit Nepali mobile number starting with 9';
  return '';
}

export function validateConfirm(password, confirm) {
  if (!confirm) return 'Please confirm your password';
  if (password !== confirm) return 'Passwords do not match';
  return '';
}

/** Run a map of { field: errorMessage } and keep only real errors. */
export function collectErrors(checks) {
  return Object.fromEntries(Object.entries(checks).filter(([, message]) => message));
}

/** Simple strength meter for the register form: 0 (weak) – 3 (strong). */
export function passwordStrength(value) {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Za-z]/.test(value) && /\d/.test(value)) score += 1;
  if (value.length >= 12 || /[^A-Za-z0-9]/.test(value)) score += 1;
  return score;
}
