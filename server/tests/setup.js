/*
 * Shared test helpers: an in-memory MongoDB that is created for each test
 * file and wiped between tests, so tests never touch real data.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_that_is_long_enough_for_hs256_signing_123456';

const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

let mongo;

async function startTestDB() {
  // A one-node replica set, because virtual trading uses MongoDB transactions
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' }, instanceOpts: [{ launchTimeout: 120000 }] });
  await mongoose.connect(mongo.getUri());
}

async function clearTestDB() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

async function stopTestDB() {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
}

module.exports = { startTestDB, clearTestDB, stopTestDB };
