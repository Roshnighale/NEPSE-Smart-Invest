/*
 * Builds a technical-analysis report for one company:
 * indicator series for charts + latest values + plain-language, EDUCATIONAL
 * descriptions of what the indicators currently show (never buy/sell advice).
 */
const { sma, ema, rsi, macd, bollinger } = require('../utils/indicators');

const r2 = (n) => (n === null || n === undefined || !Number.isFinite(n) ? null : Math.round(n * 100) / 100);
const r3 = (n) => (n === null || n === undefined || !Number.isFinite(n) ? null : Math.round(n * 1000) / 1000);
const last = (arr) => arr[arr.length - 1];
const pctDiff = (a, b) => ((a - b) / b) * 100;

/** Index of the first price inside the chosen range (measured back from the last stored day). */
function rangeStartIndex(dates, months) {
  if (!months) return 0;
  const from = new Date(last(dates));
  from.setUTCMonth(from.getUTCMonth() - months);
  const idx = dates.findIndex((d) => d > from);
  return idx === -1 ? 0 : idx;
}

function describeSignals({ closes, smaArr, emaArr, rsiArr, macdRes, bb, settings }) {
  const price = last(closes);
  const signals = [];
  const notEnough = (indicator, days) => ({ indicator, tone: 'neutral', title: 'Not enough data', text: `This indicator needs at least ${days} trading days of history.` });

  // Moving averages
  const s = last(smaArr);
  if (s === null) signals.push(notEnough(`SMA(${settings.smaPeriod})`, settings.smaPeriod));
  else {
    const diff = pctDiff(price, s);
    const rising = smaArr.length > 5 && smaArr[smaArr.length - 6] !== null && s > smaArr[smaArr.length - 6];
    signals.push({
      indicator: `SMA(${settings.smaPeriod})`,
      tone: diff > 0 && rising ? 'positive' : diff < 0 && !rising ? 'negative' : 'neutral',
      title: `Price is ${Math.abs(diff).toFixed(1)}% ${diff >= 0 ? 'above' : 'below'} the ${settings.smaPeriod}-day SMA`,
      text: `The ${settings.smaPeriod}-day average is ${rising ? 'rising' : 'falling or flat'}. ${
        diff > 0 && rising ? 'Price above a rising average is usually read as an uptrend.' : diff < 0 && !rising ? 'Price below a falling average is usually read as a downtrend.' : 'Mixed picture: price and the average point in different directions.'
      }`,
    });
  }

  const e = last(emaArr);
  if (e !== null && s !== null) {
    signals.push({
      indicator: `EMA(${settings.emaPeriod}) vs SMA(${settings.smaPeriod})`,
      tone: 'neutral',
      title: `EMA is ${e >= s ? 'above' : 'below'} the SMA`,
      text: `Because the EMA weights recent prices more, ${e >= s ? 'recent prices have been stronger than the older part of the period.' : 'recent prices have been weaker than the older part of the period.'}`,
    });
  }

  // RSI
  const rv = last(rsiArr);
  if (rv === null) signals.push(notEnough(`RSI(${settings.rsiPeriod})`, settings.rsiPeriod + 1));
  else {
    let tone = 'neutral';
    let title = `RSI is ${rv.toFixed(1)} — neutral zone`;
    let text = rv >= 50 ? 'Gains have been somewhat stronger than losses recently.' : 'Losses have been somewhat stronger than gains recently.';
    if (rv >= 70) {
      tone = 'negative';
      title = `RSI is ${rv.toFixed(1)} — overbought zone (above 70)`;
      text = 'Prices have risen quickly. This warns that the move is stretched; it is not by itself a reason to sell, especially in a strong uptrend.';
    } else if (rv <= 30) {
      tone = 'positive';
      title = `RSI is ${rv.toFixed(1)} — oversold zone (below 30)`;
      text = 'Prices have fallen quickly. A bounce is possible, but in a strong downtrend RSI can stay low for a long time.';
    }
    signals.push({ indicator: `RSI(${settings.rsiPeriod})`, tone, title, text });
  }

  // MACD
  const m = last(macdRes.macd);
  const sig = last(macdRes.signal);
  const hist = macdRes.histogram;
  if (m === null || sig === null) signals.push(notEnough('MACD', settings.macdSlow + settings.macdSignal - 1));
  else {
    const h0 = last(hist);
    const h3 = hist[hist.length - 4];
    const strengthening = h3 !== null && Math.abs(h0) > Math.abs(h3);
    // Did a crossover happen in the last 5 days?
    let crossDaysAgo = null;
    for (let i = hist.length - 1; i > hist.length - 6 && i > 0; i -= 1) {
      if (hist[i] !== null && hist[i - 1] !== null && Math.sign(hist[i]) !== Math.sign(hist[i - 1])) {
        crossDaysAgo = hist.length - 1 - i;
        break;
      }
    }
    signals.push({
      indicator: `MACD(${settings.macdFast},${settings.macdSlow},${settings.macdSignal})`,
      tone: m > sig ? 'positive' : 'negative',
      title: `MACD is ${m > sig ? 'above' : 'below'} its signal line${crossDaysAgo !== null ? ` (crossed ${crossDaysAgo === 0 ? 'today' : `${crossDaysAgo} day${crossDaysAgo === 1 ? '' : 's'} ago`})` : ''}`,
      text: `${m > sig ? 'Upward' : 'Downward'} momentum is ${strengthening ? 'strengthening' : 'fading'} (histogram ${strengthening ? 'growing' : 'shrinking'}). MACD is ${m >= 0 ? 'above' : 'below'} zero, so the ${settings.macdFast}-day EMA is ${m >= 0 ? 'above' : 'below'} the ${settings.macdSlow}-day EMA.`,
    });
  }

  // Bollinger Bands
  const pb = last(bb.percentB);
  if (pb === null) signals.push(notEnough(`Bollinger(${settings.bbPeriod})`, settings.bbPeriod));
  else {
    const recentBw = bb.bandwidth.slice(-120).filter((v) => v !== null).sort((a, b) => a - b);
    const bw = last(bb.bandwidth);
    const squeeze = recentBw.length >= 40 && bw <= recentBw[Math.floor(recentBw.length * 0.2)];
    let title = `Price is inside the bands (%B ${pb.toFixed(2)})`;
    if (pb > 1) title = `Price closed above the upper band (%B ${pb.toFixed(2)})`;
    else if (pb < 0) title = `Price closed below the lower band (%B ${pb.toFixed(2)})`;
    else if (pb >= 0.8) title = `Price is near the upper band (%B ${pb.toFixed(2)})`;
    else if (pb <= 0.2) title = `Price is near the lower band (%B ${pb.toFixed(2)})`;
    signals.push({
      indicator: `Bollinger Bands(${settings.bbPeriod}, ${settings.bbStdDev})`,
      tone: 'neutral',
      title,
      text: `Band width is ${(bw * 100).toFixed(1)}% of the price${
        squeeze ? ' — among the narrowest of the last six months (a “squeeze”): volatility is low and a larger move often follows, direction unknown.' : '.'
      }`,
    });
  }

  return signals;
}

