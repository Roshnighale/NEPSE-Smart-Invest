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
