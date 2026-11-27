/*
 * Category 5 — Risk Management (4 lessons).
 * Worked examples were calculated by hand; amounts are illustrative.
 */
const { h, p, list, olist, steps, table, example, tip, warning, formula } = require('../blocks');

module.exports = [
  // ------------------------------------------------------------------ 1
  {
    order: 1,
    slug: 'investment-risks',
    title: 'Investment Risks',
    estimatedMinutes: 8,
    summary:
      'Recognise the main risks that NEPSE investors face — market, liquidity, interest-rate, policy, company, inflation and manipulation risk — and how to respond to each.',
    blocks: [
      h('Why study risks?'),
      p(
        'You cannot avoid risk completely and still earn returns. But you can **identify** risks, **reduce** the ones that are avoidable and **size** your investments so that no single problem ruins you. That is what risk management means.',
      ),
      h('The main risks for NEPSE investors'),
      table(
        ['Risk', 'What it means', 'Nepal example', 'How to reduce it'],
        [
          ['Market risk', 'The whole market falls', 'A long bear market pulls most shares down together', 'Long time horizon; keep part of savings outside shares'],
          ['Company (business) risk', 'One company performs badly', 'A hydropower project is delayed by floods or landslides', 'Diversify across companies and sectors'],
          ['Liquidity risk', 'You cannot sell quickly at a fair price', 'A small company trades only a few hundred shares a day', 'Prefer actively traded shares; avoid oversized positions in illiquid ones'],
          ['Interest-rate risk', 'Rising interest rates make shares less attractive', 'Higher deposit rates draw money from the share market', 'Watch monetary policy; avoid heavy borrowing to invest'],
          ['Policy / regulatory risk', 'Rule changes affect prices', 'Changes to margin-lending limits, capital requirements or taxes', 'Follow Nepal Rastra Bank and SEBON announcements'],
          ['Inflation risk', 'Returns do not keep up with rising prices', 'FD interest below inflation reduces buying power', 'Include growth assets in a long-term plan'],
          ['Manipulation and rumour risk', 'Prices driven by groups, not fundamentals', '“Tips” on social media pushing a little-known share', 'Do your own research; avoid sudden hype'],
          ['Leverage risk', 'Borrowed money magnifies losses', 'Margin loans forcing sales in a falling market', 'Avoid or strictly limit borrowing to invest'],
        ],
      ),
      h('Pump-and-dump schemes'),
      p(
        'In a **pump and dump**, a group buys a thinly traded share cheaply, spreads exciting rumours to attract buyers (“pump”), and then sells its shares to those new buyers at high prices (“dump”). When the group stops buying, the price collapses and late buyers are left with losses.',
      ),
      list([
        'Warning signs: sudden price and volume jumps with no company news; aggressive messages promising quick doubles; pressure to “buy before it’s too late”.',
        'Protect yourself: check company announcements on official channels, look at fundamentals, and never invest because of a forwarded message.',
      ]),
      h('Your personal risk profile'),
      p('Your own situation is a risk factor too. Before investing, consider:'),
      olist([
        '**Emergency fund** — do you have 3–6 months of expenses saved in a safe, liquid place?',
        '**Debt** — are you paying high-interest loans? Paying them off is often a better “return” than investing.',
        '**Time horizon** — money needed within 1–2 years should not be in shares.',
        '**Emotional tolerance** — how would you act if your portfolio fell 30%?',
      ]),
      warning('Never invest borrowed money or money set aside for fees, rent, medical needs or emergencies.'),
    ],
    keyTerms: [
      { term: 'Market risk', definition: 'The risk that the whole market falls, affecting most shares.' },
      { term: 'Liquidity risk', definition: 'The risk of not being able to sell quickly at a fair price.' },
      { term: 'Interest-rate risk', definition: 'The risk that rising interest rates reduce share prices.' },
      { term: 'Pump and dump', definition: 'Manipulation where a group inflates a share price with hype and then sells.' },
      { term: 'Emergency fund', definition: 'Savings kept in a safe, liquid place for unexpected expenses.' },
    ],
    keyTakeaways: [
      'Risk management means identifying, reducing and sizing risks — not avoiding all risk.',
      'Key NEPSE risks include market, company, liquidity, interest-rate, policy, inflation and manipulation risk.',
      'Beware of sudden hype and pump-and-dump patterns in thinly traded shares.',
      'Build an emergency fund and avoid investing borrowed or essential money.',
    ],
    related: ['portfolio-diversification', 'capital-management', 'risk-and-return'],
  },

  // ------------------------------------------------------------------ 2
  {
    order: 2,
    slug: 'portfolio-diversification',
    title: 'Portfolio Diversification',
    estimatedMinutes: 8,
    summary:
      'Turn the idea of diversification into a practical portfolio: asset allocation, sector and position limits, and a worked rebalancing example.',
    blocks: [
      h('From theory to practice'),
      p(
        'The “Diversification” lesson explained **why** spreading investments reduces risk. This lesson shows **how** to build and maintain a diversified portfolio step by step.',
      ),
      h('Step 1: Asset allocation'),
      p(
        '**Asset allocation** is how you divide money between broad asset types — for example shares, fixed deposits/bonds and cash. It has a bigger effect on your overall risk than which individual shares you pick.',
      ),
      table(
        ['Investor type (example)', 'Shares / equity funds', 'FDs / bonds', 'Cash'],
        [
          ['Conservative', '20–30%', '60–70%', '10%'],
          ['Balanced', '50–60%', '30–40%', '10%'],
          ['Growth (long horizon)', '70–80%', '10–20%', '5–10%'],
        ],
        'Illustrative ranges for learning, not personal advice.',
      ),
      h('Step 2: Spread the share portion'),
      list([
        '**Sector limit** — for example, no more than 25–30% of your share portfolio in one sector.',
        '**Position limit** — for example, no more than 10–15% in a single company.',
        '**Number of holdings** — roughly 8–15 companies is manageable for most individuals.',
        '**Mix sizes** — combine large, actively traded companies with a few smaller ones if you accept higher risk.',
      ]),
      example(
        'A simple diversified share portfolio (NPR 2,00,000)',
        'Commercial banks 25% (NPR 50,000 across 2 banks), hydropower 20% (40,000 across 2 companies), life insurance 15% (30,000 across 2 companies), non-life insurance 10% (20,000), manufacturing 10% (20,000), microfinance 10% (20,000), mutual fund 10% (20,000). No single company exceeds 12.5% and no sector exceeds 25%.',
      ),
      h('Step 3: Rebalance regularly'),
      p(
        'Over time, assets that rise become a bigger part of your portfolio, and your risk drifts upward without you noticing. **Rebalancing** means bringing the portfolio back to your target allocation — usually once or twice a year, or when an asset drifts more than a set amount (for example 5 percentage points).',
      ),
      example(
        'Rebalancing a 60/40 portfolio',
        'Rita starts with NPR 1,00,000: 60% shares (60,000) and 40% fixed deposits (40,000).\nA year later her shares have risen 50% to NPR 90,000, and her FDs have earned 8% to NPR 43,200. Total = NPR 1,33,200.\nShares are now 90,000 ÷ 1,33,200 = **67.6%** — riskier than her plan.\nTarget shares = 60% × 1,33,200 = NPR 79,920. She sells NPR 90,000 − 79,920 = **NPR 10,080** of shares and moves it to fixed deposits.',
      ),
      steps([
        'Write down your target allocation.',
        'Check your actual allocation every 6 or 12 months.',
        'If any part has drifted beyond your limit, sell some of what has grown and add to what has fallen behind.',
        'Remember to include trading costs and tax in your decision.',
      ]),
      tip('Rebalancing makes you “sell high and buy low” automatically, without having to predict the market.'),
      warning('Diversification and rebalancing reduce risk; they do not guarantee profits or prevent losses in a market-wide fall.'),
    ],
    keyTerms: [
      { term: 'Asset allocation', definition: 'Dividing money between asset types such as shares, deposits and cash.' },
      { term: 'Position limit', definition: 'A maximum percentage of the portfolio allowed in one company.' },
      { term: 'Rebalancing', definition: 'Adjusting a portfolio back to its target allocation.' },
    ],
    keyTakeaways: [
      'Asset allocation is the biggest driver of overall portfolio risk.',
      'Set sector and position limits for the share portion of your portfolio.',
      'Rebalance regularly so your risk does not drift upward.',
      'Diversification reduces risk but cannot remove market-wide risk.',
    ],
    related: ['diversification', 'capital-management', 'investment-risks'],
  },

  // ------------------------------------------------------------------ 3
  {
    order: 3,
    slug: 'capital-management',
    title: 'Capital Management',
    estimatedMinutes: 9,
    summary:
      'Protect your capital with position sizing, stop-losses and risk–reward planning, and see how margin loans magnify losses.',
    blocks: [
      h('Survive first, profit second'),
      p(
        '**Capital management** (or money management) decides **how much** to put into each investment and **how much** you are willing to lose. Even good analysis fails sometimes; good capital management makes sure those failures stay small.',
      ),
      h('The 1–2% rule'),
      p(
        'Many traders limit the amount they can **lose** on any single trade to 1–2% of their total capital. This is not the amount invested — it is the amount at risk between your entry price and your stop-loss.',
      ),
      formula('Position size', 'Number of shares = Amount you are willing to risk ÷ (Entry price − Stop-loss price)'),
      example(
        'Sizing a position',
        'Capital = NPR 2,00,000. Maximum risk per trade = 1% = **NPR 2,000**.\nYou plan to buy at NPR 400 with a stop-loss at NPR 380 (just below support), so the risk per share = 400 − 380 = NPR 20.\nPosition size = 2,000 ÷ 20 = **100 shares**, costing NPR 40,000 (20% of capital).\nIf the stop-loss is hit, you lose about NPR 2,000 (plus fees) — only 1% of your capital.',
      ),
      h('Stop-loss'),
      p(
        'A **stop-loss** is the price at which you decide in advance to exit if the trade goes against you. On NEPSE you usually need to place this sell order yourself or follow your own rule strictly — decide the level before you buy, not after the price has fallen.',
      ),
      h('Risk–reward ratio'),
      formula('Risk–reward ratio', 'Risk : Reward = (Entry − Stop-loss) : (Target − Entry)'),
      example(
        'Is the trade worth it?',
        'Entry NPR 400, stop-loss NPR 380, target NPR 460.\nRisk = 20, reward = 60 → risk–reward = **1 : 3**.\nWith 1 : 3, you only need to be right about 1 time in 4 (25%) to break even before costs: three losses of 20 (−60) are covered by one win of 60.',
      ),
      table(
        ['Risk : Reward', 'Win rate needed to break even (before costs)'],
        [
          ['1 : 1', '50%'],
          ['1 : 2', '33.3%'],
          ['1 : 3', '25%'],
        ],
      ),
      h('The danger of margin loans'),
      p(
        'A **margin loan** lets you borrow money (often against your shares) to buy more shares. It magnifies gains — and losses.',
      ),
      example(
        'Leverage in a falling market',
        'You have NPR 1,00,000 and borrow another NPR 1,00,000 to buy shares worth NPR 2,00,000.\nThe shares fall 30% to NPR 1,40,000. After repaying the NPR 1,00,000 loan you have NPR 40,000 left.\nA 30% market fall became a **60% loss** of your own money — before interest. Without the loan you would have lost 30%.',
      ),
      warning('When prices fall, lenders can ask for extra collateral (a margin call) or sell your shares, forcing you to sell at the worst time. Beginners should avoid margin loans.'),
      h('A simple capital plan'),
      olist([
        'Keep an emergency fund outside the market.',
        'Decide your total investment amount and asset allocation.',
        'Limit risk per trade (for example 1–2%) and the size of any single position.',
        'Set a stop-loss and target before every trade, and write them in your trading journal.',
        'Review results monthly; reduce position sizes after a series of losses.',
      ]),
      tip('Practise position sizing and stop-losses with virtual money first. The Virtual Trading module and Trading Journal on this platform are built for exactly this.'),
    ],
    keyTerms: [
      { term: 'Capital management', definition: 'Deciding how much to invest and risk on each position.' },
      { term: 'Position sizing', definition: 'Choosing how many shares to buy based on the amount you are willing to risk.' },
      { term: 'Risk–reward ratio', definition: 'Potential loss compared with potential gain on a trade.' },
      { term: 'Margin loan', definition: 'Money borrowed to buy shares, usually secured by those shares.' },
      { term: 'Margin call', definition: 'A lender’s demand for more collateral when the value of pledged shares falls.' },
    ],
    keyTakeaways: [
      'Limit the amount at risk on each trade, for example to 1–2% of capital.',
      'Position size = Amount at risk ÷ (Entry − Stop-loss).',
      'Plan trades with a favourable risk–reward ratio before entering.',
      'Margin loans magnify losses; beginners should avoid them.',
    ],
    related: ['portfolio-diversification', 'common-beginner-mistakes', 'support-and-resistance'],
  },

  // ------------------------------------------------------------------ 4
  {
    order: 4,
    slug: 'common-beginner-mistakes',
    title: 'Common Beginner Mistakes',
    estimatedMinutes: 8,
    summary:
      'Avoid the mistakes most new NEPSE investors make — from following rumours and chasing hype to overtrading, ignoring costs and skipping a trading journal.',
    blocks: [
      h('Learn from others’ mistakes'),
      p(
        'Most beginner losses do not come from bad luck — they come from a small set of repeated mistakes. Recognising them is one of the fastest ways to become a better investor.',
      ),
      h('The mistakes and how to avoid them'),
      table(
        ['Mistake', 'Why it hurts', 'Better habit'],
        [
          ['Following rumours and “tips”', 'You buy late, often from the people spreading the tip', 'Check official announcements and fundamentals yourself'],
          ['Buying without research', 'You cannot judge whether the price is fair or when to sell', 'Learn the basics of EPS, P/E and trends before buying'],
          ['Putting everything in one share or sector', 'One bad event causes a large loss', 'Diversify across companies and sectors'],
          ['FOMO — chasing a share after a big rise', 'You often buy near the top', 'Set entry rules; wait for pullbacks or skip the trade'],
          ['Panic selling in a fall', 'You lock in losses at the worst time', 'Decide your exit plan before buying; stick to it'],
          ['Averaging down without a reason', 'You keep adding money to a failing company', 'Only add if the fundamentals are still sound and the position size allows it'],
          ['Ignoring costs and tax', 'Small profits disappear after commission, fees and CGT', 'Calculate net profit before trading'],
          ['Overtrading', 'High costs and emotional decisions', 'Trade less; focus on quality setups'],
          ['Using margin loans too early', 'Losses are magnified and forced selling can occur', 'Use only your own money until you are experienced'],
          ['Thinking bonus shares are free profit', 'The price adjusts after book closure', 'Judge total value, not number of shares'],
          ['Investing emergency or borrowed money', 'You may have to sell at a loss when you need cash', 'Keep an emergency fund outside the market'],
          ['Not keeping records', 'You repeat the same mistakes', 'Keep a trading journal of every decision'],
        ],
      ),
      h('Emotions: the hidden enemy'),
      p(
        'Fear and greed drive many mistakes. Greed makes you buy too much after prices have risen; fear makes you sell everything after prices have fallen. A written plan and fixed rules are the best defence against both.',
      ),
      example(
        'Two investors in the same fall',
        'The market falls 20%. Sushil panics and sells all his shares, turning a temporary fall into a permanent loss. Pratima checks her plan: her companies’ fundamentals have not changed, her emergency fund is safe and her horizon is 10 years, so she holds and continues her monthly investment at lower prices. When the market recovers, Pratima is ahead and Sushil has missed the recovery.',
      ),
      h('A beginner’s checklist before every purchase'),
      steps([
        'Why am I buying this company? (Write one clear reason.)',
        'Have I checked its EPS trend, P/E compared with its sector and recent announcements?',
        'What is my stop-loss or exit condition?',
        'How much of my portfolio will this be, and how much could I lose?',
        'Have I included commission, fees and tax?',
        'Am I buying because of a plan — or because of excitement or fear?',
      ]),
      tip('Record every trade in a trading journal: the reason, entry, exit, result and lesson learned. Reviewing it monthly is one of the most effective ways to improve.'),
      warning('No course, indicator or tip removes risk. Start small, keep learning and only invest money you can afford to leave invested for years.'),
    ],
    keyTerms: [
      { term: 'FOMO', definition: 'Fear of missing out — buying because a price is rising and others are buying.' },
      { term: 'Panic selling', definition: 'Selling in fear during a fall, often at the worst price.' },
      { term: 'Overtrading', definition: 'Trading too often, increasing costs and emotional mistakes.' },
      { term: 'Trading journal', definition: 'A record of trades with reasons, results and lessons learned.' },
    ],
    keyTakeaways: [
      'Most beginner losses come from repeated, avoidable mistakes.',
      'Do your own research; ignore rumours and hype.',
      'Plan entries, exits and position sizes before buying, and include costs.',
      'Control emotions with written rules and a trading journal.',
    ],
    related: ['capital-management', 'investment-risks', 'how-to-buy-and-sell-shares'],
  },
];
