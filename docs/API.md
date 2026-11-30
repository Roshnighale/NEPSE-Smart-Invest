# NEPSE Smart Invest — REST API Reference

Base URL (development): `http://localhost:5000/api`

All responses are JSON:

```json
{ "success": true,  "message": "...", "...data": "..." }
{ "success": false, "message": "Reason", "errors": [{ "field": "email", "message": "..." }] }
```

Protected routes need the header `Authorization: Bearer <token>` (the token is returned by register/login).

## Health

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | Server and database status |

## Authentication (Phase 3)

| Method | Path | Access | Body | Success |
|---|---|---|---|---|
| POST | `/auth/register` | Public | `fullName, email, password, phone?` | 201 `{ token, user }` |
| POST | `/auth/login` | Public | `email, password` | 200 `{ token, user }` |
| GET | `/auth/me` | User | — | 200 `{ user }` |
| POST | `/auth/forgot-password` | Public | `email` | 200 generic message (same for unknown emails) |
| POST | `/auth/reset-password/:token` | Public | `password` | 200 message |

## Current user (Phase 3)

| Method | Path | Access | Body | Success |
|---|---|---|---|---|
| PATCH | `/users/me` | User | `fullName?, phone?` | 200 `{ user }` |
| PATCH | `/users/me/password` | User | `currentPassword, newPassword` | 200 `{ token, user }` (new token) |

## Dashboard (Phase 4)

| Method | Path | Access | Success |
|---|---|---|---|
| GET | `/dashboard` | User | 200 `{ dashboard: { account, recentActivity } }` |

- `account`: `fullName, role, memberSince, lastLoginAt, loginCount` (logins + registration), `profileComplete`
- `learning`: the same summary as `GET /learn/progress`
- `trading`: `cash, marketValue, totalValue, initialCapital, totalReturn, totalReturnPct, realizedPL, unrealizedPL, holdingsCount, topHoldings, tradeCount`
- `watchlistCount` and `journal: { count, latest }`
- `recentActivity`: the user's own last 8 activity-log entries (`action, details, createdAt`), newest first. IP addresses are never returned.

## Learning module (Phase 5)

| Method | Path | Access | Success |
|---|---|---|---|
| GET | `/learn/categories` | Public (extra data if logged in) | 200 `{ totalLessons, categories: [{ title, slug, level, color, lessons: [{ id, title, slug, path, estimatedMinutes, completed? }], completedCount? }] }` |
| GET | `/learn/lessons/:categorySlug/:lessonSlug` | Public (extra data if logged in) | 200 `{ lesson, category, prev, next, totalLessons, isCompleted }` |
| GET | `/learn/progress` | User | 200 `{ progress: { totalLessons, completedCount, percent, byCategory, nextLesson, recentlyCompleted } }` |
| POST | `/learn/progress/:lessonId` | User | 200 mark lesson completed (no duplicates), returns updated progress |
| DELETE | `/learn/progress/:lessonId` | User | 200 mark lesson not completed, returns updated progress |

- `isCompleted` is `null` for guests, `true/false` for logged-in users.
- `prev` / `next` follow the whole curriculum in order (they cross into the next category).
- Lesson content is an array of **blocks** (`heading, paragraph, list, steps, table, example, tip, warning, formula`). It is rendered by React as text — never as raw HTML — so stored content cannot inject scripts.

## Glossary (Phase 5)

| Method | Path | Access | Query | Success |
|---|---|---|---|---|
| GET | `/glossary` | Public | `q` (search text, max 50 chars), `letter` (A–Z) | 200 `{ count, lettersWithTerms, terms: [{ term, definition, example, relatedLesson }] }` |

Search text is escaped before being used in a database query (no regex injection).

## Site search (Phase 5)

| Method | Path | Access | Query | Success |
|---|---|---|---|---|
| GET | `/search` | Public | `q` (2–50 characters) | 200 `{ query, categories, lessons, glossary }` |

- Matches the start of words in category titles/descriptions, lesson titles, summaries and key terms, and glossary terms.
- Lessons whose title matches are listed first, then in curriculum order (maximum 20 lessons, 10 glossary terms).
- 400 if `q` is shorter than 2 or longer than 50 characters. Company search is added in Phase 6.

