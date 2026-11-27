/*
 * Technical indicators — pure functions (no database), easy to unit-test.
 *
 * Every function takes an array of closing prices (oldest first) and returns an
 * array of the SAME length. Positions where there is not yet enough data
 * (the "warm-up" period) are null.
 *
 * Definitions follow the standard formulas taught in the Technical Analysis lessons:
 *   SMA  = average of the last n closes
 *   EMA  = close × k + previous EMA × (1 − k),  k = 2 ÷ (n + 1), started from the SMA of the first n closes
 *   RSI  = 100 − 100 ÷ (1 + RS), RS = average gain ÷ average loss, Wilder's smoothing
 *   MACD = EMA(fast) − EMA(slow); signal = EMA(signal) of MACD; histogram = MACD − signal
 *   Bollinger Bands = SMA(n) ± k × standard deviation (population) of the last n closes
 */

const round = (n, d = 4) => (n === null || !Number.isFinite(n) ? null : Math.round(n * 10 ** d) / 10 ** d);

function assertPeriod(period, name = 'period') {
  if (!Number.isInteger(period) || period < 1) throw new Error(`${name} must be a positive whole number`);
}

/** Simple Moving Average. */
function sma(values, period) {
  assertPeriod(period);
  const out = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i += 1) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

/**
 * Exponential Moving Average.
 * Works on arrays that may start with nulls (used by the MACD signal line):
 * the EMA starts once `period` real values are available.
 */
function ema(values, period) {
  assertPeriod(period);
  const out = new Array(values.length).fill(null);
  const k = 2 / (period + 1);
  const start = values.findIndex((v) => v !== null && v !== undefined);
  if (start === -1 || values.length - start < period) return out;

  // Seed with the simple average of the first `period` values.
  let seed = 0;
  for (let i = start; i < start + period; i += 1) seed += values[i];
  let prev = seed / period;
  out[start + period - 1] = prev;

  for (let i = start + period; i < values.length; i += 1) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

/** Relative Strength Index (Wilder). First value appears at index `period`. */
function rsi(values, period = 14) {
  assertPeriod(period);
  const out = new Array(values.length).fill(null);
  if (values.length <= period) return out;

  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i += 1) {
    const change = values[i] - values[i - 1];
    if (change > 0) gain += change;
    else loss -= change;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;

  const toRsi = () => {
    if (avgLoss === 0) return avgGain === 0 ? 50 : 100; // no losses at all
    return 100 - 100 / (1 + avgGain / avgLoss);
  };
  out[period] = toRsi();

  for (let i = period + 1; i < values.length; i += 1) {
    const change = values[i] - values[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(change, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-change, 0)) / period;
    out[i] = toRsi();
  }
  return out;
}

/** MACD with signal line and histogram. */
function macd(values, fast = 12, slow = 26, signalPeriod = 9) {
  assertPeriod(fast, 'fast');
  assertPeriod(slow, 'slow');
  assertPeriod(signalPeriod, 'signal');
  if (fast >= slow) throw new Error('The fast period must be smaller than the slow period');

  const fastEma = ema(values, fast);
  const slowEma = ema(values, slow);
  const line = values.map((_, i) => (fastEma[i] === null || slowEma[i] === null ? null : fastEma[i] - slowEma[i]));
  const signal = ema(line, signalPeriod);
  const histogram = line.map((v, i) => (v === null || signal[i] === null ? null : v - signal[i]));
  return { macd: line, signal, histogram };
}

/** Bollinger Bands (population standard deviation, as defined by John Bollinger). */
function bollinger(values, period = 20, multiplier = 2) {
  assertPeriod(period);
  if (!(multiplier > 0)) throw new Error('multiplier must be greater than 0');
  const middle = sma(values, period);
  const upper = new Array(values.length).fill(null);
  const lower = new Array(values.length).fill(null);
  const percentB = new Array(values.length).fill(null);
  const bandwidth = new Array(values.length).fill(null);

  for (let i = period - 1; i < values.length; i += 1) {
    const mean = middle[i];
    let squares = 0;
    for (let j = i - period + 1; j <= i; j += 1) squares += (values[j] - mean) ** 2;
    const sd = Math.sqrt(squares / period);
    upper[i] = mean + multiplier * sd;
    lower[i] = mean - multiplier * sd;
    percentB[i] = upper[i] === lower[i] ? 0.5 : (values[i] - lower[i]) / (upper[i] - lower[i]);
    bandwidth[i] = mean === 0 ? null : (upper[i] - lower[i]) / mean;
  }
  return { middle, upper, lower, percentB, bandwidth };
}

module.exports = { sma, ema, rsi, macd, bollinger, round };
