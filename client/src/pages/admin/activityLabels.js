/** Human-readable names for activity-log actions (used by the admin pages). */
export const ACTION_LABELS = {
  REGISTER: 'Registered',
  LOGIN: 'Logged in',
  LOGIN_FAILED: 'Failed login',
  PASSWORD_RESET_REQUEST: 'Requested password reset',
  PASSWORD_RESET: 'Reset password',
  PASSWORD_CHANGE: 'Changed password',
  PROFILE_UPDATE: 'Updated profile',
  LESSON_COMPLETE: 'Completed a lesson',
  TRADE_BUY: 'Virtual buy',
  TRADE_SELL: 'Virtual sell',
  PORTFOLIO_RESET: 'Reset portfolio',
  WATCHLIST_ADD: 'Added to watchlist',
  JOURNAL_CREATE: 'Wrote journal entry',
  ADMIN_USER_UPDATE: 'Admin: changed a user',
  ADMIN_ANNOUNCEMENT_CREATE: 'Admin: created announcement',
  ADMIN_ANNOUNCEMENT_UPDATE: 'Admin: edited announcement',
  ADMIN_ANNOUNCEMENT_DELETE: 'Admin: deleted announcement',
};

export const actionLabel = (action) => ACTION_LABELS[action] || action;
