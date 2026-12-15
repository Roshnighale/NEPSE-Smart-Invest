# QA report — NEPSE Smart Invest

Date: 15 December 2026 · Tested commit `154187a` (local, `npm run dev:memory` + `npm run dev`) · Tester: QA pass by Claude

## Status after fixes (15 December 2026)

All 13 problems below were fixed and re-tested. Automated tests: **254 / 254 pass** (6 new); client lint and build clean.

| # | Fix | How it was verified |
|---|---|---|
| H1 | General API limit now counts **per logged-in account** (1,000 / 15 min), guests per IP (3,000 / 15 min); login/register count **only failed attempts**, per IP + email (10) and per IP (100); messages say how many minutes to wait; limits configurable with `RATE_LIMIT_USER` / `RATE_LIMIT_GUEST` | `tests/rateLimit.test.js`; live response headers `1000-in-15min` (user) and `3000-in-15min` (guest) |
| H2 | Holders can **sell** shares of a company an admin made inactive; buying it is refused; others get 404. Trade page offers it as "no longer listed — sell only" | new trading test; live: bought KTCL, deactivated, buy refused, sell succeeded, page note shown |
| M1 | Trade page empties the quantity after a successful order (no false red warning) | live: buy 100 ECBL → only the green message |
| M2 | Lesson editor asks before any in-site link is followed while there are unsaved changes | live: Cancel keeps the editor, OK leaves |
| M3 | CSV import rejects future dates (with a Nepali-date hint) and dates before 1993 | new market test |
| M4 | Market summary uses the trading day most companies share; reports `companiesOnOtherDays` | new market test; live summary 26 Nov 2026, 12 companies |
| M5 | Admin statistic cards wrap to fit (min 200 px each) | live at 1024 px: 3 per row, no overflow |
| L1 | Account-menu button has `aria-label` | live check |
| L2 | Company badges and watch button form one wrapping, aligned row | live at 375 px |
| L3 | Trading and analysis treat companies without prices as not found (404), like all public pages | updated trading, technical, fundamental tests |
| L4 | Transactions include `id` | new trading test |
| L5 | Stat-card values shrink slightly on narrow cards to stay on one line | live at 1024 px |
| L6 | Not a code issue: another project's start settings use the same ports. Run only one project at a time, or give that project different ports in its own settings | — |

The original findings follow.

## Summary

| Area | Result |
|---|---|
| Automated tests (`npm test`) | ✅ 248 / 248 pass |
| Lint / build / `npm audit` (server and client) | ✅ clean, main bundle 476 KB, 0 vulnerabilities |
| Guest pages (21 routes) desktop + mobile 375 px | ✅ load, no console errors, no sideways scrolling (one cosmetic issue) |
| Logged-in pages (dashboard, trade, transactions, portfolio, watchlist, journal, profile) | ✅ load with correct empty states and data |
| Trading maths (buy 100, sell 40 ECBL) | ✅ fees, net amount, realized P/L and "max you can buy" all correct |
| Access control | ✅ guests redirected to login; normal user gets 403 on admin pages |
| Admin pages (9 routes), lesson editor live preview and validation | ✅ work (one layout issue) |
| **Problems found** | **2 high · 5 medium · 6 low** |

---

## High

### H1. API rate limit locks out normal use, and is shared by everyone on the same network
- **Where:** `server/src/middleware/rateLimiters.js` (`apiLimiter`: 300 requests per 15 minutes **per IP address**), applied to all `/api` routes in `server/src/app.js`.
- **Seen:** after browsing ~150 pages, every page shows **"Too many requests. Please slow down."** (HTTP 429) for up to 15 minutes, including the admin panel.
- **Why it matters:** each page makes 2–6 API calls, so an active learner or admin reaches 300 quickly. During a user test or viva, everyone in the same lab/Wi-Fi shares one public IP, so **all participants are blocked together**.
- **Fix:** raise the general limit (e.g. 1,000–2,000 per 15 min) or limit per logged-in user instead of per IP; keep the strict limits on login/register/reset; show a friendlier message with the waiting time.

### H2. Users can't sell shares of a company the admin made inactive
- **Where:** `server/src/services/tradingService.js` → `findTradableCompany()` only finds companies with `isActive: true`, for **both buy and sell**. The admin is told to "mark inactive instead of deleting".
- **Effect:** anyone holding that company keeps the shares forever (sell returns 404 "Company not found"), and their portfolio still counts them.
- **Fix:** allow SELL (but not BUY) for inactive companies the user holds, or block deactivation while users hold the company (as price deletion already does).

