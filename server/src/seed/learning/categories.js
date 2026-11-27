/*
 * The five learning categories, in the order learners should follow them.
 * Slugs must match client/src/data/learningCatalog.js.
 */
module.exports = [
  {
    order: 1,
    slug: 'stock-market-basics',
    title: 'Stock Market Basics',
    level: 'Beginner',
    color: '#0b7a4b',
    description:
      'Understand what NEPSE is, how shares work, and the step-by-step process of opening a Demat account and buying your first share.',
  },
  {
    order: 2,
    slug: 'investment-fundamentals',
    title: 'Investment Fundamentals',
    level: 'Beginner',
    color: '#2563c9',
    description:
      'Learn the core ideas every investor needs: types of investments, risk and return, diversification and choosing a strategy.',
  },
  {
    order: 3,
    slug: 'technical-analysis',
    title: 'Technical Analysis',
    level: 'Intermediate',
    color: '#7c3aed',
    description:
      'Read price charts and use indicators such as Moving Averages, RSI, MACD and Bollinger Bands on historical NEPSE data.',
  },
  {
    order: 4,
    slug: 'fundamental-analysis',
    title: 'Fundamental Analysis',
    level: 'Intermediate',
    color: '#d97706',
    description:
      'Judge a company by its financial health using financial statements, EPS, P/E ratio, ROE, ROA, book value and dividend yield.',
  },
  {
    order: 5,
    slug: 'risk-management',
    title: 'Risk Management',
    level: 'Advanced',
    color: '#c62f2f',
    description:
      'Protect your capital: understand investment risks, size your positions sensibly and avoid the mistakes most beginners make.',
  },
];
