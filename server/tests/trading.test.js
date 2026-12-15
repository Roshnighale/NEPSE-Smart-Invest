/*
 * Virtual trading engine tests — the most important business rules:
 *   - never spend more virtual cash than available
 *   - never sell more shares than owned
 *   - prices come from the server, not the client
 *   - balances stay correct under simultaneous orders
 *   - users can only see their own portfolio
 *
 * ECBL's latest stored price in the sample dataset is NPR 500.
 */
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { startTestDB, stopTestDB } = require('./setup');
const request = require('supertest');
const app = require('../src/app');
const seedMarket = require('../src/seed/seedMarket');
const { buyCost, sellProceeds } = require('../src/utils/fees');
const Portfolio = require('../src/models/Portfolio');
const Holding = require('../src/models/Holding');
const Transaction = require('../src/models/Transaction');
const User = require('../src/models/User');

before(async () => {
  await startTestDB();
  await seedMarket({ log: () => {} });
});
after(stopTestDB);

// Fresh users and portfolios for every test, but keep the market data.
beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Portfolio.deleteMany({}), Holding.deleteMany({}), Transaction.deleteMany({})]);
});

let counter = 0;
async function newUser() {
  counter += 1;
  const res = await request(app).post('/api/auth/register').send({ fullName: 'Trader Test', email: `trader${counter}@example.com`, password: 'nepse2024' });
  return { Authorization: `Bearer ${res.body.token}` };
}

const order = (auth, body) => request(app).post('/api/trading/orders').set(auth).send(body);

describe('Account', () => {
  test('a new user starts with NPR 1,00,000 virtual cash and no holdings', async () => {
    const auth = await newUser();
    const res = await request(app).get('/api/trading/account').set(auth);
    assert.equal(res.status, 200);
    assert.equal(res.body.account.cash, 100000);
    assert.equal(res.body.account.totalValue, 100000);
    assert.equal(res.body.account.holdings.length, 0);
  });

  test('requires login', async () => {
    assert.equal((await request(app).get('/api/trading/account')).status, 401);
    assert.equal((await request(app).post('/api/trading/orders').send({ symbol: 'ECBL', type: 'BUY', quantity: 1 })).status, 401);
  });
});

describe('Buying', () => {
  test('buys at the stored price, deducts amount + fees, creates holding and transaction', async () => {
    const auth = await newUser();
    const res = await order(auth, { symbol: 'ECBL', type: 'BUY', quantity: 100 });
    assert.equal(res.status, 201);

    const expected = buyCost(100, 500); // 50,000 + 0.36% + 0.015%
    assert.equal(res.body.transaction.price, 500);
    assert.equal(res.body.transaction.netAmount, expected.total);
    assert.equal(res.body.account.cash, 100000 - expected.total);

    const h = res.body.account.holdings[0];
    assert.equal(h.symbol, 'ECBL');
    assert.equal(h.quantity, 100);
    assert.equal(h.totalCost, expected.total);
    assert.equal(h.averageCost, Math.round((expected.total / 100) * 100) / 100); // shown to 2 decimals
  });

  test('ignores any price sent by the client', async () => {
    const auth = await newUser();
    const res = await order(auth, { symbol: 'ECBL', type: 'BUY', quantity: 10, price: 1 });
    assert.equal(res.body.transaction.price, 500);
  });

  test('average cost is the weighted average of purchases (incl. fees)', async () => {
    const auth = await newUser();
    await order(auth, { symbol: 'HHL', type: 'BUY', quantity: 50 });
    await order(auth, { symbol: 'HHL', type: 'BUY', quantity: 30 });
    const account = (await request(app).get('/api/trading/account').set(auth)).body.account;
    const h = account.holdings.find((x) => x.symbol === 'HHL');
    const total = buyCost(50, 310).total + buyCost(30, 310).total;
    assert.equal(h.quantity, 80);
    assert.equal(h.totalCost, Math.round(total * 100) / 100);
  });

  test('rejects an order that costs more than the available cash', async () => {
    const auth = await newUser();
    // 200 × 500 = 1,00,000 plus fees > 1,00,000
    const res = await order(auth, { symbol: 'ECBL', type: 'BUY', quantity: 200 });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /Not enough virtual cash/);
    const account = (await request(app).get('/api/trading/account').set(auth)).body.account;
    assert.equal(account.cash, 100000); // nothing changed
    assert.equal(account.holdings.length, 0);
    assert.equal(await Transaction.countDocuments(), 0);
  });

  test('the maximum affordable quantity is accepted, one more is rejected', async () => {
    const auth = await newUser();
    const quote = (await request(app).get('/api/trading/quote/ECBL').set(auth)).body.quote;
    assert.equal(quote.maxBuyQuantity, 199);
    assert.equal((await order(auth, { symbol: 'ECBL', type: 'BUY', quantity: 199 })).status, 201);
    assert.equal((await order(auth, { symbol: 'ECBL', type: 'BUY', quantity: 1 })).status, 400);
  });
});