## Medium

### M1. Trade page shows a red error right after a successful buy
- **Where:** `client/src/pages/trading/TradePage.jsx`.
- **Seen:** buy 100 ECBL → green "Virtual order completed" **and** red "Not enough virtual cash … You can buy at most 99 shares", because the quantity stays at 100 after the order.
- **Fix:** clear the quantity (or the preview) after a successful order.

### M2. Lesson editor loses unsaved changes without warning when using the menus
- **Where:** `client/src/pages/admin/AdminLessonEditorPage.jsx`: only the "← Back to lessons" button and closing the tab ask for confirmation. Clicking the admin sidebar, the top menu or any link discards the work silently.
- **Fix:** block in-app navigation while there are unsaved changes (React Router blocking needs a data router; or confirm on admin sidebar/menu links).

### M3. CSV price import accepts dates in the future
- **Where:** `server/src/services/priceImportService.js` → `parsePriceCsv()` checks the format but not that the date is not in the future.
- **Effect:** a typo like `2062-11-26` (BS year typed as AD) becomes the "latest price", and trades execute at it.
- **Fix:** reject dates after today (and suspiciously old dates, e.g. before 2000) with a line-numbered error.

### M4. Home-page market summary will break once real prices are uploaded
- **Where:** `server/src/controllers/marketController.js` → only companies whose last day equals the single newest day in the whole database are included.
- **Effect:** if NABIL prices are uploaded up to a later date than the sample data (26 Nov 2026), the "top gainers/losers" summary shows only NABIL and drops all other companies.
- **Fix:** build the summary per dataset (sample vs real), or use each company's own latest day and state the dates.

### M5. Admin dashboard cards squeeze and overflow on laptop widths (~1000–1100 px)
- **Where:** admin dashboard stat cards (`client/src/styles/admin.css` / dashboard grid).
- **Seen:** four cards per row beside the 220 px sidebar: labels wrap word by word and the last card spills past the screen edge (horizontal scroll).
- **Fix:** use `grid-template-columns: repeat(auto-fit, minmax(200px, 1fr))` for the admin stats, or switch to 2 columns below ~1200 px.

## Low

| # | Problem | Where | Fix |
|---|---|---|---|
| L1 | Account-menu button has **no accessible name** on small screens (name hidden, avatar `aria-hidden`) | `client/src/components/layout/UserMenu.jsx` | add `aria-label="Account menu"` |
| L2 | "Log in to watch" button wraps onto its own line with an odd indent on phones | company page header (`CompanyPage.jsx` / `market.css`) | let the badge row wrap with consistent gap |
| L3 | Trading a hidden company returns 422 "NABIL has no price data…", revealing it exists, while every other public endpoint returns 404 | `tradingService.findTradableCompany` | use the same visible-company rule (404) |
| L4 | Transactions API returns `_id`, all other APIs return `id` | `tradingService.listTransactions` | also return `id` |
| L5 | Trade/portfolio stat cards wrap "NPR 1,00,000.00" over two lines at ~1024 px | stat cards | slightly smaller value font or wider min card width |
| L6 | Development setup: `.claude/launch.json` now also starts another project ("loksewa app") on the **same ports 5000/5173**, so the two can't run at the same time | `.claude/launch.json` | give one project different ports |

## Tested and working

- Registration, login redirects, protected routes, 403 for non-admins, profile update.
- Learning: categories, lessons, previous/next, mark complete → dashboard shows 1/33.
- Company explorer: 12 companies with data; hidden companies → 404; sector filter; compare; technical and fundamental analysis with dataset notices.
- Trading: preview = execution; buy 100 → NPR 50,187.50 (brokerage 180, SEBON 7.50); sell 40 → net 19,900 (brokerage 72, SEBON 3, DP 25), realized −175; overselling, zero quantity and hidden companies refused.
- Portfolio reset clears holdings/transactions, keeps journal entries and safely unlinks deleted trades.
- Watchlist add / duplicate refused; journal create with and without a trade link.
- Admin: dashboard, users, lessons, lesson editor live preview + validation, companies, company data (sample and real), announcements, activity log.
- Mobile (375 px): 12 key pages, no sideways scrolling.

## Test data left in the local dev database

A QA account (`qa.user.…@example.test`, promoted to admin for testing) with a few journal entries, one watchlist item, one completed lesson and activity-log entries. It exists only in the local `server/.devdb` database, not on GitHub or online.
