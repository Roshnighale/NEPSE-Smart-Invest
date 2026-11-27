/*
 * Import REAL historical prices for one company from a CSV file.
 *
 * Usage (PowerShell, inside the server folder):
 *   npm run import:prices -- --symbol NABIL --file "C:\data\NABIL.csv" --source "NEPSE website, downloaded 2026-11-27"
 *
 * Options:
 *   --symbol   Company symbol (the company must already exist)
 *   --file     Path to the CSV file (columns: Date, Open, High, Low, Close/LTP, Volume/Qty)
 *   --source   Where the data came from, shown to users (required for real data)
 *   --dataset  Optional dataset key (default: "real-prices")
 *
 * Existing days are updated, new days are added, so running it again is safe.
 */
const fs = require('fs');
const path = require('path');
const { env, assertRequiredEnv } = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const { importPrices } = require('../services/priceImportService');

function readArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) args[argv[i].slice(2)] = argv[i + 1];
  }
  return args;
}

(async () => {
  const args = readArgs(process.argv.slice(2));
  if (!args.symbol || !args.file || !args.source) {
    console.error('Usage: npm run import:prices -- --symbol NABIL --file path\\to\\NABIL.csv --source "Where the data came from"');
    process.exit(1);
  }
  const file = path.resolve(args.file);
  if (!fs.existsSync(file)) {
    console.error(`File not found: ${file}`);
    process.exit(1);
  }

  assertRequiredEnv();
  try {
    await connectDB(env.mongoUri);
    const result = await importPrices({
      symbol: args.symbol,
      csvText: fs.readFileSync(file, 'utf8'),
      dataset: {
        key: args.dataset || 'real-prices',
        name: 'Historical daily prices (real NEPSE data)',
        source: args.source,
        isSample: false,
      },
    });
    console.log(`✔ ${result.symbol}: ${result.inserted} new days, ${result.updated} updated days`);
    if (result.errors.length) {
      console.log(`⚠ ${result.errors.length} row(s) skipped:`);
      result.errors.slice(0, 20).forEach((e) => console.log(`   line ${e.line}: ${e.message}`));
      if (result.errors.length > 20) console.log(`   … and ${result.errors.length - 20} more`);
    }
  } catch (err) {
    console.error('✖ Import failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
})();
