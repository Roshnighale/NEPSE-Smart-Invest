/*
 * Creates the first administrator account from ADMIN_* values in .env,
 * if an account with that email does not already exist.
 */
const User = require('../models/User');

async function ensureAdmin() {
  const fullName = process.env.ADMIN_NAME || 'Site Administrator';
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    return { created: false, reason: 'ADMIN_EMAIL or ADMIN_PASSWORD is empty in .env' };
  }
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return { created: false, reason: 'ADMIN_PASSWORD must be 8+ characters with a letter and a number' };
  }

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save({ validateModifiedOnly: true });
      return { created: false, promoted: true, email };
    }
    return { created: false, reason: `Admin ${email} already exists` };
  }

  await User.create({ fullName, email, password, role: 'admin' });
  return { created: true, email };
}

module.exports = ensureAdmin;
