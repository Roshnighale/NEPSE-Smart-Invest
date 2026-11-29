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
  {
    path: '/announcements',
    title: 'Announcements',
    phase: 11,
    summary: 'Platform news and updates published by administrators.',
    features: ['Latest announcements', 'Managed from the admin panel'],
  },

  // ---- Phase 10: Portfolio, watchlist, journal ----
  {
    path: '/portfolio',
    access: 'user',
    title: 'My virtual portfolio',
    phase: 10,
    summary: 'Track holdings, profit/loss and asset allocation.',
    features: ['Holdings with average price', 'Realised and unrealised profit/loss', 'Allocation and performance charts'],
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
