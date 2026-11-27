/*
 * Category 3 — Technical Analysis (8 lessons).
 * Formulas follow the standard definitions (Wilder's RSI, 12-26-9 MACD,
 * 20-period / 2-standard-deviation Bollinger Bands). Every worked example was
 * calculated by hand; prices are illustrative.
 */
const { h, p, list, olist, steps, table, example, tip, warning, formula } = require('../blocks');

module.exports = [
  // ------------------------------------------------------------------ 1
  {
    order: 1,
    slug: 'introduction-to-technical-analysis',
    title: 'Introduction to Technical Analysis',
    estimatedMinutes: 7,
    summary:
      'What technical analysis is, the ideas it is built on, the main chart types, trends, volume and timeframes — and its limits.',
    blocks: [
      h('What is technical analysis?'),
      p(
        '**Technical analysis** studies past **price** and **volume** data to understand how a share has been behaving and to judge what might happen next. Instead of asking “Is this a good company?” (fundamental analysis), it asks “What are buyers and sellers doing right now?”',
      ),
      h('The three main ideas'),
      olist([
        '**Price reflects available information.** News, results and expectations show up in the price through buying and selling.',
        '**Prices move in trends.** Once a trend starts, it tends to continue for a while rather than changing direction randomly.',
        '**Patterns repeat.** Human emotions such as fear and greed behave in similar ways over time, so similar chart patterns appear again and again.',
      ]),
      h('Chart types'),
      table(
        ['Chart', 'What it shows', 'Best for'],
        [
          ['Line chart', 'Closing prices joined by a line', 'Seeing the overall direction quickly'],
          ['Bar chart (OHLC)', 'Open, high, low and close for each period', 'Detailed price ranges'],
          ['Candlestick chart', 'Open, high, low and close as coloured “candles”', 'Seeing buyer/seller strength at a glance'],
        ],
      ),
      h('Trends'),
      list([
        '**Uptrend** — a series of higher highs and higher lows. Buyers are in control.',
        '**Downtrend** — a series of lower highs and lower lows. Sellers are in control.',
        '**Sideways (range)** — prices move between a floor and a ceiling without a clear direction.',
      ]),
      tip('A popular saying is “the trend is your friend”: beginners usually do better trading in the direction of the main trend rather than against it.'),
      h('Volume'),
      p(
        '**Volume** is the number of shares traded in a period. It shows how strong a move is. A price rise on high volume means many participants agree with it; a rise on very low volume is less convincing.',
      ),
      h('Timeframes'),
      p(
        'You can look at the same share on daily, weekly or monthly charts. Short-term traders focus on daily charts; long-term investors often use weekly charts to avoid noise. NEPSE usually trades five days a week, so roughly 20–22 trading days make a month and about 240 make a year.',
      ),
      h('Limits of technical analysis'),
      list([
        'Indicators describe the past; they do **not** predict the future with certainty.',
        'Signals can be false, especially in thinly traded shares where a few orders move the price.',
        'Sudden news (policy changes, results, political events) can break any pattern.',
      ]),
      warning('Use technical analysis as one input, combined with fundamental analysis and risk management — never as a guarantee. The indicators on this platform use stored historical data for learning only.'),
    ],
    keyTerms: [
      { term: 'Technical analysis', definition: 'Studying past price and volume to understand market behaviour.' },
      { term: 'Trend', definition: 'The general direction of prices: up, down or sideways.' },
      { term: 'Volume', definition: 'Number of shares traded in a period.' },
      { term: 'OHLC', definition: 'Open, High, Low, Close — the four key prices of a trading period.' },
    ],
    keyTakeaways: [
      'Technical analysis studies price and volume, not company finances.',
      'It assumes prices reflect information, move in trends and repeat patterns.',
      'Volume confirms the strength of price moves.',
      'Indicators are tools, not predictions; always manage risk.',
    ],
    related: ['candlestick-charts', 'support-and-resistance', 'moving-average'],
  },

  // ------------------------------------------------------------------ 2
  {
    order: 2,
    slug: 'candlestick-charts',
    title: 'Candlestick Charts',
    estimatedMinutes: 8,
    summary:
      'Learn to read a candlestick — body, wicks, bullish and bearish candles — and recognise common patterns such as doji, hammer and engulfing.',
    blocks: [
      h('Anatomy of a candlestick'),
      p('Each candlestick shows four prices for one period (for example one trading day):'),
      table(
        ['Part', 'Meaning'],
        [
          ['Body', 'The range between the opening and closing price'],
          ['Upper wick (shadow)', 'From the top of the body up to the highest price'],
          ['Lower wick (shadow)', 'From the bottom of the body down to the lowest price'],
          ['Green / hollow body', 'Bullish — the close was higher than the open'],
          ['Red / filled body', 'Bearish — the close was lower than the open'],
        ],
      ),
      example(
        'Reading one candle',
        'A share opens at NPR 400, rises to 425, falls to 395 and closes at 420. Because the close (420) is above the open (400), it is a **green (bullish)** candle. Body = 420 − 400 = 20. Upper wick = 425 − 420 = 5. Lower wick = 400 − 395 = 5. Buyers were in control for most of the day.',
      ),
      h('What the shape tells you'),
      list([
        'A **long body** shows strong buying (green) or strong selling (red).',
        'A **small body** shows indecision — buyers and sellers were balanced.',
        'A **long upper wick** means prices went up but sellers pushed them back down.',
        'A **long lower wick** means prices fell but buyers pushed them back up.',
      ]),
      h('Common single-candle patterns'),
      table(
        ['Pattern', 'Looks like', 'Possible meaning'],
        [
          ['Doji', 'Open and close almost equal; tiny body', 'Indecision; a trend may be losing strength'],
          ['Hammer', 'Small body at the top, lower wick at least twice the body, after a downtrend', 'Possible bullish reversal'],
          ['Shooting star', 'Small body at the bottom, long upper wick, after an uptrend', 'Possible bearish reversal'],
          ['Marubozu', 'Long body with little or no wicks', 'Strong conviction in that direction'],
        ],
      ),
      h('Two-candle patterns'),
      table(
        ['Pattern', 'Description', 'Possible meaning'],
        [
          ['Bullish engulfing', 'A small red candle followed by a larger green candle whose body covers it completely', 'Buyers taking over after a fall'],
          ['Bearish engulfing', 'A small green candle followed by a larger red candle whose body covers it completely', 'Sellers taking over after a rise'],
        ],
      ),
      tip('A pattern is more meaningful when it appears at an important level (such as support or resistance) and is confirmed by higher volume and the next day’s candle.'),
      warning('Candlestick patterns are hints, not certainties. On NEPSE, daily price limits and low-volume shares can create odd-looking candles that mean very little.'),
    ],
    keyTerms: [
      { term: 'Candlestick', definition: 'A chart symbol showing open, high, low and close for one period.' },
      { term: 'Body', definition: 'The part of a candle between the open and close.' },
      { term: 'Wick (shadow)', definition: 'Thin lines showing the high and low beyond the body.' },
      { term: 'Doji', definition: 'A candle with almost the same open and close, showing indecision.' },
      { term: 'Engulfing pattern', definition: 'A candle whose body fully covers the previous candle’s body, suggesting a possible reversal.' },
    ],
    keyTakeaways: [
      'Each candle shows open, high, low and close.',
      'Green candles close above the open; red candles close below it.',
      'Body size and wick length reveal the balance between buyers and sellers.',
      'Patterns like hammer and engulfing need confirmation from volume and context.',
    ],
    related: ['introduction-to-technical-analysis', 'support-and-resistance', 'rsi'],
  },

  // ------------------------------------------------------------------ 3
  {
    order: 3,
    slug: 'support-and-resistance',
    title: 'Support and Resistance',
    estimatedMinutes: 7,
    summary:
      'Identify price levels where buying (support) or selling (resistance) tends to appear, understand breakouts and how old resistance can become new support.',
    blocks: [
      h('What are support and resistance?'),
      list([
        '**Support** is a price level where a falling share tends to stop and bounce, because buyers step in.',
        '**Resistance** is a price level where a rising share tends to stop and turn down, because sellers step in.',
      ]),
      p(
        'These levels exist because people remember prices. Investors who missed buying at NPR 300 last time may buy when it returns there; investors who bought at NPR 400 and saw losses may sell when the price comes back to 400 to “get their money back”.',
      ),
      example(
        'Spotting support',
        'Over three months, the price of a fictional microfinance share falls to around NPR 300 three times — on each occasion it bounces back to 340–350. NPR 300 is acting as **support**. Each time it rises to about NPR 360 it is sold off, so 360 is acting as **resistance**. The share is trading in a **range** between 300 and 360.',
      ),
      h('How to find these levels'),
      steps([
        'Look for previous **highs and lows** where the price turned several times.',
        'Check **round numbers** such as NPR 500 or 1,000 — people often place orders there.',
        'Notice levels where **volume** was very high; many shares changed hands at that price.',
        'Treat levels as **zones** (for example 295–305), not exact prices.',
      ]),
      h('Breakouts'),
      p(
        'A **breakout** happens when the price moves decisively through support or resistance. A breakout above resistance on high volume suggests a new uptrend may be starting; a breakdown below support suggests further falls.',
      ),
      tip('A breakout is more trustworthy when it closes beyond the level (not just touches it during the day) and is accompanied by clearly higher volume.'),
      h('Role reversal'),
      p(
        'After a breakout, **old resistance often becomes new support**, and old support often becomes new resistance. In the example above, if the share breaks above 360 and later falls back, buyers may defend 360 as the new floor.',
      ),
      h('Using levels in practice'),
      table(
        ['Situation', 'How traders often use it'],
        [
          ['Price near strong support', 'Consider buying, with a stop-loss slightly below support'],
          ['Price near strong resistance', 'Consider taking profit or waiting for a breakout'],
          ['Breakout with high volume', 'Possible entry in the direction of the breakout'],
          ['Breakdown below support', 'Exit or avoid buying until a new base forms'],
        ],
      ),
      warning('False breakouts are common, especially in low-volume shares. Always decide in advance where you would exit if you are wrong.'),
    ],
    keyTerms: [
      { term: 'Support', definition: 'A price level where buying interest tends to stop a fall.' },
      { term: 'Resistance', definition: 'A price level where selling pressure tends to stop a rise.' },
      { term: 'Breakout', definition: 'A decisive move through support or resistance.' },
      { term: 'Stop-loss', definition: 'A pre-set price at which you exit to limit a loss.' },
    ],
    keyTakeaways: [
      'Support is a floor where buyers appear; resistance is a ceiling where sellers appear.',
      'Find levels from previous turning points, round numbers and high-volume areas.',
      'Breakouts on high volume are more reliable.',
      'Old resistance often becomes new support after a breakout, and vice versa.',
    ],
    related: ['candlestick-charts', 'moving-average', 'capital-management'],
  },

  // ------------------------------------------------------------------ 4
  {
    order: 4,
    slug: 'moving-average',
    title: 'Moving Average (MA)',
    estimatedMinutes: 8,
    summary:
      'How the Simple Moving Average is calculated, how it smooths price noise to show the trend, and how crossovers such as the golden cross are used.',
    blocks: [
      h('What is a moving average?'),
      p(
        'Daily prices jump up and down. A **moving average (MA)** smooths these jumps by averaging the closing prices of the last *n* days. Each new day, the oldest price drops out and the newest price is added — the average “moves” forward.',
      ),
      p('The most basic type is the **Simple Moving Average (SMA)**, where every day counts equally.'),
      formula('Simple Moving Average', 'SMA(n) = (P₁ + P₂ + … + Pₙ) ÷ n', 'P = closing price of each of the last n trading days'),
      h('Worked example'),
      example(
        'A 5-day SMA',
        'Closing prices for five days: 400, 410, 405, 420, 415.\nSMA(5) = (400 + 410 + 405 + 420 + 415) ÷ 5 = 2,050 ÷ 5 = **410**.\n\nNext day the share closes at 430. The oldest price (400) drops out:\nSMA(5) = (410 + 405 + 420 + 415 + 430) ÷ 5 = 2,080 ÷ 5 = **416**.',
      ),
      h('Common periods'),
      table(
        ['Period', 'Represents (NEPSE ≈ 5 trading days/week)', 'Used for'],
        [
          ['20-day', 'About one month', 'Short-term trend'],
          ['50-day', 'About two and a half months', 'Medium-term trend'],
          ['200-day', 'About ten months', 'Long-term trend'],
        ],
      ),
      h('How to read it'),
      list([
        'Price **above** a rising MA → uptrend.',
        'Price **below** a falling MA → downtrend.',
        'A longer MA is smoother but reacts more slowly; a shorter MA reacts quickly but gives more false signals.',
        'MAs can act as **dynamic support or resistance** — prices often bounce off a rising 50-day MA in an uptrend.',
      ]),
      h('Crossovers'),
      table(
        ['Signal', 'What happens', 'Interpretation'],
        [
          ['Golden cross', 'Short MA (e.g. 50-day) crosses **above** long MA (e.g. 200-day)', 'Possible start of a long-term uptrend'],
          ['Death cross', 'Short MA crosses **below** long MA', 'Possible start of a long-term downtrend'],
          ['Price crossover', 'Price crosses above/below a single MA', 'Short-term change in momentum'],
        ],
      ),
      tip('Moving averages are **lagging** indicators — they confirm a trend after it has started. They work best in trending markets and give many false signals in sideways markets.'),
      p('You will be able to plot MAs on historical NEPSE data in the Technical Analysis tool of this platform.'),
    ],
    keyTerms: [
      { term: 'Moving average', definition: 'The average of the last n closing prices, recalculated each day.' },
      { term: 'SMA', definition: 'Simple Moving Average — every price in the period has equal weight.' },
      { term: 'Golden cross', definition: 'A short-term MA crossing above a long-term MA; a bullish signal.' },
      { term: 'Death cross', definition: 'A short-term MA crossing below a long-term MA; a bearish signal.' },
      { term: 'Lagging indicator', definition: 'An indicator that confirms a move after it has started.' },
    ],
    keyTakeaways: [
      'An SMA averages the last n closing prices to smooth out noise.',
      'Price above a rising MA suggests an uptrend; below a falling MA suggests a downtrend.',
      'Golden and death crosses compare a short and a long MA.',
      'MAs lag the price and work best in trending markets.',
    ],
    related: ['exponential-moving-average', 'macd', 'bollinger-bands'],
  },

  // ------------------------------------------------------------------ 5
  {
    order: 5,
    slug: 'exponential-moving-average',
    title: 'Exponential Moving Average (EMA)',
    estimatedMinutes: 7,
    summary:
      'Understand how the EMA gives more weight to recent prices, how its multiplier is calculated, and when to prefer it over the SMA.',
    blocks: [
      h('Why another moving average?'),
      p(
        'The SMA treats a price from 20 days ago the same as yesterday’s price. The **Exponential Moving Average (EMA)** gives **more weight to recent prices**, so it reacts faster when the trend changes.',
      ),
      h('How the EMA is calculated'),
      formula('Smoothing multiplier', 'k = 2 ÷ (n + 1)', 'n = number of periods; e.g. for a 10-day EMA, k = 2 ÷ 11 ≈ 0.1818'),
      formula('EMA', 'EMA today = (Close today × k) + (EMA yesterday × (1 − k))', 'The first EMA value is usually started with the SMA of the first n days.'),
      h('Worked example'),
      example(
        'A 5-day EMA',
        'For a 5-day EMA, k = 2 ÷ (5 + 1) = 0.3333.\nUsing the previous lesson’s data, the starting value is the 5-day SMA = 410.\nThe next day closes at 430:\nEMA = 430 × 0.3333 + 410 × 0.6667 = 143.33 + 273.33 = **416.67**.\n\nThe SMA for the same day was 416. The EMA moved further towards the new price because recent prices have more weight.',
      ),
      h('SMA versus EMA'),
      table(
        ['Feature', 'SMA', 'EMA'],
        [
          ['Weighting', 'Equal for all days', 'More weight on recent days'],
          ['Reaction to new prices', 'Slower', 'Faster'],
          ['False signals', 'Fewer', 'More'],
          ['Common uses', 'Long-term trend (50/200-day)', 'Short-term trading, MACD (12/26-day)'],
        ],
      ),
      tip('Many traders use a short EMA (for example 12-day) with a longer EMA (26-day). The difference between them forms the MACD indicator, covered later in this category.'),
      warning('Faster is not always better. In choppy, sideways markets the EMA can whip back and forth, producing signals that quickly reverse.'),
    ],
    keyTerms: [
      { term: 'EMA', definition: 'Exponential Moving Average — a moving average that weights recent prices more.' },
      { term: 'Smoothing multiplier', definition: 'k = 2 ÷ (n + 1); the weight given to the newest price in an EMA.' },
    ],
    keyTakeaways: [
      'The EMA gives more weight to recent prices than the SMA.',
      'Multiplier k = 2 ÷ (n + 1); EMA = Close × k + previous EMA × (1 − k).',
      'EMAs react faster to change but produce more false signals.',
      'EMAs are the building blocks of the MACD indicator.',
    ],
    related: ['moving-average', 'macd', 'rsi'],
  },

  // ------------------------------------------------------------------ 6
  {
    order: 6,
    slug: 'rsi',
    title: 'Relative Strength Index (RSI)',
    estimatedMinutes: 8,
    summary:
      'Learn how the 14-day RSI measures momentum on a 0–100 scale, how it is calculated, and how overbought, oversold and divergence signals are read.',
    blocks: [
      h('What is RSI?'),
      p(
        'The **Relative Strength Index (RSI)**, created by J. Welles Wilder, is a **momentum** indicator. It compares the size of recent gains with recent losses and shows the result on a scale from **0 to 100**. The standard period is **14 days**.',
      ),
      h('How RSI is calculated'),
      steps([
        'For each day, calculate the change from the previous close. A rise is a **gain**; a fall is a **loss** (recorded as a positive number).',
        'Average gain = average of the gains over the last 14 days. Average loss = average of the losses over the last 14 days. Days without a gain count as 0 in the gain average, and vice versa.',
        'Relative Strength (RS) = Average gain ÷ Average loss.',
        'RSI = 100 − 100 ÷ (1 + RS).',
        'After the first value, Wilder’s smoothing is used: new average = (previous average × 13 + today’s gain or loss) ÷ 14.',
      ]),
      formula('RSI', 'RSI = 100 − 100 ÷ (1 + RS),  where RS = Average gain ÷ Average loss'),
      example(
        'Calculating RSI',
        'Over the last 14 days a share’s gains add up to NPR 84 and its losses add up to NPR 42.\nAverage gain = 84 ÷ 14 = 6. Average loss = 42 ÷ 14 = 3.\nRS = 6 ÷ 3 = 2.\nRSI = 100 − 100 ÷ (1 + 2) = 100 − 33.33 = **66.67**.\n\nGains have been twice as strong as losses, so momentum is positive but not yet in the overbought zone.',
      ),
      h('Reading RSI'),
      table(
        ['RSI value', 'Common interpretation'],
        [
          ['Above 70', 'Overbought — prices rose quickly; a pause or pullback is possible'],
          ['50', 'Neutral — gains and losses balanced'],
          ['Below 30', 'Oversold — prices fell quickly; a bounce is possible'],
        ],
      ),
      h('Divergence'),
      p(
        '**Divergence** happens when price and RSI disagree. If the price makes a new high but RSI makes a lower high, upward momentum is weakening (**bearish divergence**). If the price makes a new low but RSI makes a higher low, selling pressure is fading (**bullish divergence**).',
      ),
      tip('In a strong uptrend RSI can stay above 70 for a long time. “Overbought” does not mean “sell now” — it means the move is stretched. Combine RSI with trend and support/resistance.'),
      warning('RSI on thinly traded NEPSE shares can jump to extremes from just a few trades. Check volume before trusting the signal.'),
    ],
    keyTerms: [
      { term: 'RSI', definition: 'Relative Strength Index — a 0–100 momentum indicator comparing gains and losses.' },
      { term: 'Momentum', definition: 'The speed and strength of a price movement.' },
      { term: 'Overbought', definition: 'RSI above about 70 — the price has risen fast and may pause.' },
      { term: 'Oversold', definition: 'RSI below about 30 — the price has fallen fast and may bounce.' },
      { term: 'Divergence', definition: 'When price and an indicator move in different directions, warning of a possible reversal.' },
    ],
    keyTakeaways: [
      'RSI measures momentum on a 0–100 scale, usually over 14 days.',
      'RSI = 100 − 100 ÷ (1 + RS), with RS = average gain ÷ average loss.',
      'Above 70 is overbought, below 30 is oversold — warnings, not automatic signals.',
      'Divergence between price and RSI can warn of weakening trends.',
    ],
    related: ['macd', 'bollinger-bands', 'support-and-resistance'],
  },

  // ------------------------------------------------------------------ 7
  {
    order: 7,
    slug: 'macd',
    title: 'MACD',
    estimatedMinutes: 8,
    summary:
      'Understand the Moving Average Convergence Divergence indicator — the MACD line, signal line and histogram — and how crossovers are interpreted.',
    blocks: [
      h('What is MACD?'),
      p(
        '**MACD (Moving Average Convergence Divergence)**, developed by Gerald Appel, shows the relationship between two EMAs. It helps identify the **direction**, **strength** and **changes in momentum** of a trend. The standard settings are **12, 26 and 9**.',
      ),
      h('The three parts'),
      table(
        ['Part', 'Calculation', 'Meaning'],
        [
          ['MACD line', '12-day EMA − 26-day EMA', 'Positive when short-term prices are above the longer-term average'],
          ['Signal line', '9-day EMA of the MACD line', 'A smoothed version of MACD used for crossovers'],
          ['Histogram', 'MACD line − Signal line', 'Bars showing whether momentum is strengthening or weakening'],
        ],
      ),
      formula('MACD', 'MACD = EMA(12) − EMA(26)\nSignal = EMA(9) of MACD\nHistogram = MACD − Signal'),
      example(
        'Reading values',
        'On one day a share’s 12-day EMA is NPR 512 and its 26-day EMA is NPR 500.\nMACD = 512 − 500 = **12** (positive: short-term momentum is upward).\nThe signal line is 9, so Histogram = 12 − 9 = **3** (positive bar: MACD is above its signal, momentum is strengthening).',
      ),
      h('Common signals'),
      table(
        ['Signal', 'What happens', 'Interpretation'],
        [
          ['Bullish crossover', 'MACD line crosses above the signal line', 'Upward momentum increasing'],
          ['Bearish crossover', 'MACD line crosses below the signal line', 'Downward momentum increasing'],
          ['Zero-line cross up', 'MACD moves from negative to positive', '12-day EMA is now above 26-day EMA; trend turning up'],
          ['Zero-line cross down', 'MACD moves from positive to negative', 'Trend turning down'],
          ['Shrinking histogram', 'Bars get smaller', 'Momentum fading; a crossover may come soon'],
        ],
      ),
      tip('MACD crossovers far above or below the zero line are often stronger signals than crossovers right at zero, where the market may simply be moving sideways.'),
      warning('Because MACD is built from moving averages, it lags price. In sideways markets it can produce frequent crossovers that do not lead anywhere.'),
    ],
    keyTerms: [
      { term: 'MACD', definition: 'Moving Average Convergence Divergence — the difference between the 12-day and 26-day EMAs.' },
      { term: 'Signal line', definition: 'The 9-day EMA of the MACD line.' },
      { term: 'Histogram', definition: 'The difference between the MACD line and the signal line, shown as bars.' },
    ],
    keyTakeaways: [
      'MACD = 12-day EMA − 26-day EMA; signal = 9-day EMA of MACD; histogram = MACD − signal.',
      'MACD crossing above its signal line is bullish; crossing below is bearish.',
      'The histogram shows whether momentum is growing or fading.',
      'MACD lags price and works best in trending markets.',
    ],
    related: ['exponential-moving-average', 'rsi', 'moving-average'],
  },

  // ------------------------------------------------------------------ 8
  {
    order: 8,
    slug: 'bollinger-bands',
    title: 'Bollinger Bands',
    estimatedMinutes: 8,
    summary:
      'Learn how Bollinger Bands use a 20-day average and standard deviation to measure volatility, and how squeezes, band touches and %B are read.',
    blocks: [
      h('What are Bollinger Bands?'),
      p(
        '**Bollinger Bands**, created by John Bollinger, place a band above and below a moving average. The bands widen when prices are volatile and narrow when prices are calm, so they show both **trend** and **volatility**.',
      ),
      h('The three lines'),
      table(
        ['Line', 'Calculation (standard settings)'],
        [
          ['Middle band', '20-day Simple Moving Average'],
          ['Upper band', 'Middle band + 2 × standard deviation of the last 20 closes'],
          ['Lower band', 'Middle band − 2 × standard deviation of the last 20 closes'],
        ],
      ),
      formula('Bollinger Bands', 'Middle = SMA(20)\nUpper = SMA(20) + 2σ\nLower = SMA(20) − 2σ', 'σ (sigma) = standard deviation of the last 20 closing prices'),
      p(
        '**Standard deviation** measures how spread out prices are from their average. If prices have stayed close to the average, σ is small and the bands are narrow; big swings make σ large and the bands wide.',
      ),
      h('Worked example'),
      example(
        'Calculating the bands',
        'A share’s 20-day SMA is NPR 500 and the standard deviation of its last 20 closes is NPR 15.\nUpper band = 500 + 2 × 15 = **530**. Lower band = 500 − 2 × 15 = **470**.\nBandwidth = (530 − 470) ÷ 500 = 0.12, i.e. **12%** of the price.\n\nIf today’s close is 524, its position within the bands (%B) = (524 − 470) ÷ (530 − 470) = 54 ÷ 60 = **0.90** — near the upper band.',
      ),
      h('How to read Bollinger Bands'),
      table(
        ['Observation', 'Common interpretation'],
        [
          ['Bands narrow (a squeeze)', 'Volatility is low; a big move often follows, but the direction is unknown'],
          ['Price rides along the upper band', 'Strong uptrend'],
          ['Price rides along the lower band', 'Strong downtrend'],
          ['Price touches the upper band in a sideways market', 'Possibly stretched; may move back toward the middle'],
          ['Price touches the lower band in a sideways market', 'Possibly oversold; may move back toward the middle'],
          ['%B above 1 or below 0', 'Price closed outside the bands — an unusually strong move'],
        ],
      ),
      tip('With 2 standard deviations, most closing prices fall inside the bands — but not all. A close outside a band is unusual, not impossible, and is not an automatic sell or buy signal.'),
      warning('A touch of the upper band is not by itself a reason to sell. In strong trends prices can “walk the band” for weeks. Combine Bollinger Bands with RSI or volume for confirmation.'),
    ],
    keyTerms: [
      { term: 'Bollinger Bands', definition: 'A 20-day SMA with bands 2 standard deviations above and below it.' },
      { term: 'Standard deviation', definition: 'A measure of how spread out values are from their average.' },
      { term: 'Squeeze', definition: 'When the bands narrow sharply, signalling low volatility before a possible big move.' },
      { term: '%B', definition: 'Where the price sits within the bands: 0 = lower band, 1 = upper band.' },
    ],
    keyTakeaways: [
      'Bollinger Bands = 20-day SMA ± 2 standard deviations.',
      'Wide bands mean high volatility; narrow bands mean low volatility.',
      'A squeeze often comes before a big move, but does not tell you the direction.',
      'Band touches need confirmation from trend, RSI or volume.',
    ],
    related: ['moving-average', 'rsi', 'macd'],
  },
];