describe('Selling', () => {
  test('partial sell: proceeds, cost basis, realized P/L and remaining holding', async () => {
    const auth = await newUser();
    const buy = (await order(auth, { symbol: 'ECBL', type: 'BUY', quantity: 100 })).body.transaction;
    const res = await order(auth, { symbol: 'ECBL', type: 'SELL', quantity: 40 });
    assert.equal(res.status, 201);

    const costBasis = Math.round(((buy.netAmount * 40) / 100) * 100) / 100;
    const expected = sellProceeds(40, 500, costBasis, 0);
    const t = res.body.transaction;
    assert.equal(t.costBasis, costBasis);
    assert.equal(t.netAmount, expected.total);
    assert.equal(t.realizedPL, expected.realizedPL);
    assert.ok(t.realizedPL < 0); // same price, so fees make it a small loss
    assert.equal(t.fees.dp, 25);

    const h = res.body.account.holdings[0];
    assert.equal(h.quantity, 60);
    assert.equal(res.body.account.realizedPL, expected.realizedPL);
  });

  test('selling everything removes the holding', async () => {
    const auth = await newUser();
    await order(auth, { symbol: 'KTCL', type: 'BUY', quantity: 10 });
    const res = await order(auth, { symbol: 'KTCL', type: 'SELL', quantity: 10 });
    assert.equal(res.status, 201);
    assert.equal(res.body.account.holdings.length, 0);
    assert.equal(await Holding.countDocuments(), 0);
  });

  test('cannot sell more than owned, or a share not owned', async () => {
    const auth = await newUser();
    await order(auth, { symbol: 'ECBL', type: 'BUY', quantity: 10 });
    const tooMany = await order(auth, { symbol: 'ECBL', type: 'SELL', quantity: 11 });
    assert.equal(tooMany.status, 400);
    assert.match(tooMany.body.message, /cannot sell more shares than you own: you have 10/);
    const notOwned = await order(auth, { symbol: 'HHL', type: 'SELL', quantity: 1 });
    assert.equal(notOwned.status, 400);
    assert.equal((await Holding.findOne()).quantity, 10); // unchanged
  });

  test('cash + holdings at cost always reconcile with the ledger', async () => {
    const auth = await newUser();
    await order(auth, { symbol: 'ECBL', type: 'BUY', quantity: 50 });
    await order(auth, { symbol: 'HHL', type: 'BUY', quantity: 40 });
    await order(auth, { symbol: 'ECBL', type: 'SELL', quantity: 20 });
    await order(auth, { symbol: 'HHL', type: 'SELL', quantity: 40 });
    const account = (await request(app).get('/api/trading/account').set(auth)).body.account;
    const txs = await Transaction.find().lean();
    const paid = txs.filter((t) => t.type === 'BUY').reduce((s, t) => s + t.netAmount, 0);
    const received = txs.filter((t) => t.type === 'SELL').reduce((s, t) => s + t.netAmount, 0);
    assert.ok(Math.abs(account.cash - (100000 - paid + received)) < 0.01);
    const realized = txs.filter((t) => t.type === 'SELL').reduce((s, t) => s + t.realizedPL, 0);
    assert.ok(Math.abs(account.realizedPL - realized) < 0.01);
  });
});

