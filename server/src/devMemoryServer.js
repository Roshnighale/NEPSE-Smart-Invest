/*
 * DEVELOPMENT ONLY — run the API without MongoDB Atlas.
 *
 *   npm run dev:memory
 *
 * Starts a local MongoDB using "mongodb-memory-server". Data is saved in
 * server/.devdb so it survives restarts. Use this until your Atlas cluster is
 * ready; after that use "npm run dev" (which connects to MONGO_URI).
 * The first run downloads a MongoDB binary (~100 MB), so it can take a minute.
 */
const fs = require('fs');
const path = require('path');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const { assertRequiredEnv } = require('./config/env');
const { start } = require('./server');
const ensureAdmin = require('./scripts/ensureAdmin');
const seedLearning = require('./seed/seedLearning');
const seedMarket = require('./seed/seedMarket');

(async () => {
  assertRequiredEnv({ requireMongo: false });

  const dbPath = path.join(__dirname, '..', '.devdb');
  fs.mkdirSync(dbPath, { recursive: true });

  // A one-node replica set supports transactions (needed for virtual trading later).
  const replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
    instanceOpts: [{ dbPath, port: 27555, launchTimeout: 120000 }],
  });
  const uri = replSet.getUri('nepse_smart_invest');
  console.log('[dev] Local development database started (data folder: server/.devdb)');

  await start(uri);

  const admin = await ensureAdmin();
  if (admin.created) console.log(`[dev] Admin account created: ${admin.email}`);

  // Keep learning content up to date with the seed files (progress is kept).
  await seedLearning();
  await seedMarket();

  const shutdown = async () => {
    await replSet.stop({ doCleanup: false }); // keep data on disk
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
})();