## Companies and market data (Phase 6)

All prices come from stored historical datasets. "Latest" means the last day stored in the dataset, never live data. Every response that contains prices also returns `datasets: [{ name, source, isSample, coverageFrom, coverageTo, lastUpdated }]` so the UI can label the data.

| Method | Path | Access | Query | Success |
|---|---|---|---|---|
| GET | `/companies` | Public | `q` (name or symbol), `sector` | 200 `{ count, companies: [{ symbol, name, sector, isSample, hasPrices, quote }], datasets }` — only active companies **with stored price data**; the same rule applies to `/companies/sectors`, `/companies/:symbol` (404 otherwise), `/companies/compare`, site search and adding to the watchlist |
| GET | `/companies/sectors` | Public | — | 200 `{ sectors: [{ name, count }] }` |
| GET | `/companies/:symbol` | Public | — | 200 `{ company, quote, stats, financials, datasets }` (`quote`/`stats` are `null` when no prices are imported) |
| GET | `/companies/:symbol/prices` | Public | `range` = `1M, 3M, 6M, 1Y, 2Y, ALL` | 200 `{ symbol, range, count, prices: [{ date, open, high, low, close, volume }] }` oldest first |
| GET | `/companies/compare` | Public | `symbols` (2–4, comma-separated), `range` | 200 `{ range, companies: [{ …profile, quote, stats, latestFinancials, series }], datasets }` |
| GET | `/market/summary` | Public | — | 200 `{ available, date, companiesTraded, advancing, declining, unchanged, totalTurnover, averageChangePct, topGainers, topLosers, mostActive, datasets }` |

- `quote` = `{ date, open, high, low, close, volume, prevClose, change, changePct }`.
- `stats` = `{ firstDate, lastDate, tradingDays, high52, low52, avgVolume30, change1YPct }`; ranges are measured back from the last stored day.
- `financials` = per fiscal year: `netProfit, totalEquity, totalAssets, sharesOutstanding, cashDividendPct, bonusSharePct` (`null` = not available). Ratios are calculated in Phase 8, not stored.
- `/search` also returns `companies` (symbol prefix or name word match).
- Errors: 400 invalid symbol/range/sector or wrong number of companies to compare; 404 unknown company.

Real prices are imported with `npm run import:prices` — see [DATA_IMPORT.md](DATA_IMPORT.md).

## Technical analysis (Phase 7)

| Method | Path | Access | Success |
|---|---|---|---|
| GET | `/analysis/technical/:symbol` | Public | 200 `{ company, range, settings, tradingDaysUsed, series, latest, signals, longTerm, datasets }` |

Query parameters (all optional — defaults are the standard values taught in the lessons):

| Parameter | Default | Allowed |
|---|---|---|
| `range` | `6M` | `1M, 3M, 6M, 1Y, 2Y, ALL` |
| `smaPeriod` / `emaPeriod` | 20 / 20 | 2–200 |
| `rsiPeriod` | 14 | 2–50 |
| `macdFast` / `macdSlow` / `macdSignal` | 12 / 26 / 9 | 2–50 / 3–100 / 2–50, fast < slow |
| `bbPeriod` / `bbStdDev` | 20 / 2 | 5–100 / 1–3 |

- Indicators are calculated over the **whole** stored history, then cut to `range`, so there is no warm-up gap at the start of the chart. Warm-up positions in the full history are `null`.
- `series`: `dates, close, sma, ema, rsi, macd, signal, histogram, bbUpper, bbMiddle, bbLower` (same length).
- `signals`: `[{ indicator, tone: positive|negative|neutral, title, text }]` — educational descriptions of the latest values, never buy/sell instructions. "Not enough data" is returned instead of guessing.
- `longTerm`: 50-day vs 200-day SMA and any golden/death cross in the last 20 trading days (needs ≥ 200 days).
- Errors: 400 invalid setting/range, 404 unknown company, 422 company has no imported prices.

Formulas live in `server/src/utils/indicators.js` (pure functions) and are unit-tested in `server/tests/indicators.test.js`, including the worked examples from the lessons (SMA 410 → 416, EMA 416.67, RSI 66.67, Bollinger 470–530 / 12%).

## Fundamental analysis (Phase 8)