describe('Simultaneous orders (race conditions)', () => {
  test('five simultaneous buys can never overspend the cash', async () => {
    const auth = await newUser();
    // Each costs ~NPR 30,120; five would need ~1,50,600 but only 1,00,000 exists -> at most 3 succeed
    const results = await Promise.all(Array.from({ length: 5 }, () => order(auth, { symbol: 'ECBL', type: 'BUY', quantity: 60 })));
    const ok = results.filter((r) => r.status === 201).length;
    assert.ok(ok <= 3, `${ok} buys succeeded`);
    const p = await Portfolio.findOne();
    assert.ok(p.cashBalance >= 0);
    assert.equal(await Transaction.countDocuments(), ok);
    assert.equal((await Holding.findOne()).quantity, ok * 60);
    assert.ok(Math.abs(p.cashBalance - (100000 - ok * buyCost(60, 500).total)) < 0.01);
  });

  test('simultaneous sells can never sell the same shares twice', async () => {
    const auth = await newUser();
    await order(auth, { symbol: 'ECBL', type: 'BUY', quantity: 30 });
    const results = await Promise.all(Array.from({ length: 4 }, () => order(auth, { symbol: 'ECBL', type: 'SELL', quantity: 20 })));
    const ok = results.filter((r) => r.status === 201).length;
    assert.equal(ok, 1); // only one sell of 20 fits into 30 shares
    assert.equal((await Holding.findOne()).quantity, 10);
  });
});

describe('Validation and privacy', () => {
  test('rejects invalid quantities, types and unknown or hidden (price-less) companies', async () => {
    const auth = await newUser();
    for (const quantity of [0, -5, 2.5, 'abc', 100001]) {
      assert.equal((await order(auth, { symbol: 'ECBL', type: 'BUY', quantity })).status, 400, `quantity ${quantity}`);
    }
    assert.equal((await order(auth, { symbol: 'ECBL', type: 'HOLD', quantity: 1 })).status, 400);
    assert.equal((await order(auth, { symbol: 'NOPE', type: 'BUY', quantity: 1 })).status, 404);
    const noPrice = await order(auth, { symbol: 'NABIL', type: 'BUY', quantity: 1 });
    assert.equal(noPrice.status, 404); // hidden: no price data
  });

  test('blocks NoSQL-injection style symbols', async () => {
    const auth = await newUser();
    assert.equal((await order(auth, { symbol: { $ne: null }, type: 'BUY', quantity: 1 })).status, 400);
  });

  test('users only see their own account and transactions', async () => {
    const alice = await newUser();
    const bob = await newUser();
    await order(alice, { symbol: 'ECBL', type: 'BUY', quantity: 10 });
    const bobAccount = (await request(app).get('/api/trading/account').set(bob)).body.account;
    assert.equal(bobAccount.cash, 100000);
    assert.equal(bobAccount.holdings.length, 0);
    const bobTx = (await request(app).get('/api/trading/transactions').set(bob)).body;
    assert.equal(bobTx.total, 0);
    // Bob cannot sell Alice's shares
    assert.equal((await order(bob, { symbol: 'ECBL', type: 'SELL', quantity: 1 })).status, 400);
  });
});

