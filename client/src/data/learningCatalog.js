/*
 * Learning catalogue (topic list only — no lesson content here).
 *
 * Phase 2: used by the Home page, topic bar and site search.
 * Phase 5: lesson CONTENT will be stored in MongoDB and loaded from the API.
 *          This list will then be replaced by the API response.
 */
export const learningCategories = [
  {
    slug: 'stock-market-basics',
    title: 'Stock Market Basics',
    shortTitle: 'Basics',
    level: 'Beginner',
    color: '#0b7a4b',
    description:
      'Understand what NEPSE is, how shares work, and the step-by-step process of opening a Demat account and buying your first share.',
    lessons: [
      { slug: 'what-is-the-stock-market', title: 'What is the Stock Market?', popular: true },
      { slug: 'introduction-to-nepse', title: 'Introduction to NEPSE', popular: true },
      { slug: 'what-are-shares', title: 'What are Shares?' },
      { slug: 'ipo-and-secondary-market', title: 'IPO and Secondary Market', popular: true },
      { slug: 'demat-account', title: 'Demat Account' },
      { slug: 'mero-share', title: 'Mero Share' },
      { slug: 'crn-and-c-asba', title: 'CRN and C-ASBA' },
      { slug: 'broker-and-tms', title: 'Broker and TMS' },
      { slug: 'how-to-buy-and-sell-shares', title: 'How to Buy and Sell Shares', popular: true },
    ],
  },
  {
    slug: 'investment-fundamentals',
    title: 'Investment Fundamentals',
    shortTitle: 'Investing',
    level: 'Beginner',
    color: '#2563c9',
    description:
      'Learn the core ideas every investor needs: types of investments, risk and return, diversification and choosing a strategy.',
    lessons: [
      { slug: 'types-of-investments', title: 'Types of Investments' },
      { slug: 'risk-and-return', title: 'Risk and Return', popular: true },
      { slug: 'diversification', title: 'Diversification' },
      { slug: 'investment-strategies', title: 'Investment Strategies' },
      { slug: 'long-term-vs-short-term-investing', title: 'Long-term vs Short-term Investing' },
    ],
  },
  {
    slug: 'technical-analysis',
    title: 'Technical Analysis',
    shortTitle: 'Technical',
    level: 'Intermediate',
    color: '#7c3aed',
    description:
      'Read price charts and use indicators such as Moving Averages, RSI, MACD and Bollinger Bands on historical NEPSE data.',
    lessons: [
      { slug: 'introduction-to-technical-analysis', title: 'Introduction to Technical Analysis' },
      { slug: 'candlestick-charts', title: 'Candlestick Charts', popular: true },
      { slug: 'support-and-resistance', title: 'Support and Resistance' },
      { slug: 'moving-average', title: 'Moving Average (MA)' },
      { slug: 'exponential-moving-average', title: 'Exponential Moving Average (EMA)' },
      { slug: 'rsi', title: 'Relative Strength Index (RSI)', popular: true },
      { slug: 'macd', title: 'MACD' },
      { slug: 'bollinger-bands', title: 'Bollinger Bands' },
    ],
  },
  {
    slug: 'fundamental-analysis',
    title: 'Fundamental Analysis',
    shortTitle: 'Fundamental',
    level: 'Intermediate',
    color: '#d97706',
    description:
      'Judge a company by its financial health using financial statements, EPS, P/E ratio, ROE, ROA, book value and dividend yield.',
    lessons: [
      { slug: 'financial-statements', title: 'Financial Statements' },
      { slug: 'eps', title: 'Earnings Per Share (EPS)', popular: true },
      { slug: 'pe-ratio', title: 'Price-to-Earnings (P/E) Ratio', popular: true },
      { slug: 'roe', title: 'Return on Equity (ROE)' },
      { slug: 'roa', title: 'Return on Assets (ROA)' },
      { slug: 'book-value-per-share', title: 'Book Value per Share' },
      { slug: 'dividend-yield', title: 'Dividend Yield' },
    ],
  },
  {
    slug: 'risk-management',
    title: 'Risk Management',
    shortTitle: 'Risk',
    level: 'Advanced',
    color: '#c62f2f',
    description:
      'Protect your capital: understand investment risks, size your positions sensibly and avoid the mistakes most beginners make.',
    lessons: [
      { slug: 'investment-risks', title: 'Investment Risks' },
      { slug: 'portfolio-diversification', title: 'Portfolio Diversification' },
      { slug: 'capital-management', title: 'Capital Management' },
      { slug: 'common-beginner-mistakes', title: 'Common Beginner Mistakes', popular: true },
    ],
  },
];

/** Total number of lessons across all categories. */
export const totalLessons = learningCategories.reduce((sum, c) => sum + c.lessons.length, 0);

/** Flat list of every lesson with its category attached (used by search). */
export const allLessons = learningCategories.flatMap((category) =>
  category.lessons.map((lesson) => ({
    ...lesson,
    categorySlug: category.slug,
    categoryTitle: category.title,
    level: category.level,
    path: `/learn/${category.slug}/${lesson.slug}`,
  })),
);

/** Lessons marked as popular for the Home page. */
export const popularLessons = allLessons.filter((lesson) => lesson.popular);
