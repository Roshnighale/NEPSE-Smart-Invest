/*
 * Entry point: checks settings, connects to MongoDB, then starts listening.
 * Run with:  npm run dev   (restarts automatically when files change)
 */
const { env, assertRequiredEnv } = require('./config/env');
const { connectDB } = require('./config/db');
const app = require('./app');

async function start(mongoUri = env.mongoUri) {
  try {
    await connectDB(mongoUri);
  } catch (err) {
    console.error('[db] Could not connect to MongoDB:', err.message);
    console.error('     Check MONGO_URI in server/.env and that your IP is allowed in Atlas > Network Access.');
    process.exit(1);
  }

  const server = app.listen(env.port, () => {
    console.log(`[server] API running at http://localhost:${env.port}/api (${env.nodeEnv})`);
  });

  process.on('unhandledRejection', (err) => {
    console.error('[server] Unhandled promise rejection:', err);
    server.close(() => process.exit(1));
  });

  return server;
}

// Only start automatically when run directly (node src/server.js)
if (require.main === module) {
  assertRequiredEnv();
  start();
}

module.exports = { start };