describe('Preview and history', () => {
  test('preview matches the real execution exactly and changes nothing', async () => {
    const auth = await newUser();
    const preview = (await request(app).post('/api/trading/preview').set(auth).send({ symbol: 'GLBS', type: 'BUY', quantity: 25 })).body.preview;
    assert.equal(preview.valid, true);
    assert.equal(await Transaction.countDocuments(), 0);
    const real = (await order(auth, { symbol: 'GLBS', type: 'BUY', quantity: 25 })).body;
    assert.equal(real.transaction.netAmount, preview.breakdown.total);
    assert.equal(real.account.cash, preview.cashAfter);

    const sellPreview = (await request(app).post('/api/trading/preview').set(auth).send({ symbol: 'GLBS', type: 'SELL', quantity: 25 })).body.preview;
    const sell = (await order(auth, { symbol: 'GLBS', type: 'SELL', quantity: 25 })).body;
    assert.equal(sell.transaction.netAmount, sellPreview.breakdown.total);
    assert.equal(sell.transaction.realizedPL, sellPreview.breakdown.realizedPL);
  });

  test('preview explains invalid orders', async () => {
    const auth = await newUser();
    const tooBig = (await request(app).post('/api/trading/preview').set(auth).send({ symbol: 'ECBL', type: 'BUY', quantity: 500 })).body.preview;
    assert.equal(tooBig.valid, false);
    assert.match(tooBig.errors[0], /at most 199 shares/);
    const noShares = (await request(app).post('/api/trading/preview').set(auth).send({ symbol: 'ECBL', type: 'SELL', quantity: 1 })).body.preview;
    assert.match(noShares.errors[0], /do not own any ECBL/);
  });

  test('transaction history is newest first, filterable and paginated', async () => {
    const auth = await newUser();
    await order(auth, { symbol: 'ECBL', type: 'BUY', quantity: 5 });
    await order(auth, { symbol: 'HHL', type: 'BUY', quantity: 5 });
    await order(auth, { symbol: 'ECBL', type: 'SELL', quantity: 2 });
    const all = (await request(app).get('/api/trading/transactions').set(auth)).body;
    assert.equal(all.total, 3);
    assert.equal(all.items[0].type, 'SELL');
    assert.equal(all.items[0].user, undefined); // internal ids not exposed
    const sells = (await request(app).get('/api/trading/transactions?type=SELL').set(auth)).body;
    assert.equal(sells.total, 1);
    const ecbl = (await request(app).get('/api/trading/transactions?symbol=ecbl').set(auth)).body;
    assert.equal(ecbl.total, 2);
    const page2 = (await request(app).get('/api/trading/transactions?limit=2&page=2').set(auth)).body;
    assert.equal(page2.items.length, 1);
    assert.equal(page2.pages, 2);
  });

  test('fee schedule is public', async () => {
    const res = await request(app).get('/api/trading/fees');
    assert.equal(res.status, 200);
    assert.equal(res.body.initialCapital, 100000);
    assert.equal(res.body.fees.brokerageSlabs[0].rate, 0.0036);
    assert.equal(res.body.fees.brokerageSlabs.at(-1).upTo, null);
  });
});


describe('Transaction history format (QA fix L4)', () => {
  test('each transaction has an "id"', async () => {
    const auth = await newUser();
    await order(auth, { symbol: 'ECBL', type: 'BUY', quantity: 1 });
    const res = await request(app).get('/api/trading/transactions').set(auth);
    assert.match(res.body.items[0].id, /^[a-f0-9]{24}$/);
  });
});

describe('Companies made inactive by an administrator (QA fix H2)', () => {
  const Company = require('../src/models/Company');
  const setActive = (isActive) => Company.updateOne({ symbol: 'KTCL' }, { isActive });

  test('a holder can still sell, but nobody can buy, and non-holders get 404', async () => {
    const holder = await newUser();
    const other = await newUser();
    assert.equal((await order(holder, { symbol: 'KTCL', type: 'BUY', quantity: 20 })).status, 201);
    await setActive(false);
    try {
      const quote = await request(app).get('/api/trading/quote/KTCL').set(holder);
      assert.equal(quote.status, 200);
      assert.equal(quote.body.quote.canBuy, false);
      assert.equal(quote.body.quote.maxBuyQuantity, 0);

      const buyPreview = await request(app).post('/api/trading/preview').set(holder).send({ symbol: 'KTCL', type: 'BUY', quantity: 1 });
      assert.equal(buyPreview.body.preview.valid, false);
      assert.match(buyPreview.body.preview.errors[0], /no longer available to buy/);

      const buy = await order(holder, { symbol: 'KTCL', type: 'BUY', quantity: 1 });
      assert.equal(buy.status, 400);

      const sell = await order(holder, { symbol: 'KTCL', type: 'SELL', quantity: 20 });
      assert.equal(sell.status, 201, JSON.stringify(sell.body));

      // Now that the holder sold everything, the inactive company is hidden from them too.
      assert.equal((await request(app).get('/api/trading/quote/KTCL').set(holder)).status, 404);
      assert.equal((await request(app).get('/api/trading/quote/KTCL').set(other)).status, 404);
      assert.equal((await order(other, { symbol: 'KTCL', type: 'SELL', quantity: 1 })).status, 404);
    } finally {
      await setActive(true);
    }
  });
});
