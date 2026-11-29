/*
 * Loads environment variables from .env and checks the important ones.
 * Every other file imports settings from here instead of reading process.env directly.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, ''),
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'NEPSE Smart Invest <no-reply@example.com>',
  },
};

env.isProduction = env.nodeEnv === 'production';
env.isTest = env.nodeEnv === 'test';

/** Stop the server early with a clear message if a required setting is missing. */
function assertRequiredEnv({ requireMongo = true } = {}) {
  const problems = [];
  if (requireMongo && !env.mongoUri) problems.push('MONGO_URI is empty');
  if (!env.jwtSecret || env.jwtSecret.length < 32) problems.push('JWT_SECRET must be at least 32 characters');
  // In production the browser origin must be set explicitly, otherwise CORS
  // would only allow http://localhost:5173 and the deployed website could not call the API.
  if (env.isProduction && !process.env.CLIENT_URL) problems.push('CLIENT_URL must be set in production (your Vercel website address)');
  if (env.isProduction && /change_me|example|your_/i.test(env.jwtSecret)) problems.push('JWT_SECRET still contains a placeholder value');
  if (problems.length) {
    console.error('\n[config] Cannot start the server:');
    problems.forEach((p) => console.error('  - ' + p));
    console.error('Copy server/.env.example to server/.env and fill in the values.\n');
    process.exit(1);
  }
}

module.exports = { env, assertRequiredEnv };
