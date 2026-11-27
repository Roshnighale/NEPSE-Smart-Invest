/*
 * Category 4 — Fundamental Analysis (7 lessons).
 *
 * All lessons use the same fictional company so the numbers connect:
 *   "Everest Commercial Bank Ltd." (fictional)
 *   Net profit (year)        NPR 50 crore
 *   Shareholders' equity     NPR 400 crore
 *   Total assets             NPR 5,000 crore
 *   Shares outstanding       2 crore
 *   Market price             NPR 500
 *   Cash dividend            15% of NPR 100 face value = NPR 15 per share
 * => EPS 25, P/E 20, ROE 12.5%, ROA 1%, BVPS 200, P/B 2.5, dividend yield 3%, payout 60%.
 * Every calculation was checked by hand.
 */
const { h, p, list, table, example, tip, warning, formula } = require('../blocks');

const bankNote =
  'Example company: “Everest Commercial Bank Ltd.” is fictional. Its figures are kept the same across all Fundamental Analysis lessons so you can see how the ratios connect.';

module.exports = [
  // ------------------------------------------------------------------ 1
  {
    order: 1,
    slug: 'financial-statements',
    title: 'Financial Statements',
    estimatedMinutes: 9,
    summary:
      'Learn to read the three main financial statements — balance sheet, income statement and cash flow statement — and where to find them for NEPSE companies.',
    blocks: [
      h('What is fundamental analysis?'),
      p(
        '**Fundamental analysis** judges a company by its real business performance: how much it earns, what it owns, what it owes and how well it is managed. The goal is to estimate whether a share is good value at its current price.',
      ),
      p('The raw material for fundamental analysis is the company’s **financial statements**.'),
      h('Where to find them in Nepal'),
      list([
        '**Quarterly reports** — listed companies publish unaudited results every quarter of the Nepali fiscal year (Shrawan–Ashad). Banks and financial institutions publish them in newspapers and on their websites.',
        '**Annual reports** — audited statements presented at the AGM, with notes and the directors’ report.',
        '**NEPSE and SEBON websites** — many disclosures are also published there.',
      ]),
      h('1. Balance sheet (statement of financial position)'),
      p('The balance sheet is a snapshot of what the company **owns** and **owes** on one date.'),
      formula('The balance-sheet equation', 'Total assets = Total liabilities + Shareholders’ equity', 'Equity (also called net worth) is what would belong to shareholders if all debts were paid.'),
      table(
        ['Everest Commercial Bank (fictional)', 'NPR crore'],
        [
          ['Total assets (loans, investments, cash…)', '5,000'],
          ['Total liabilities (mainly customer deposits)', '4,600'],
          ['Shareholders’ equity (share capital + reserves)', '400'],
        ],
        '5,000 = 4,600 + 400. A bank’s biggest liability is the money depositors have placed with it.',
      ),
      h('2. Income statement (profit or loss statement)'),
      p('The income statement shows performance **over a period** — how much the company earned and spent.'),
      table(
        ['Line', 'Meaning for a bank'],
        [
          ['Interest income', 'Interest earned on loans and investments'],
          ['− Interest expense', 'Interest paid to depositors'],
          ['= Net interest income', 'The core earnings of a bank'],
          ['+ Fees and other income', 'Commissions, remittance, card fees, etc.'],
          ['− Operating expenses and impairment (loan-loss) charges', 'Staff costs, rent, provisions for bad loans'],
          ['− Tax', 'Corporate income tax'],
          ['= Net profit', 'Profit belonging to shareholders — NPR 50 crore for our example bank'],
        ],
      ),
      h('3. Cash flow statement'),
      p('Profit is not the same as cash. The cash flow statement shows where cash actually came from and went:'),
      list([
        '**Operating activities** — cash from the main business.',
        '**Investing activities** — buying or selling assets and investments.',
        '**Financing activities** — issuing shares, borrowing, paying dividends.',
      ]),
      tip('A company that reports profits year after year but rarely generates cash from operations deserves a closer look — its profits may not be as solid as they seem.'),
      h('Other things to check'),
      list([
        '**Distributable profit** — profit available for dividends after required reserves.',
        '**Non-performing loans (NPL)** for banks — the share of loans not being repaid.',
        '**Capital adequacy** for banks — whether the bank has enough capital as required by Nepal Rastra Bank.',
        '**Auditor’s opinion and notes** in the annual report.',
      ]),
      p(bankNote),
      warning('Quarterly figures are usually unaudited and may be revised. Compare several quarters and the audited annual report before drawing conclusions.'),
    ],
    keyTerms: [
      { term: 'Fundamental analysis', definition: 'Judging a company’s value from its financial performance and position.' },
      { term: 'Balance sheet', definition: 'A statement of assets, liabilities and equity on a specific date.' },
      { term: 'Income statement', definition: 'A statement of income, expenses and profit over a period.' },
      { term: 'Cash flow statement', definition: 'A statement showing cash coming in and going out from operating, investing and financing activities.' },
      { term: 'Shareholders’ equity', definition: 'Total assets minus total liabilities; also called net worth.' },
    ],
    keyTakeaways: [
      'Fundamental analysis studies a company’s real business performance.',
      'The balance sheet shows what a company owns and owes: Assets = Liabilities + Equity.',
      'The income statement shows profit over a period; the cash flow statement shows real cash movements.',
      'NEPSE companies publish quarterly (unaudited) and annual (audited) reports.',
    ],
    related: ['eps', 'roe', 'book-value-per-share'],
  },

  // ------------------------------------------------------------------ 2
  {
    order: 2,
    slug: 'eps',
    title: 'Earnings Per Share (EPS)',
    estimatedMinutes: 7,
    summary:
      'Calculate EPS, understand annualised quarterly EPS used in Nepal, and see how bonus shares change EPS.',
    blocks: [
      h('What is EPS?'),
      p(
        '**Earnings Per Share (EPS)** tells you how much profit the company earned for **each share**. It lets you compare profitability between companies of different sizes.',
      ),
      formula('Earnings Per Share', 'EPS = (Net profit − Preference dividends) ÷ Number of ordinary shares', 'Most Nepali companies have no preference shares, so EPS = Net profit ÷ Shares.'),
      example('EPS of our example bank', 'Everest Commercial Bank earned NPR 50 crore with 2 crore shares.\nEPS = 50,00,00,000 ÷ 2,00,00,000 = **NPR 25 per share**.'),
      h('Annualised EPS in quarterly reports'),
      p(
        'Quarterly reports in Nepal often show **annualised EPS** — the EPS so far, scaled up to a full year. This helps compare quarters, but it assumes the rest of the year will be just as profitable.',
      ),
      formula('Annualised EPS', 'Annualised EPS = EPS for the period × (4 ÷ number of quarters reported)'),
      example(
        'Second-quarter report',
        'After two quarters (six months), the bank’s EPS is NPR 13. Annualised EPS = 13 × (4 ÷ 2) = **NPR 26**. If the second half of the year is weaker, the final EPS could be lower than 26.',
      ),
      h('How bonus shares affect EPS'),
      p(
        'When a company issues bonus shares, profit is shared among **more** shares, so EPS falls even though the business has not changed. This is called **dilution**.',
      ),
      example(
        'After a 10% bonus',
        'Before the bonus: 2 crore shares, EPS = NPR 25.\nA 10% bonus adds 20 lakh shares → 2.2 crore shares.\nWith the same NPR 50 crore profit, EPS = 50 crore ÷ 2.2 crore = **NPR 22.73**.\nAn investor who held 100 shares now holds 110 — total earnings attributable to them are unchanged (100 × 25 = 110 × 22.73 ≈ NPR 2,500).',
      ),
      h('Using EPS well'),
      list([
        'Look at the **trend** over several years — steadily rising EPS is a good sign.',
        'Compare EPS **growth**, not just the level, between companies.',
        'Check whether profit came from the core business or from one-time gains (for example selling a building).',
        'EPS alone does not tell you if a share is cheap or expensive — for that, combine it with price in the P/E ratio.',
      ]),
      p(bankNote),
      tip('A rising EPS together with a rising number of shares (from bonus or right issues) shows genuine growth: the company is earning more even after spreading profit over more shares.'),
    ],
    keyTerms: [
      { term: 'EPS', definition: 'Earnings Per Share — net profit divided by the number of shares.' },
      { term: 'Annualised EPS', definition: 'EPS for part of a year scaled up to a full year.' },
      { term: 'Dilution', definition: 'A fall in EPS or ownership percentage because more shares were issued.' },
    ],
    keyTakeaways: [
      'EPS = Net profit ÷ Number of shares; it shows profit per share.',
      'Quarterly reports in Nepal often show annualised EPS, which assumes the year continues at the same pace.',
      'Bonus shares reduce EPS because profit is spread over more shares.',
      'Look at EPS trends and the quality of profit, not one number alone.',
    ],
    related: ['pe-ratio', 'financial-statements', 'dividend-yield'],
  },

  // ------------------------------------------------------------------ 3
  {
    order: 3,
    slug: 'pe-ratio',
    title: 'Price-to-Earnings (P/E) Ratio',
    estimatedMinutes: 8,
    summary:
      'Use the P/E ratio to judge how expensive a share is relative to its earnings, compare companies within a sector, and avoid common traps.',
    blocks: [
      h('What is the P/E ratio?'),
      p(
        'The **Price-to-Earnings (P/E) ratio** shows how many rupees investors are paying for **each rupee of yearly profit**. It is the most widely used valuation ratio.',
      ),
      formula('P/E ratio', 'P/E = Market price per share ÷ EPS'),
      example('P/E of our example bank', 'Market price = NPR 500, EPS = NPR 25.\nP/E = 500 ÷ 25 = **20**. Investors are paying NPR 20 for every NPR 1 of annual profit.'),
      p(
        'The inverse of P/E is the **earnings yield**: EPS ÷ Price = 25 ÷ 500 = 5%. You can compare this roughly with a fixed-deposit rate to see how much profit the share “earns” on its price.',
      ),
      h('High or low P/E?'),
      table(
        ['P/E', 'Possible meaning'],
        [
          ['Low compared with peers', 'The share may be undervalued — or the market expects profits to fall'],
          ['High compared with peers', 'Investors expect strong growth — or the share may be overvalued'],
          ['Negative / not available', 'The company made a loss; P/E is not meaningful'],
        ],
      ),
      h('Compare within the same sector'),
      p('Different sectors normally trade at different P/E levels. Compare a bank with other banks, a hydropower company with other hydropower companies.'),
      example(
        'Two banks',
        'Bank A: price NPR 500, EPS NPR 25 → P/E = **20**.\nBank B: price NPR 400, EPS NPR 32 → P/E = **12.5**.\nBank B is cheaper per rupee of profit. Before buying, check why: Is its profit sustainable? Are its bad loans rising? A low P/E is a reason to investigate, not a reason to buy.',
      ),
      h('Common traps'),
      list([
        '**Annualised EPS** in early quarters can make P/E look lower than it will really be.',
        '**One-time gains** inflate EPS and make P/E look artificially low.',
        '**Hydropower companies under construction** may have no profit, so P/E cannot be used.',
        '**Cyclical businesses** often look cheapest (low P/E) at the top of their profit cycle.',
      ]),
      p(bankNote),
      tip('Use P/E together with growth. A company with P/E 25 whose EPS grows 25% a year may be better value than one with P/E 12 whose EPS is shrinking.'),
    ],
    keyTerms: [
      { term: 'P/E ratio', definition: 'Market price divided by EPS; how much investors pay per rupee of profit.' },
      { term: 'Earnings yield', definition: 'EPS divided by price — the inverse of P/E, shown as a percentage.' },
      { term: 'Valuation', definition: 'Estimating whether a share is cheap or expensive relative to its fundamentals.' },
    ],
    keyTakeaways: [
      'P/E = Price ÷ EPS; it shows how much investors pay for each rupee of profit.',
      'Compare P/E only with companies in the same sector.',
      'A low P/E needs investigation — it can signal value or trouble.',
      'P/E is meaningless when the company has losses.',
    ],
    related: ['eps', 'book-value-per-share', 'roe'],
  },

  // ------------------------------------------------------------------ 4
  {
    order: 4,
    slug: 'roe',
    title: 'Return on Equity (ROE)',
    estimatedMinutes: 7,
    summary:
      'Measure how efficiently a company turns shareholders’ money into profit with ROE, and understand how leverage affects it.',
    blocks: [
      h('What is ROE?'),
      p(
        '**Return on Equity (ROE)** shows how much profit the company generates for every rupee that shareholders have invested in it (share capital plus retained profits). It measures how well management uses owners’ money.',
      ),
      formula('Return on Equity', 'ROE (%) = Net profit ÷ Shareholders’ equity × 100', 'Average equity for the year is often used for accuracy.'),
      example('ROE of our example bank', 'Net profit = NPR 50 crore. Shareholders’ equity = NPR 400 crore.\nROE = 50 ÷ 400 × 100 = **12.5%**.\nFor every NPR 100 of shareholders’ money, the bank earned NPR 12.50 in a year.'),
      h('What is a good ROE?'),
      list([
        'Compare with **other companies in the same sector** and with the company’s own history.',
        'Compare with what shareholders could earn elsewhere — if ROE is persistently below fixed-deposit rates, the business is not creating much value.',
        'A **stable or rising** ROE over several years is more valuable than one very high year.',
      ]),
      h('ROE and leverage'),
      p(
        'ROE can be raised by earning more profit — or by using more **borrowed money (leverage)**. Banks are highly leveraged because most of their money comes from depositors, which is why their ROE is much higher than their ROA.',
      ),
      formula('ROE breakdown', 'ROE = ROA × Equity multiplier,  where Equity multiplier = Total assets ÷ Equity'),
      example(
        'Connecting ROE and ROA',
        'Our bank: ROA = 1% (see the ROA lesson) and Equity multiplier = 5,000 ÷ 400 = 12.5.\nROE = 1% × 12.5 = **12.5%** — the same answer as above.',
      ),
      warning('A very high ROE caused mainly by heavy borrowing also means higher risk. For banks, check capital adequacy and non-performing loans alongside ROE.'),
      p(bankNote),
    ],
    keyTerms: [
      { term: 'ROE', definition: 'Return on Equity — net profit as a percentage of shareholders’ equity.' },
      { term: 'Leverage', definition: 'Using borrowed money (for banks, deposits) to finance assets.' },
      { term: 'Equity multiplier', definition: 'Total assets divided by equity; a measure of leverage.' },
    ],
    keyTakeaways: [
      'ROE = Net profit ÷ Shareholders’ equity; it measures how well owners’ money is used.',
      'Compare ROE within a sector and over several years.',
      'ROE = ROA × Equity multiplier, so leverage can raise ROE — and risk.',
    ],
    related: ['roa', 'financial-statements', 'book-value-per-share'],
  },

  // ------------------------------------------------------------------ 5
  {
    order: 5,
    slug: 'roa',
    title: 'Return on Assets (ROA)',
    estimatedMinutes: 6,
    summary:
      'Measure how efficiently a company uses all its assets to generate profit, and why ROA looks very different for banks and other sectors.',
    blocks: [
      h('What is ROA?'),
      p(
        '**Return on Assets (ROA)** shows how much profit a company earns for every rupee of assets it controls — whether those assets were financed by shareholders or by borrowing.',
      ),
      formula('Return on Assets', 'ROA (%) = Net profit ÷ Total assets × 100'),
      example('ROA of our example bank', 'Net profit = NPR 50 crore. Total assets = NPR 5,000 crore.\nROA = 50 ÷ 5,000 × 100 = **1%**.'),
      h('Why bank ROA looks small'),
      p(
        'Banks hold huge assets (mostly loans) financed largely by deposits, so their ROA is usually low — often around 1–2% — while their ROE can be much higher. A manufacturing or hydropower company with fewer borrowed funds will usually show a higher ROA.',
      ),
      table(
        ['Sector (general pattern)', 'Assets', 'Typical ROA'],
        [
          ['Commercial banks', 'Very large, mostly loans financed by deposits', 'Low (around 1–2%)'],
          ['Hydropower', 'Large fixed plant and equipment', 'Varies widely; low during construction'],
          ['Manufacturing / trading', 'Factories, inventory, receivables', 'Often higher than banks'],
        ],
        'Only compare ROA between similar businesses.',
      ),
      h('ROA versus ROE'),
      table(
        ['', 'ROE', 'ROA'],
        [
          ['Measures profit relative to', 'Shareholders’ equity', 'All assets'],
          ['Affected by borrowing?', 'Yes — rises with leverage', 'Much less'],
          ['Everest Commercial Bank', '12.5%', '1%'],
        ],
      ),
      tip('If two banks have similar ROE but one has a clearly higher ROA, the higher-ROA bank is earning its returns more efficiently and with less reliance on leverage.'),
      p(bankNote),
    ],
    keyTerms: [
      { term: 'ROA', definition: 'Return on Assets — net profit as a percentage of total assets.' },
      { term: 'Total assets', definition: 'Everything a company owns or controls that has value.' },
    ],
    keyTakeaways: [
      'ROA = Net profit ÷ Total assets; it measures how efficiently assets produce profit.',
      'Banks naturally have low ROA because their assets are financed mostly by deposits.',
      'Use ROA with ROE to see how much of the return comes from leverage.',
    ],
    related: ['roe', 'financial-statements', 'pe-ratio'],
  },

  // ------------------------------------------------------------------ 6
  {
    order: 6,
    slug: 'book-value-per-share',
    title: 'Book Value per Share',
    estimatedMinutes: 6,
    summary:
      'Find the accounting value behind each share (BVPS), use the Price-to-Book ratio, and learn when book value is most useful.',
    blocks: [
      h('What is book value per share?'),
      p(
        '**Book Value per Share (BVPS)** is the shareholders’ equity divided by the number of shares. It is the accounting value of each share — roughly what each share would receive if the company sold all its assets at their book values and paid off all its debts.',
      ),
      formula('Book Value per Share', 'BVPS = (Shareholders’ equity − Preference share capital) ÷ Number of ordinary shares'),
      example('BVPS of our example bank', 'Shareholders’ equity = NPR 400 crore. Shares = 2 crore.\nBVPS = 400 crore ÷ 2 crore = **NPR 200**.\nEach share has NPR 200 of net worth behind it, while its face value is only NPR 100 — the difference comes from reserves and retained profits built up over the years.'),
      h('Price-to-Book (P/B) ratio'),
      formula('Price-to-Book', 'P/B = Market price ÷ BVPS'),
      example('P/B of our example bank', 'Market price = NPR 500, BVPS = NPR 200.\nP/B = 500 ÷ 200 = **2.5**. Investors pay NPR 2.50 for every NPR 1 of book value.'),
      table(
        ['P/B', 'Possible meaning'],
        [
          ['Below 1', 'Price is below the accounting value — possibly undervalued, or assets may be overstated / the business is struggling'],
          ['Around 1–3', 'Common range for many financial institutions'],
          ['Very high', 'Investors expect strong future profits, or the share is expensive'],
        ],
        'General guidance only; compare within the same sector.',
      ),
      h('When is book value most useful?'),
      list([
        '**Banks and financial institutions** — their assets (loans, investments) are close to market value, so book value is meaningful.',
        '**Asset-heavy businesses** — for example hydropower plants.',
        'Less useful for companies whose value comes from brands, technology or people, which are not fully recorded on the balance sheet.',
      ]),
      tip('BVPS that grows year after year (even after paying dividends) shows the company is retaining and building real value for shareholders.'),
      p(bankNote),
    ],
    keyTerms: [
      { term: 'Book value per share (BVPS)', definition: 'Shareholders’ equity divided by the number of shares.' },
      { term: 'P/B ratio', definition: 'Market price divided by book value per share.' },
      { term: 'Retained earnings', definition: 'Profits kept in the company instead of being paid as dividends.' },
    ],
    keyTakeaways: [
      'BVPS = Shareholders’ equity ÷ Number of shares.',
      'P/B = Price ÷ BVPS shows how much investors pay for each rupee of net worth.',
      'Book value is most meaningful for banks and asset-heavy companies.',
      'Growing BVPS indicates the company is building shareholder value.',
    ],
    related: ['roe', 'pe-ratio', 'financial-statements'],
  },

  // ------------------------------------------------------------------ 7
  {
    order: 7,
    slug: 'dividend-yield',
    title: 'Dividend Yield',
    estimatedMinutes: 7,
    summary:
      'Calculate dividend yield and payout ratio, understand how Nepali dividends are quoted as a percentage of face value, and why yield must be judged on market price.',
    blocks: [
      h('Dividends in Nepal are quoted on face value'),
      p(
        'When a Nepali company announces a “15% cash dividend”, it means 15% of the **face value** (NPR 100), i.e. **NPR 15 per share** — not 15% of the market price. To know your real income return, you must compare the dividend with the **market price**. That is the **dividend yield**.',
      ),
      formula('Dividend yield', 'Dividend yield (%) = Cash dividend per share ÷ Market price per share × 100'),
      example(
        'Dividend yield of our example bank',
        'Cash dividend = 15% of NPR 100 = NPR 15 per share. Market price = NPR 500.\nDividend yield = 15 ÷ 500 × 100 = **3%**.\nThe headline “15% dividend” is only a 3% income return for someone buying at today’s price.',
      ),
      h('Payout ratio'),
      formula('Dividend payout ratio', 'Payout ratio (%) = Dividend per share ÷ EPS × 100'),
      example('Payout of our example bank', 'Dividend per share = NPR 15, EPS = NPR 25.\nPayout ratio = 15 ÷ 25 × 100 = **60%**. The bank pays out 60% of its profit and keeps 40% to grow.'),
      list([
        'A very **high payout** (close to or above 100%) may not be sustainable.',
        'A **low payout** means the company is retaining profit to grow — fine if it uses that money well.',
      ]),
      h('Bonus shares and cash dividends'),
      p(
        'Many Nepali companies declare **bonus shares** together with a small cash dividend. Bonus shares are not cash and are not included in dividend yield. Part of the cash dividend is often used to pay the tax due on the bonus shares, so check how much cash you will actually receive.',
      ),
      table(
        ['Announcement', 'What you receive on 100 shares'],
        [
          ['15% cash dividend', 'NPR 1,500 before tax'],
          ['10% bonus share', '10 extra shares (price adjusts down after book closure)'],
          ['10% bonus + 0.53% cash (for tax)', '10 extra shares; the small cash amount covers the tax on the bonus'],
        ],
        'Illustrative structures. At the time of writing, dividends to individuals are taxed at 5% at source — confirm current rules.',
      ),
      h('Using dividend yield sensibly'),
      list([
        'Compare yield with fixed-deposit rates and with other shares in the same sector.',
        'Look for a **history** of steady dividends, not one generous year.',
        'A very high yield can mean the price has fallen because the market expects dividends to be cut.',
        'Remember the **book-closure date**: you must hold the shares before it to receive the dividend.',
      ]),
      p(bankNote),
      warning('Buying just before book closure to “catch” a dividend rarely creates free money — the price usually adjusts after book closure, and you pay tax on the dividend.'),
    ],
    keyTerms: [
      { term: 'Dividend yield', definition: 'Cash dividend per share as a percentage of the market price.' },
      { term: 'Payout ratio', definition: 'The share of profit (EPS) paid out as dividends.' },
      { term: 'Book closure', definition: 'The date that decides which shareholders receive the announced dividend.' },
    ],
    keyTakeaways: [
      'Nepali dividends are quoted as a percentage of the NPR 100 face value.',
      'Dividend yield = Cash dividend ÷ Market price; it shows your real income return.',
      'Payout ratio = Dividend ÷ EPS; very high payouts may not last.',
      'Bonus shares are not cash and are not part of dividend yield.',
    ],
    related: ['eps', 'pe-ratio', 'what-are-shares'],
  },
];