| Method | Path | Access | Success |
|---|---|---|---|
| GET | `/analysis/fundamental/:symbol` | Public | 200 `{ company, price, latestFiscalYear, ratios, notes, years, growth, peers, benchmarks, datasets }` |

- `ratios` (latest annual report + latest stored price): `eps, pe, roe, roa, bvps, pb, dividendPerShare, dividendYield, payoutRatio`.
  Each is `{ value, status, reason?, missing? }` where `status` is:
  - `ok` — calculated;
  - `missing` — an input is not in the data (e.g. `missing: ['totalAssets']`);
  - `not_meaningful` — e.g. P/E when EPS ≤ 0 (a loss);
  - `not_applicable` — price-based ratios for earlier years (they use the latest price, so are shown for the latest year only).
- `notes`: plain-language educational explanations for each calculated ratio (never buy/sell advice).
- `years`: every annual report with its inputs and ratios (newest first). `growth`: net profit, EPS and equity change between the two latest years (only from a positive base).
- `peers`: other companies in the same sector with financial figures. `benchmarks.{pe, roe, dividendYield}`: median of sector peers, or — when no peer has a value — of all other companies in the dataset (`basis: 'sector' | 'dataset'`).
- Errors: 404 unknown company; 422 no financial figures available.

`GET /companies/compare` also returns `latestRatios` for each company (same `{ value, status, reason }` shape).

Formulas live in `server/src/utils/ratios.js` and are unit-tested in `server/tests/ratios.test.js` against the lesson example bank (EPS 25, P/E 20, ROE 12.5%, ROA 1%, BVPS 200, P/B 2.5, dividend yield 3%, payout 60%).

## Virtual trading (Phase 9)

Simulated money only. Every user gets one portfolio with `VIRTUAL_INITIAL_CAPITAL` (default NPR 1,00,000), created automatically on first use.

| Method | Path | Access | Body / query | Success |
|---|---|---|---|---|
| GET | `/trading/fees` | Public | — | 200 `{ initialCapital, minQuantity, maxQuantity, fees, note }` |
| GET | `/trading/account` | User | — | 200 `{ account: { initialCapital, cash, investedCost, marketValue, totalValue, unrealizedPL, realizedPL, totalReturn, totalReturnPct, totalFeesPaid, holdings } }` |
| GET | `/trading/quote/:symbol` | User | — | 200 `{ quote: { company, price, priceDate, change, changePct, cash, position, maxBuyQuantity } }` |
| POST | `/trading/preview` | User | `{ symbol, type: BUY\|SELL, quantity }` | 200 `{ preview: { …quote, breakdown, valid, errors, cashAfter, quantityAfter } }` — nothing is saved |
| POST | `/trading/orders` | User | `{ symbol, type: BUY\|SELL, quantity }` | 201 `{ message, transaction, account }` |
| GET | `/trading/transactions` | User | `type`, `symbol`, `page`, `limit` (1–100) | 200 `{ items, total, page, pages }` newest first |

**Rules enforced on the server (never trusted from the browser):**

1. The price is always the latest close in the stored dataset — any `price` sent by the client is ignored.
2. A BUY needs cash ≥ amount + commission + SEBON fee; otherwise 400 *Not enough virtual cash*.
3. A SELL needs at least `quantity` shares in the holding; otherwise 400 *You cannot sell more shares than you own*.
4. Every order runs in a **MongoDB transaction** (portfolio cash, holding and transaction record change together or not at all).
5. The checks are part of the update itself (`{ cashBalance: { $gte: cost } }`, `{ quantity: { $gte: qty } }`), so simultaneous orders cannot overspend cash or sell the same shares twice (tested with 5 parallel buys and 4 parallel sells).
6. Quantity must be a whole number from 1 to 1,00,000. Companies without price data return 422.
7. Users can only read and trade their own portfolio (the user id always comes from the JWT).

**Costs** (educational assumptions in `server/src/config/tradingConfig.js`, calculated in `server/src/utils/fees.js`):

| Cost | When | Rate |
|---|---|---|
| Broker commission | Buy and sell | 0.36% ≤ 50,000 · 0.33% ≤ 5 lakh · 0.31% ≤ 20 lakh · 0.27% ≤ 1 crore · 0.24% above (min NPR 10), one rate for the whole amount |
| SEBON fee | Buy and sell | 0.015% |
| DP charge | Sell | NPR 25 |
| Capital-gains tax | Sell, on profit only | 7.5% if held ≤ 365 days, 5% if longer |

