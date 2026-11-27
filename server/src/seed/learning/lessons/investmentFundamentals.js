/*
 * Category 2 — Investment Fundamentals (5 lessons).
 * All numbers in worked examples are illustrative and were checked by hand.
 * Interest and inflation rates are examples only, not current figures.
 */
const { h, p, list, olist, table, example, tip, warning, formula } = require('../blocks');

module.exports = [
  // ------------------------------------------------------------------ 1
  {
    order: 1,
    slug: 'types-of-investments',
    title: 'Types of Investments',
    estimatedMinutes: 7,
    summary:
      'Compare the main investment options available in Nepal — savings and fixed deposits, bonds, shares, mutual funds, real estate and gold — by return, risk and liquidity.',
    blocks: [
      h('What is an investment?'),
      p(
        'An **investment** is money you put into something today expecting to receive more value in the future. That extra value can come as **income** (interest, dividends, rent) or as **growth** (the asset becomes worth more).',
      ),
      p(
        'Every investment involves a trade-off between three things: **return** (how much you can earn), **risk** (how uncertain that return is) and **liquidity** (how quickly you can turn it back into cash). No single investment is best at all three.',
      ),
      h('Common investment options in Nepal'),
      table(
        ['Investment', 'How you earn', 'Risk', 'Liquidity'],
        [
          ['Savings account', 'Interest', 'Very low', 'Very high — withdraw any time'],
          ['Fixed deposit (FD)', 'Fixed interest for a set period', 'Low', 'Medium — early withdrawal may lose interest'],
          ['Government bonds / savings bonds', 'Fixed interest (coupon)', 'Very low', 'Low to medium'],
          ['Corporate debentures', 'Fixed interest from a company', 'Low to medium', 'Low to medium (some are listed on NEPSE)'],
          ['Shares (equity)', 'Dividends + price growth', 'High', 'High for actively traded shares'],
          ['Mutual funds', 'Dividends + NAV growth', 'Medium to high', 'Medium to high'],
          ['Real estate (land, house)', 'Rent + price growth', 'Medium', 'Low — selling can take months'],
          ['Gold', 'Price growth', 'Medium', 'Medium to high'],
        ],
        'General characteristics. Actual risk and return depend on the specific product.',
      ),
      h('Debt versus equity'),
      p('Most investments fall into one of two families:'),
      list([
        '**Debt (lending)** — you lend money and receive interest. Fixed deposits, bonds and debentures are debt. Returns are predictable, but usually lower.',
        '**Equity (ownership)** — you become a part-owner. Shares and equity mutual funds are equity. Returns are not guaranteed, but have more potential to grow over the long term.',
      ]),
      h('Mutual funds in Nepal'),
      p(
        'A **mutual fund** collects money from many investors and a professional fund manager invests it in shares, bonds and deposits. Each investor owns **units** of the fund. The value of one unit is called **NAV (Net Asset Value)**.',
      ),
      list([
        '**Closed-end funds** have a fixed number of units and a fixed life. After the initial offer they are bought and sold on NEPSE like shares, sometimes above or below their NAV.',
        '**Open-end funds** let you buy or redeem units directly from the fund manager at NAV at any time. Many offer a **SIP (Systematic Investment Plan)** for regular monthly investing.',
      ]),
      example(
        'Choosing by goal',
        'Anita needs NPR 2 lakh for her wedding in one year — she should prefer safe, liquid options such as a fixed deposit, because shares could be down exactly when she needs the money. Bikash is 25 and saving for retirement 30 years away — he can accept short-term ups and downs and put part of his savings in shares and equity mutual funds for higher long-term growth.',
      ),
      tip('Before choosing an investment, answer three questions: What is the goal? When will I need the money? How much loss could I handle without panic?'),
      warning('Be careful of schemes that promise very high, "guaranteed" returns — such as unlicensed cooperatives or online schemes. High return always comes with high risk. Check that the institution is licensed by Nepal Rastra Bank or SEBON.'),
    ],
    keyTerms: [
      { term: 'Investment', definition: 'Money committed today with the expectation of more value in the future.' },
      { term: 'Debt instrument', definition: 'An investment where you lend money and receive interest, e.g. FDs and bonds.' },
      { term: 'Equity', definition: 'Ownership in a company, e.g. shares.' },
      { term: 'Mutual fund', definition: 'A professionally managed pool of money from many investors.' },
      { term: 'NAV', definition: 'Net Asset Value — the value of one unit of a mutual fund.' },
    ],
    keyTakeaways: [
      'Every investment balances return, risk and liquidity.',
      'Debt investments give predictable income; equity investments offer higher but uncertain growth.',
      'Mutual funds let small investors own a professionally managed, diversified portfolio.',
      'Choose investments based on your goal and when you will need the money.',
    ],
    related: ['risk-and-return', 'investment-strategies', 'what-are-shares'],
  },

  // ------------------------------------------------------------------ 2
  {
    order: 2,
    slug: 'risk-and-return',
    title: 'Risk and Return',
    estimatedMinutes: 8,
    summary:
      'Learn how to measure return, why higher return requires higher risk, what volatility is, and how inflation affects your real return.',
    blocks: [
      h('Measuring return'),
      p('**Return** is the gain or loss on an investment, usually shown as a percentage of the amount invested.'),
      formula('Total return (%)', 'Return % = (Ending value − Starting value + Income received) ÷ Starting value × 100', 'Income received includes dividends or interest.'),
      example(
        'Return on a share',
        'You buy a share for NPR 500. During the year you receive a cash dividend of NPR 20, and at the end of the year the share price is NPR 560. Return = (560 − 500 + 20) ÷ 500 × 100 = 80 ÷ 500 × 100 = **16%**.',
      ),
      h('What is risk?'),
      p(
        'In investing, **risk** means the chance that the actual return will be different from what you expected — including the chance of losing money. A fixed deposit at a strong bank has low risk because its return is known in advance. A share price can rise or fall a lot, so its risk is higher.',
      ),
      p(
        'A common way to measure risk is **volatility** — how much returns move up and down. Statisticians measure it with the **standard deviation** of returns: the bigger it is, the more unpredictable the investment.',
      ),
      h('The risk–return trade-off'),
      p(
        'Investors want to be paid for taking risk. So, on average and over long periods, investments with higher risk must offer higher expected returns — otherwise nobody would hold them. This extra expected return is called the **risk premium**.',
      ),
      table(
        ['Investment', 'Typical risk', 'Typical expected return'],
        [
          ['Savings account', 'Very low', 'Low'],
          ['Fixed deposit / government bond', 'Low', 'Low to moderate'],
          ['Large, stable company shares', 'Moderate to high', 'Moderate to high'],
          ['Small or new company shares', 'Very high', 'Potentially high — or large losses'],
        ],
        'Higher expected return comes with higher risk. It is never guaranteed.',
      ),
      h('Why volatility matters: an example'),
      example(
        'Same average, different results',
        'Investment A returns +12%, +15% and +9% over three years. Investment B returns +40%, −20% and +25%. B has the higher simple average (15% vs 12%).\n\nBut look at what happens to NPR 1,00,000. A: 1,00,000 × 1.12 × 1.15 × 1.09 = **NPR 1,40,392**. B: 1,00,000 × 1.40 × 0.80 × 1.25 = **NPR 1,40,000**.\n\nA ends slightly ahead even though its average looks lower, because a large loss (−20%) needs a bigger gain just to recover. Its compound annual growth is about 11.97% versus 11.87% for B — and A gave a much calmer ride.',
      ),
      tip('After a loss, you need a bigger percentage gain to get back to where you started: −20% needs +25%, and −50% needs +100%. Avoiding big losses matters as much as chasing big gains.'),
      h('Inflation and real return'),
      p(
        '**Inflation** is the general rise in prices. If prices rise faster than your investment grows, your money buys less even though the number of rupees increased. The return after inflation is called the **real return**.',
      ),
      formula('Real return (approximate)', 'Real return ≈ Nominal return − Inflation rate', 'Exact: (1 + nominal) ÷ (1 + inflation) − 1'),
      example(
        'Fixed deposit and inflation',
        'Your fixed deposit pays 8% interest and inflation is 6% (illustrative rates). Your real return is about 8% − 6% = **2%** (exactly 1.08 ÷ 1.06 − 1 = 1.89%). If inflation rose to 9%, the real return would be negative: your savings would lose buying power.',
      ),
      warning('"Safe" investments are not free of all risk: their main risk is that inflation slowly eats away the value of your money.'),
    ],
    keyTerms: [
      { term: 'Return', definition: 'The gain or loss on an investment, usually as a percentage.' },
      { term: 'Risk', definition: 'The chance that actual returns differ from expected returns, including losses.' },
      { term: 'Volatility', definition: 'How much an investment’s price or return moves up and down.' },
      { term: 'Risk premium', definition: 'The extra expected return investors demand for taking more risk.' },
      { term: 'Real return', definition: 'Return after subtracting the effect of inflation.' },
    ],
    keyTakeaways: [
      'Return includes both price change and income such as dividends.',
      'Higher expected return always comes with higher risk.',
      'Large losses are hard to recover from; volatility reduces compound growth.',
      'Always compare returns with inflation to know your real gain.',
    ],
    related: ['types-of-investments', 'diversification', 'long-term-vs-short-term-investing'],
  },

  // ------------------------------------------------------------------ 3
  {
    order: 3,
    slug: 'diversification',
    title: 'Diversification',
    estimatedMinutes: 7,
    summary:
      'Why you should not put all your eggs in one basket: how spreading investments across companies and sectors reduces risk, and what risk it cannot remove.',
    blocks: [
      h('Do not put all your eggs in one basket'),
      p(
        '**Diversification** means spreading your money across different investments so that one bad result does not ruin your whole portfolio. If one company or sector performs badly, others may perform well and balance the loss.',
      ),
      h('A worked example'),
      example(
        'Concentrated versus diversified',
        'Two investors each have NPR 1,00,000. Hari puts everything into one hydropower company. Gita splits her money equally across five sectors: hydropower, commercial bank, life insurance, manufacturing and microfinance (NPR 20,000 each).\n\nA flood damages the hydropower plant and its share falls 30%. The other four sectors each rise 5%.\n\nHari: loses 30% of 1,00,000 = **−NPR 30,000**.\nGita: hydropower −30% × 20,000 = −6,000; the other four gain 5% × 20,000 × 4 = +4,000. Total = **−NPR 2,000**.',
      ),
      p('Gita still felt the bad news, but diversification turned a disaster into a small loss.'),
      h('Two kinds of risk'),
      table(
        ['Type', 'Also called', 'Examples in Nepal', 'Can diversification remove it?'],
        [
          ['Unsystematic risk', 'Company-specific risk', 'A factory fire, poor management, a hydropower project delay', 'Yes — mostly'],
          ['Systematic risk', 'Market risk', 'Interest-rate changes, Nepal Rastra Bank policy, political instability, a nationwide market fall', 'No — it affects almost all shares'],
        ],
      ),
      p(
        'Diversification protects you against problems in **one** company or sector. It cannot protect you when the **whole market** falls. For that, you need other tools such as keeping part of your money in safer assets, and having a long time horizon.',
      ),
      h('Ways to diversify'),
      list([
        '**Across companies** — hold several companies, not one.',
        '**Across sectors** — NEPSE is heavy in banking and hydropower; avoid having everything in one sector.',
        '**Across asset types** — combine shares with fixed deposits, bonds or mutual funds.',
        '**Across time** — invest gradually instead of all at once (see "Investment Strategies").',
      ]),
      h('Correlation: why sector choice matters'),
      p(
        '**Correlation** measures how two investments move together. Shares in the same sector (for example two commercial banks) are usually highly correlated — they often rise and fall together because the same rules and interest rates affect them. Owning ten bank shares gives less diversification than owning five shares from five different sectors.',
      ),
      tip('A mutual fund is an easy way for a small investor to diversify: one unit gives you a small share of many companies at once.'),
      warning('Over-diversification is also possible. Owning 60 different shares makes it hard to follow each company and gives little extra benefit. For an individual, a well-chosen portfolio of roughly 8–15 companies across sectors is a common guideline, not a rule.'),
    ],
    keyTerms: [
      { term: 'Diversification', definition: 'Spreading investments to reduce the impact of any single loss.' },
      { term: 'Unsystematic risk', definition: 'Risk specific to one company or sector; reducible by diversification.' },
      { term: 'Systematic risk', definition: 'Market-wide risk that affects almost all investments; cannot be diversified away.' },
      { term: 'Correlation', definition: 'How closely two investments move together.' },
    ],
    keyTakeaways: [
      'Diversification reduces the damage any single investment can do to your portfolio.',
      'It removes most company-specific risk but not market-wide risk.',
      'Diversify across companies, sectors, asset types and time.',
      'Shares in the same sector tend to move together, so sector spread matters.',
    ],
    related: ['portfolio-diversification', 'risk-and-return', 'investment-strategies'],
  },

  // ------------------------------------------------------------------ 4
  {
    order: 4,
    slug: 'investment-strategies',
    title: 'Investment Strategies',
    estimatedMinutes: 8,
    summary:
      'An overview of common investing approaches — buy and hold, value, growth, dividend investing and rupee-cost averaging — with a worked SIP example.',
    blocks: [
      h('Why have a strategy?'),
      p(
        'A **strategy** is a set of rules for what you buy, when you buy and when you sell. Without one, decisions are driven by emotion, rumours and fear of missing out. A written strategy keeps you consistent and lets you learn from results.',
      ),
      h('Common strategies'),
      table(
        ['Strategy', 'Main idea', 'Suits'],
        [
          ['Buy and hold', 'Buy good companies and hold for many years, ignoring short-term swings.', 'Long-term, patient investors'],
          ['Value investing', 'Buy shares priced below their true worth, e.g. low P/E or price below book value with solid fundamentals.', 'Investors who enjoy studying financial statements'],
          ['Growth investing', 'Buy companies whose profits are growing fast, even if they look expensive today.', 'Investors comfortable with higher risk'],
          ['Dividend investing', 'Focus on companies that pay regular, sustainable dividends.', 'Investors wanting steady income'],
          ['Rupee-cost averaging', 'Invest a fixed amount at regular intervals regardless of price.', 'Beginners and salaried investors'],
          ['Trading (short term)', 'Profit from short-term price moves using technical analysis.', 'Experienced investors with time and discipline'],
        ],
      ),
      h('Rupee-cost averaging (SIP)'),
      p(
        '**Rupee-cost averaging** means investing the same amount of money every month. When prices are low, your money buys more units; when prices are high, it buys fewer. Over time your average cost per unit is usually lower than the average price. Mutual fund **SIPs** in Nepal work this way.',
      ),
      example(
        'A four-month SIP',
        'Suman invests NPR 10,000 every month in a mutual fund. The NAV in the four months is NPR 10, 8, 12.50 and 10.\nUnits bought: 10,000 ÷ 10 = 1,000; 10,000 ÷ 8 = 1,250; 10,000 ÷ 12.50 = 800; 10,000 ÷ 10 = 1,000. Total = **4,050 units** for NPR 40,000.\n\nHer average cost = 40,000 ÷ 4,050 = **NPR 9.88 per unit**, while the average NAV over the four months was (10 + 8 + 12.50 + 10) ÷ 4 = NPR 10.13. Buying more units when prices were low lowered her average cost.',
      ),
      h('Choosing a strategy that suits you'),
      olist([
        '**Goal** — income now, or growth for the future?',
        '**Time horizon** — months, or many years?',
        '**Risk tolerance** — how would you react to a 25% fall?',
        '**Time and knowledge** — can you study companies regularly?',
      ]),
      tip('Beginners usually do well with a simple combination: regular monthly investing (SIP or shares), diversified across sectors, held for the long term.'),
      warning('Switching strategy every time the market moves is itself a strategy — and usually a losing one. Give your plan time to work, and review it at set intervals (for example every six months), not every day.'),
    ],
    keyTerms: [
      { term: 'Buy and hold', definition: 'Holding quality investments for many years regardless of short-term moves.' },
      { term: 'Value investing', definition: 'Buying shares that appear cheap compared with their true worth.' },
      { term: 'Growth investing', definition: 'Buying companies with fast-growing earnings.' },
      { term: 'Rupee-cost averaging', definition: 'Investing a fixed amount at regular intervals, regardless of price.' },
      { term: 'SIP', definition: 'Systematic Investment Plan — regular fixed investments into a mutual fund.' },
    ],
    keyTakeaways: [
      'A clear strategy keeps decisions consistent and reduces emotional mistakes.',
      'Common strategies include buy and hold, value, growth, dividend investing and rupee-cost averaging.',
      'Rupee-cost averaging buys more units when prices are low, lowering average cost.',
      'Pick a strategy that matches your goal, time horizon and risk tolerance.',
    ],
    related: ['long-term-vs-short-term-investing', 'diversification', 'types-of-investments'],
  },

  // ------------------------------------------------------------------ 5
  {
    order: 5,
    slug: 'long-term-vs-short-term-investing',
    title: 'Long-term vs Short-term Investing',
    estimatedMinutes: 7,
    summary:
      'Compare long-term investing and short-term trading: the power of compounding, the effect of costs and taxes in Nepal, and which approach suits whom.',
    blocks: [
      h('Two different approaches'),
      table(
        ['', 'Long-term investing', 'Short-term trading'],
        [
          ['Holding period', 'Years', 'Days to months'],
          ['Main analysis', 'Fundamental analysis (company quality)', 'Technical analysis (price patterns)'],
          ['Source of return', 'Business growth, dividends, compounding', 'Short-term price moves'],
          ['Trading costs', 'Low — few trades', 'High — many trades'],
          ['Capital-gains tax (individuals, at the time of writing)', '5% if held more than 365 days', '7.5% if held 365 days or less'],
          ['Time and stress', 'Lower', 'Higher — needs constant attention'],
        ],
      ),
      h('The power of compounding'),
      p(
        '**Compounding** means earning returns on your previous returns. Over long periods it makes money grow much faster than simple interest.',
      ),
      formula('Compound growth', 'Future value = Present value × (1 + r)ⁿ', 'r = annual return, n = number of years'),
      example(
        'NPR 1,00,000 growing at 10% per year',
        'After 10 years: 1,00,000 × 1.10¹⁰ = **NPR 2,59,374**. Simple interest of 10% per year would give only 1,00,000 + 10 × 10,000 = NPR 2,00,000. The extra NPR 59,374 is the effect of compounding — and the gap widens every year. (10% is an illustrative rate, not a promise.)',
      ),
      h('Costs and taxes add up for traders'),
      p(
        'Every buy and sell pays broker commission, SEBON fee and, on selling, a DP charge. Short-term gains are also taxed at a higher rate. A trader must earn more just to match a long-term investor.',
      ),
      example(
        'The tax difference on the same profit',
        'Two investors each make a profit of NPR 50,000. One held the shares for 8 months (7.5% tax = NPR 3,750). The other held them for 14 months (5% tax = NPR 2,500). Simply holding longer saved NPR 1,250 — before counting the extra commissions a frequent trader pays.',
      ),
      h('Which is right for you?'),
      list([
        '**Long-term investing** suits most beginners, salaried people and anyone who cannot watch the market every day.',
        '**Short-term trading** requires knowledge of technical analysis, strict risk control, time during market hours and the emotional discipline to take small losses quickly.',
        'Many investors combine both: a long-term core portfolio, plus a small amount for learning to trade.',
      ]),
      tip('The Virtual Trading module on this platform is a safe place to try short-term trading and see how costs affect your results — without risking real money.'),
      warning('Studies in many countries show that most frequent traders underperform simple long-term investing after costs. Treat short-term trading as a skill to learn carefully, not a quick way to get rich.'),
    ],
    keyTerms: [
      { term: 'Compounding', definition: 'Earning returns on previous returns, so growth accelerates over time.' },
      { term: 'Time horizon', definition: 'How long you plan to keep money invested before you need it.' },
      { term: 'Trading', definition: 'Buying and selling frequently to profit from short-term price changes.' },
    ],
    keyTakeaways: [
      'Long-term investing relies on business growth and compounding; trading relies on short-term price moves.',
      'Compounding makes a large difference over many years.',
      'Frequent trading increases costs, and short-term gains are taxed at a higher rate in Nepal.',
      'Most beginners are better served by a long-term approach.',
    ],
    related: ['investment-strategies', 'risk-and-return', 'how-to-buy-and-sell-shares'],
  },
];