/** Long-term trend check: 50-day vs 200-day SMA, and any recent cross. */
function longTermTrend(closes, dates) {
  if (closes.length < 200) return { available: false, needed: 200, have: closes.length };
  const s50 = sma(closes, 50);
  const s200 = sma(closes, 200);
  let cross = null;
  for (let i = closes.length - 1; i > closes.length - 21; i -= 1) {
    const now = s50[i] - s200[i];
    const before = s50[i - 1] - s200[i - 1];
    if (Math.sign(now) !== Math.sign(before)) {
      cross = { type: now > 0 ? 'golden' : 'death', date: dates[i] };
      break;
    }
  }
  return { available: true, sma50: r2(last(s50)), sma200: r2(last(s200)), above: last(s50) > last(s200), recentCross: cross };
}

/**
 * @param rows  price rows sorted oldest -> newest ({ date, close })
 * @param settings  indicator periods
 * @param months  chart range in months (null = all)
 */
function buildTechnicalReport(rows, settings, months) {
  const dates = rows.map((r) => r.date);
  const closes = rows.map((r) => r.close);

  const smaArr = sma(closes, settings.smaPeriod);
  const emaArr = ema(closes, settings.emaPeriod);
  const rsiArr = rsi(closes, settings.rsiPeriod);
  const macdRes = macd(closes, settings.macdFast, settings.macdSlow, settings.macdSignal);
  const bb = bollinger(closes, settings.bbPeriod, settings.bbStdDev);

  const start = rangeStartIndex(dates, months);
  const cut = (arr, fn = r2) => arr.slice(start).map(fn);

  return {
    tradingDaysUsed: closes.length,
    series: {
      dates: dates.slice(start),
      close: cut(closes),
      sma: cut(smaArr),
      ema: cut(emaArr),
      rsi: cut(rsiArr),
      macd: cut(macdRes.macd, r3),
      signal: cut(macdRes.signal, r3),
      histogram: cut(macdRes.histogram, r3),
      bbUpper: cut(bb.upper),
      bbMiddle: cut(bb.middle),
      bbLower: cut(bb.lower),
    },
    latest: {
      date: last(dates),
      close: last(closes),
      sma: r2(last(smaArr)),
      ema: r2(last(emaArr)),
      rsi: r2(last(rsiArr)),
      macd: r3(last(macdRes.macd)),
      signal: r3(last(macdRes.signal)),
      histogram: r3(last(macdRes.histogram)),
      bbUpper: r2(last(bb.upper)),
      bbMiddle: r2(last(bb.middle)),
      bbLower: r2(last(bb.lower)),
      percentB: r3(last(bb.percentB)),
      bandwidthPct: last(bb.bandwidth) === null ? null : r2(last(bb.bandwidth) * 100),
    },
    signals: describeSignals({ closes, smaArr, emaArr, rsiArr, macdRes, bb, settings }),
    longTerm: longTermTrend(closes, dates),
  };
}

module.exports = { buildTechnicalReport, describeSignals, longTermTrend, rangeStartIndex };
