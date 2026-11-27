/*
 * MongoDB connection using Mongoose.
 */
const mongoose = require('mongoose');

async function connectDB(uri) {
  mongoose.set('strictQuery', true); // ignore unknown fields in queries (helps prevent injection)
  const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log(`[db] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
