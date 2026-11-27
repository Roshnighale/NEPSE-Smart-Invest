/*
 * Pages that are planned but NOT built yet.
 * Each one shows an honest "Planned for Phase N" page instead of fake features.
 * When a phase is finished, its entries are removed from this list and real
 * pages are added in AppRoutes.jsx.
 *
 * access: 'user'  -> must be logged in
 *         'admin' -> must be an administrator
 *         (none)  -> public
 */
export const plannedPages = [
  // ---- Phase 4: Dashboard ----
  {
    path: '/dashboard',
    access: 'user',
    title: 'My dashboard',
    phase: 4,
    summary: 'Your learning and virtual trading progress in one place.',
    features: ['Learning progress by category', 'Portfolio value and profit/loss', 'Recent trades and watchlist snapshot'],
  },

  // ---- Phase 5: Learning lessons (catalogue is already browsable) ----
  {
    path: '/glossary',
    title: 'Financial glossary',
    phase: 5,
    summary: 'A searchable A–Z glossary of NEPSE and investment terms.',
    features: ['Search by term', 'Simple definitions with Nepal examples', 'Links to related lessons'],
  },

  // ---- Phase 6: Companies ----
  {
    path: '/companies',
    title: 'NEPSE Company Explorer',
    phase: 6,
    summary: 'Browse NEPSE-listed companies from the stored educational dataset.',
    features: ['Search by name or symbol', 'Filter by sector', 'Company profile with historical price chart'],
  },
  {
    path: '/companies/:symbol',
    title: 'Company profile',
    phase: 6,
    summary: 'Company information, historical prices and available financial data.',
    features: ['Interactive price chart', 'OHLCV history table', 'Dataset source and date'],
  },
  {
    path: '/compare',
    title: 'Compare companies',
    phase: 6,
    summary: 'Compare 2–4 companies side by side.',
    features: ['Comparison table', 'Normalised price chart'],
  },
  {
    path: '/announcements',
    title: 'Announcements',
    phase: 11,
    summary: 'Platform news and updates published by administrators.',
    features: ['Latest announcements', 'Managed from the admin panel'],
  },

  // ---- Phase 7 & 8: Analysis ----
  {
    path: '/analysis/technical',
    title: 'Technical analysis',
    phase: 7,
    summary: 'Apply technical indicators to historical NEPSE price data.',
    features: ['MA and EMA', 'RSI', 'MACD', 'Bollinger Bands', 'Formula and explanation for each indicator'],
  },
  {
    path: '/analysis/fundamental',
    title: 'Fundamental analysis',
    phase: 8,
    summary: 'Calculate financial ratios from stored company financial data.',
    features: ['EPS, P/E, ROE, ROA', 'Book Value per Share, Dividend Yield', 'Clear labels when data is missing'],
  },

  // ---- Phase 9 & 10: Trading ----
  {
    path: '/trade',
    access: 'user',
    title: 'Virtual trading',
    phase: 9,
    summary: 'Buy and sell NEPSE shares with simulated money — no real money involved.',
    features: ['NPR 1,00,000 starting virtual capital', 'Server-side validation of cash and quantity', 'Fee preview before confirming'],
  },
  {
    path: '/portfolio',
    access: 'user',
    title: 'My virtual portfolio',
    phase: 10,
    summary: 'Track holdings, profit/loss and asset allocation.',
    features: ['Holdings with average price', 'Realised and unrealised profit/loss', 'Allocation and performance charts'],
  },
  {
    path: '/transactions',
    access: 'user',
    title: 'Transaction history',
    phase: 10,
    summary: 'Every virtual buy and sell you have made.',
    features: ['Filter by company and type', 'Fees and totals for each trade'],
  },
  {
    path: '/watchlist',
    access: 'user',
    title: 'My watchlist',
    phase: 10,
    summary: 'Keep an eye on companies you are interested in.',
    features: ['Add and remove companies', 'Latest stored price and change'],
  },
  {
    path: '/journal',
    access: 'user',
    title: 'Trading journal',
    phase: 10,
    summary: 'Write down why you traded and what you learned.',
    features: ['Create, edit and delete entries', 'Record reasons, observations and lessons'],
  },

  // ---- Phase 11: Calculators & Admin ----
  {
    path: '/calculators',
    title: 'Investment calculators',
    phase: 11,
    summary: 'Simple tools to plan and review investments.',
    features: ['Brokerage and transaction cost estimator', 'Profit and loss calculator', 'Percentage return calculator', 'Investment amount calculator'],
  },
  {
    path: '/admin',
    access: 'admin',
    title: 'Admin panel',
    phase: 11,
    summary: 'Administrator tools for managing the platform.',
    features: ['Dashboard statistics', 'User management', 'Lesson, company and announcement management'],
  },
];