- Holding cost (`totalCost`) includes buy commission and SEBON fee; `averageCost = totalCost ÷ quantity` (like WACC).
- On a sell, `costBasis` = proportional share of `totalCost`; `realizedPL` = amount received − cost basis (after all fees and tax).
- Unrealized P/L = market value − total cost (selling fees and tax are not deducted until you sell).
- Unit tests reproduce the lesson example exactly: buy 100 @ 400 costs NPR 40,150; selling @ 460 gives profit 5,652.50, tax 423.94, net 5,228.56.

## Portfolio management, watchlist and journal (Phase 10)

### Portfolio

| Method | Path | Access | Body | Success |
|---|---|---|---|---|
| GET | `/trading/performance` | User | — | 200 `{ performance: { initialCapital, points: [{ at, totalValue, cash, marketValue, reason }] }, allocation: { sectors, cash, holdings } }` |
| POST | `/trading/reset` | User | `{ confirm: "RESET" }` | 200 `{ message, account }` — 400 without the exact word RESET |

- A performance point (`PortfolioSnapshot`) is saved at the start, after every trade and at most once per day when the page is viewed (`reason: start | trade | daily`).
- Allocation percentages (sectors + cash) add up to 100% of total value.
- Reset runs in one MongoDB transaction: deletes the user's holdings, transactions and snapshots and restores the starting capital. Watchlist and journal are kept.

### Watchlist

| Method | Path | Access | Body | Success |
|---|---|---|---|---|
| GET | `/watchlist` | User | — | 200 `{ count, max, items: [{ symbol, name, sector, isSample, note, addedAt, priceWhenAdded, price, priceDate, change, changePct, changeSinceAddedPct }] }` |
| POST | `/watchlist` | User | `{ symbol, note? }` | 201 — 409 if already listed, 404 unknown company, 400 when full (50) |
| PATCH | `/watchlist/:symbol` | User | `{ note }` (≤ 200 chars) | 200 |
| DELETE | `/watchlist/:symbol` | User | — | 200 — 404 if not on the user's list |

A unique index (user + company) prevents duplicates even when "add" is clicked twice at the same moment.

### Trading journal

| Method | Path | Access | Body / query | Success |
|---|---|---|---|---|
| GET | `/journal` | User | `q` (search), `type`, `symbol`, `page` (10 per page) | 200 `{ total, page, pages, entries }` |
| GET | `/journal/:id` | User | — | 200 `{ entry }` |
| POST | `/journal` | User | `{ title, entryType?, symbol?, transactionId?, tradeReason?, observations?, lessonsLearned?, tags? }` | 201 `{ entry }` |
| PUT | `/journal/:id` | User | same as POST | 200 `{ entry }` |
| DELETE | `/journal/:id` | User | — | 200 |

- `entryType`: `Trade`, `Observation`, `Lesson learned`. Title 3–100 characters; each text section ≤ 2000; at least one section required; up to 5 tags of ≤ 20 characters.
- `transactionId` may only reference the user's **own** transaction (otherwise 400); the company is filled in from it automatically.
- Another user's entry id always returns 404, for read, update and delete.

## Investment calculators (Phase 11)

Public. All costs use the same fee functions as the virtual trading engine (`utils/fees.js`).

| Method | Path | Body | Success |
|---|---|---|---|
| POST | `/calculators/fees` | `{ side: BUY\|SELL, quantity, price, buyCostTotal?, holdingDays? }` | 200 `{ result: { amount, brokerage, brokerageRate, sebon, dp, cgt, totalFees, total } }` |
| POST | `/calculators/profit-loss` | `{ quantity, buyPrice, sellPrice, holdingDays? }` | 200 `{ result: { buy, sell, grossChange, totalCosts, netProfit, returnPct, breakEvenPrice } }` |
| POST | `/calculators/affordable` | `{ amount, price }` | 200 `{ result: { quantity, cost, leftover } }` |

