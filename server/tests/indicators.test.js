/*
 * Unit tests for technical indicators (white-box tests of the calculations).
 * Several cases reproduce the worked examples in the Technical Analysis lessons.
 */
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const { sma, ema, rsi, macd, bollinger } = require('../src/utils/indicators');

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not close to ${b}`);

describe('SMA', () => {
  test('matches the lesson example (410, then 416)', () => {
    const out = sma([400, 410, 405, 420, 415, 430], 5);
    assert.deepEqual(out.slice(0, 4), [null, null, null, null]); // warm-up
    assert.equal(out[4], 410);
    assert.equal(out[5], 416);
  });

  test('period 1 returns the prices themselves', () => {
    assert.deepEqual(sma([3, 4, 5], 1), [3, 4, 5]);
  });

  test('returns all nulls when there is not enough data', () => {
    assert.deepEqual(sma([1, 2], 5), [null, null]);
  });

  test('rejects invalid periods', () => {
    assert.throws(() => sma([1, 2, 3], 0));
    assert.throws(() => sma([1, 2, 3], 2.5));
  });
});

describe('EMA', () => {
  test('matches the lesson example (416.67)', () => {
    const out = ema([400, 410, 405, 420, 415, 430], 5);
    assert.equal(out[4], 410); // seeded with the SMA
    close(out[5], 416.6666667);
  });

  test('a constant series has a constant EMA', () => {
    const out = ema(new Array(30).fill(250), 10);
    assert.ok(out.slice(9).every((v) => v === 250));
  });

  test('reacts faster than the SMA to a jump', () => {
    const prices = [...new Array(20).fill(100), 150];
    assert.ok(ema(prices, 10)[20] > sma(prices, 10)[20]);
  });

  test('handles leading nulls (used for the MACD signal line)', () => {
    const out = ema([null, null, 1, 2, 3, 4], 2);
    assert.deepEqual(out.slice(0, 3), [null, null, null]);
    assert.equal(out[3], 1.5);
  });
});

describe('RSI', () => {
  test('matches the lesson formula: average gain 6, average loss 3 gives 66.67', () => {
    // 14 changes: 7 gains of 12 (= 84) and 7 losses of 6 (= 42)
    const prices = [500];
    for (let i = 0; i < 14; i += 1) prices.push(prices[prices.length - 1] + (i % 2 === 0 ? 12 : -6));
    const out = rsi(prices, 14);
    assert.equal(out[13], null);
    close(out[14], 66.6666667);
  });

  test('only rising prices give 100 and only falling prices give 0', () => {
    const up = Array.from({ length: 20 }, (_, i) => 100 + i);
    const down = Array.from({ length: 20 }, (_, i) => 100 - i);
    assert.equal(rsi(up, 14)[19], 100);
    assert.equal(rsi(down, 14)[19], 0);
  });

  test('flat prices give a neutral 50', () => {
    assert.equal(rsi(new Array(20).fill(300), 14)[19], 50);
  });

  test('always stays between 0 and 100', () => {
    const prices = Array.from({ length: 200 }, (_, i) => 300 + 40 * Math.sin(i / 5) + (i % 7));
    assert.ok(rsi(prices, 14).filter((v) => v !== null).every((v) => v >= 0 && v <= 100));
  });
});

describe('MACD', () => {
  test('MACD = EMA(12) − EMA(26), histogram = MACD − signal', () => {
    const prices = Array.from({ length: 80 }, (_, i) => 200 + i * 1.5 + 10 * Math.sin(i / 4));
    const { macd: line, signal, histogram } = macd(prices);
    const e12 = ema(prices, 12);
    const e26 = ema(prices, 26);
    assert.equal(line[24], null); // slow EMA not ready yet
    close(line[25], e12[25] - e26[25]);
    assert.equal(signal[32], null); // signal needs 9 MACD values (index 25..33)
    assert.ok(signal[33] !== null);
    close(histogram[60], line[60] - signal[60]);
  });

  test('is positive in a steady uptrend', () => {
    const prices = Array.from({ length: 60 }, (_, i) => 100 + i * 2);
    assert.ok(macd(prices).macd[59] > 0);
  });

  test('rejects fast >= slow', () => {
    assert.throws(() => macd([1, 2, 3], 26, 12));
  });
});

describe('Bollinger Bands', () => {
  test('middle is the SMA and bands are ±2 standard deviations', () => {
    // Values chosen so the population standard deviation is exactly 2
    const prices = [2, 4, 4, 4, 5, 5, 7, 9];
    const { middle, upper, lower } = bollinger(prices, 8, 2);
    assert.equal(middle[7], 5);
    assert.equal(upper[7], 9);
    assert.equal(lower[7], 1);
  });

  test('reproduces the lesson bands: SMA 500, SD 15 -> 470–530, bandwidth 12%', () => {
    // 10 closes at 485 and 10 at 515: mean 500, population standard deviation exactly 15
    const prices = [...new Array(10).fill(485), ...new Array(10).fill(515)];
    const { middle, upper, lower, bandwidth, percentB } = bollinger(prices, 20, 2);
    assert.equal(middle[19], 500);
    close(upper[19], 530);
    close(lower[19], 470);
    close(bandwidth[19], 0.12);
    close(percentB[19], (515 - 470) / 60); // last close 515 -> %B 0.75
  });

  test('flat prices give zero-width bands and %B of 0.5', () => {
    const { upper, lower, percentB } = bollinger(new Array(25).fill(400), 20, 2);
    assert.equal(upper[24], 400);
    assert.equal(lower[24], 400);
    assert.equal(percentB[24], 0.5);
  });

  test('upper >= middle >= lower everywhere', () => {
    const prices = Array.from({ length: 100 }, (_, i) => 500 + 30 * Math.sin(i / 6));
    const { middle, upper, lower } = bollinger(prices, 20, 2);
    for (let i = 19; i < 100; i += 1) assert.ok(upper[i] >= middle[i] && middle[i] >= lower[i]);
  });
});
