/*
 * Usage:  npm run create-admin
 * Creates the administrator from ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD in .env
 * (or promotes an existing account with that email to admin).
 */
const { env, assertRequiredEnv } = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const ensureAdmin = require('./ensureAdmin');

(async () => {
  assertRequiredEnv();
  try {
    await connectDB(env.mongoUri);
    const result = await ensureAdmin();
    if (result.created) console.log(`✔ Admin account created: ${result.email}`);
    else if (result.promoted) console.log(`✔ Existing account promoted to admin: ${result.email}`);
    else console.log(`ℹ No admin created: ${result.reason}`);
  } catch (err) {
    console.error('✖ Failed to create admin:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
})();