- `breakEvenPrice` is the lowest sell price (to NPR 0.1) at which the amount received covers the full purchase cost.
- The percentage-return calculator on the website is pure arithmetic (no fees) and runs in the browser: total return, annualised return `((End + Income) ÷ Start)^(1/years) − 1` and real return after inflation.

## Announcements (Phase 11)

| Method | Path | Access | Success |
|---|---|---|---|
| GET | `/announcements?page=&limit=` | Public | 200 `{ total, page, pages, announcements: [{ id, title, body, type, publishedAt }] }` — published only, newest first |
| GET | `/admin/announcements` | Admin | 200 `{ announcements }` — drafts included, with author |
| POST | `/admin/announcements` | Admin | `{ title (3–150), body (10–3000), type: info\|update\|maintenance, isPublished }` → 201 |
| PUT | `/admin/announcements/:id` | Admin | same body → 200 (`publishedAt` set the first time it is published) |
| DELETE | `/admin/announcements/:id` | Admin | 200 |

## Admin (Phases 3 and 11)

Every `/admin/*` route requires a logged-in **admin** (401 for guests, 403 for normal users — tested for every route).

| Method | Path | Query / body | Success |
|---|---|---|---|
| GET | `/admin/overview` | — | 200 `{ stats: { totalUsers, admins, activeUsers, newUsers7d, activeToday }, learning, market, trading, community, recentActivity }` |
| GET | `/admin/users` | `q`, `role` (user\|admin), `status` (active\|inactive), `page` | 200 `{ total, page, pages, users: [{ id, fullName, email, phone, role, isActive, createdAt, lastLoginAt, trades, lessonsCompleted, isYou }] }` — never passwords |
| PATCH | `/admin/users/:id` | `{ role?, isActive? }` | 200 — 400 when changing your own account or nothing to change |
| GET | `/admin/activity` | `action`, `q` (user name/email or details), `page` | 200 `{ total, page, pages, actions, items }` |

- A deactivated user cannot log in, and their existing token is rejected immediately (403) by the `protect` middleware.
- A safety check also refuses any change that would leave no active administrator.
- Admin actions are written to the activity log (`ADMIN_USER_UPDATE`, `ADMIN_ANNOUNCEMENT_*`).
- Admin content actions are logged too: `ADMIN_CATEGORY_*`, `ADMIN_LESSON_*`, `ADMIN_COMPANY_*`, `ADMIN_PRICES_*`, `ADMIN_FINANCIALS_*`.

### Admin — learning content (Phase 11 part B)

| Method | Path | Body | Success |
|---|---|---|---|
| GET | `/admin/learning` | — | 200 `{ blockTypes, limits, categories: [{ id, title, slug, level, order, color, isPublished, lessons: [{ id, title, slug, order, isPublished, completions, path }] }] }` — drafts included |
| POST | `/admin/categories` | `{ title (3–100), slug?, description?, level?, order?, color? (#rrggbb), isPublished? }` | 201 — slug made from the title if empty; order defaults to last |
| PUT | `/admin/categories/:id` | same | 200 — the slug only changes if one is sent |
| DELETE | `/admin/categories/:id` | — | 200; **409** while the category still has lessons |
| GET | `/admin/lessons/:id` | — | 200 `{ lesson }` with blocks, key terms, takeaways, related ids (drafts included) |
| POST | `/admin/lessons` | `{ categoryId, title (3–150), slug?, summary (10–400), estimatedMinutes?, order?, isPublished?, blocks[], keyTerms?, keyTakeaways?, relatedLessons? }` | 201 |
| PUT | `/admin/lessons/:id` | same | 200 — moving a lesson to another category also moves learners' progress records |
| PATCH | `/admin/lessons/:id/publish` | `{ isPublished }` | 200 |
| DELETE | `/admin/lessons/:id` | — | 200 `{ removedProgress }` — also removes progress, related-lesson links and glossary links |

- Blocks are cleaned by `utils/lessonInput.js`: only the fields of each block type are kept, strings are trimmed, empty list items and rows are removed, table rows are padded/cut to the number of columns. Problems come back as 400 with one message per block, e.g. `Block 2 (list): add at least one item`.
- Content is stored as plain text blocks (never HTML) and rendered by React, so admin-entered text cannot inject scripts.
- Draft lessons (`isPublished: false`) are hidden from the learning pages, search, previous/next navigation and progress totals.

### Admin — companies and market data (Phase 11 part B)

| Method | Path | Body / query | Success |
|---|---|---|---|
| GET | `/admin/companies` | `q`, `sector`, `type` (sample\|real), `status` (active\|inactive) | 200 `{ sectors, total, companies: [{ symbol, name, sector, isSample, isActive, priceDays, priceFrom, priceTo, financialReports, holders }] }` |
| POST | `/admin/companies` | `{ symbol, name, sector, description?, website?, isActive? }` | 201 — always a **real** company profile (`isSample` cannot be set) |
| PUT | `/admin/companies/:symbol` | same without symbol | 200 — the symbol cannot change |
| DELETE | `/admin/companies/:symbol` | — | 200 — deletes prices, financials and watchlist entries; journal entries are kept. 400 for sample companies, **409** if any user has virtual trades in it (deactivate instead) |
| GET | `/admin/companies/:symbol/prices` | — | 200 `{ priceDays, datasets, recent }` |
| POST | `/admin/companies/:symbol/prices` | `{ csvText, source (3–300), dryRun? }` | 200 — with `dryRun: true` nothing is saved: `{ validRows, newDays, existingDays, firstDate, lastDate, errorCount, errors (first 50) }`. Otherwise `{ inserted, updated, ... }` |
| DELETE | `/admin/companies/:symbol/prices` | — | 200; **409** while any user holds the company |
| GET | `/admin/companies/:symbol/financials` | — | 200 `{ figures, reports: [{ id, fiscalYear, period, netProfit, totalEquity, totalAssets, sharesOutstanding, cashDividendPct, bonusSharePct, dataset }] }` |
| PUT | `/admin/companies/:symbol/financials` | `{ fiscalYear (2081/82), period?, figures (number or null/empty), reportDate?, source }` | 200 — creates or replaces that year/period |
| DELETE | `/admin/companies/:symbol/financials/:reportId` | — | 200 |

Data-honesty rules enforced by the server:

- CSV upload is for **real** companies only, and needs a source. Each company gets its own dataset record (`real-prices-<symbol>`) so pages show the correct source and dates. Sample companies keep their generated prices.
- Real financial figures need a source (`real-financials-<symbol>` dataset). Figures for a sample company always stay in the `sample-financials` dataset, labelled SAMPLE.
- The price upload route accepts up to **2 MB** of JSON (parsed only after the admin check); every other route keeps the 100 KB limit (413 when exceeded).

## Validation rules

| Field | Rule |
|---|---|
| fullName | 2–100 characters; letters, spaces, `.`, `'`, `-` |
| email | valid email, stored in lowercase, unique |
| password | 8–128 characters, at least one letter and one number |
| phone | optional; 10 digits starting with 9 (Nepali mobile) |

## Status codes used

| Code | Meaning |
|---|---|
| 200 / 201 | Success / created |
| 400 | Invalid input (see `errors`) or invalid/expired reset link |
| 401 | Not logged in, wrong credentials, or expired/invalid token |
| 403 | Logged in but not allowed (wrong role or deactivated account) |
| 404 | Route or item not found |
| 409 | Duplicate (email already registered) |
| 429 | Too many requests (rate limit) |
| 500 | Server error (details hidden in production) |

## Security measures implemented

- Passwords hashed with **bcrypt** (12 rounds); never returned by the API.
- **JWT** (HS256) signed with `JWT_SECRET`, 1-day expiry; tokens issued before a password change are rejected.
- **Role-based access control**: `protect` (logged in) and `authorize('admin')` middleware.
- Role is never accepted from the client during registration or profile updates.
- **Ownership**: profile routes use the user id from the verified token only.
- **NoSQL-injection** guard removes `$` / `.` keys from body, query and params.
- **Rate limiting**: login/register 20 per 15 min; password reset 5 per hour; whole API 300 per 15 min.
- **Helmet** security headers, **CORS** restricted to `CLIENT_URL`, 100 KB JSON body limit.
- Password-reset tokens: 32 random bytes, stored as SHA-256 hash, 15-minute expiry, single use.
- Same error message for wrong email or wrong password (no account enumeration).
- Activity log for register, login, failed login, password reset/change, profile updates, completed lessons and virtual trades (auto-deleted after 180 days).
