# System architecture — NEPSE Smart Invest

An integrated investor learning, market analysis and virtual trading platform for the Nepal Stock Exchange (NEPSE). BIT final-year project, built with the MERN stack.

## 1. Overview

```
┌──────────────────────── Browser ────────────────────────┐
│  React 19 single-page app (Vite)                         │
│  React Router · Axios · Chart.js · plain CSS             │
│  Login token (JWT) kept in localStorage                  │
└───────────────┬─────────────────────────────────────────┘
                │ HTTPS, JSON, "Authorization: Bearer <JWT>"
┌───────────────▼─────────────────────────────────────────┐
│  Express 5 REST API (Node.js 22)                         │
│  helmet · CORS · rate limits · NoSQL-key sanitising      │
│  routes → validation → controllers → services → models   │
└───────────────┬─────────────────────────────────────────┘
                │ Mongoose 9
┌───────────────▼─────────────────────────────────────────┐
│  MongoDB (Atlas replica set — needed for transactions)   │
└─────────────────────────────────────────────────────────┘
```

| Layer | Hosting (production) | Local development |
|---|---|---|
| Website (`client/`) | Vercel | `npm run dev` → http://localhost:5173 |
| API (`server/`) | Render (free web service) | `npm run dev:memory` → http://localhost:5000/api |
| Database | MongoDB Atlas M0 | Local in-memory replica set (data kept in `server/.devdb`) |

The proposal excludes real-money trading, broker connections, live market feeds, AI features and international markets; none are present.

## 2. Backend structure (`server/src`)

| Folder | Responsibility |
|---|---|
| `config/` | `env.js` (reads and checks settings), `db.js` (MongoDB connection), `tradingConfig.js` (starting capital, fee rates, quantity limits) |
| `routes/` | 15 routers, 71 endpoints; each attaches validation rules and access control |
| `middleware/` | `auth` (`protect`, `optionalAuth`, `authorize`), `validate`, `sanitize`, `rateLimiters`, `errorHandler` |
| `controllers/` | Read the request, call services/models, shape the JSON response |
| `services/` | Business logic shared by several controllers: learning curriculum, market quotes and statistics, CSV price import, technical and fundamental analysis, trading engine, portfolio valuation |
| `utils/` | Pure functions: `indicators` (SMA, EMA, RSI, MACD, Bollinger), `ratios` (EPS, P/E, ROE, ROA, BVPS, P/B, dividend yield, payout), `fees` (brokerage slabs, SEBON fee, DP charge, CGT), `lessonInput`, `token`, `sendEmail` |
| `models/` | 17 Mongoose schemas (section 4) |
| `seed/` | Learning content (5 categories, 33 lessons, 116 glossary terms) and market data (12 fictional sample companies with generated prices and financials, 14 real NEPSE company profiles without prices) — insert-only |
| `scripts/` | `createAdmin`, `ensureAdmin`, `importPrices` (CSV), `generateSampleData` |

Every request follows the same path:

```
request → helmet/CORS → JSON parser (100 KB) → sanitize → rate limit
        → route: validation rules → protect/authorize (if needed) → controller
        → service / model → JSON response
errors anywhere → errorHandler → { success: false, message, errors? }
```

## 3. Frontend structure (`client/src`)

| Folder | Contents |
|---|---|
| `api/` | One Axios instance (adds the token, logs out on an invalid session) and one module per area |
| `context/` | `AuthContext` — current user, login/logout, role |
| `routes/` | `AppRoutes` (38 pages), `ProtectedRoute` (logged-in / admin only), `GuestOnlyRoute` |
| `pages/` | Home, learning (catalogue, lesson), glossary, search, companies, compare, technical and fundamental analysis, virtual trading, transactions, portfolio, watchlist, journal, calculators, announcements, account, dashboard and 8 admin pages |
| `components/` | Layout (navbar, topic bar, footer), common (alerts, modal, form fields, dataset notice), learning (block renderer, sidebar), market and chart components |
| `styles/` | Plain CSS with variables, one file per area (W3Schools-style layout: topic bar, left lesson menu, previous/next buttons) |

Chart pages and admin pages are loaded on demand (code splitting), so the main bundle stays under 500 KB.

## 4. Data model

```
User ─┬─< LearningProgress >── Lesson >── LearningCategory
      │                          ▲
      │                     GlossaryTerm (relatedLesson)
      ├── Portfolio ─┬─< Holding >──────────┐
      │              ├─< Transaction >──────┤
      │              └─< PortfolioSnapshot  │
      ├─< WatchlistItem >───────────────────┤
      ├─< JournalEntry (optional company / transaction)
      └─< ActivityLog                        │
                                             ▼
Dataset ─< PriceHistory >──────────────── Company ──< FinancialReport >── Dataset
Announcement (author → User)
```

| Collection | Key fields | Important indexes / rules |
|---|---|---|
| User | fullName, email, password (bcrypt, hidden), phone, role (user/admin), isActive, lastLoginAt, passwordChangedAt, reset token hash and expiry | unique email |
| LearningCategory | title, slug, description, level, order, color, isPublished | unique slug |
| Lesson | category, title, slug, order, summary, estimatedMinutes, **blocks** (typed content), keyTerms, keyTakeaways, relatedLessons, isPublished | unique slug; text index on title/summary |
| LearningProgress | user, lesson, category, completedAt | unique (user, lesson) |
| GlossaryTerm | term, letter, definition, example, relatedLesson | (letter, term) |
| Company | symbol, name, sector (13 NEPSE sectors), description, website, **isSample**, isActive | unique symbol |
| Dataset | key, name, type (prices/financials), **source**, **isSample**, coverageFrom/To, lastUpdated, notes | unique key |
| PriceHistory | company, dataset, date, open, high, low, close, volume | unique (company, date); high ≥ open, close ≥ low |
| FinancialReport | company, dataset, fiscalYear (e.g. 2081/82), period, netProfit, totalEquity, totalAssets, sharesOutstanding, cashDividendPct, bonusSharePct | unique (company, fiscalYear, period); ratios are calculated, never stored |
| Portfolio | user, initialCapital, cashBalance, realizedPL, totalFeesPaid, resetCount | one per user |
| Holding | portfolio, user, company, quantity, totalCost, firstBoughtAt | unique (portfolio, company); deleted at quantity 0 |
| Transaction | user, portfolio, company, symbol, type, quantity, price, priceDate, amount, fees, netAmount, costBasis, realizedPL, cashAfter | (user, createdAt) |
| PortfolioSnapshot | portfolio, at, totalValue, cash, marketValue, reason | for the performance chart |
| WatchlistItem | user, company, note, priceWhenAdded | unique (user, company) |
| JournalEntry | user, title, entryType, company, transaction, tradeReason, observations, lessonsLearned, tags | (user, createdAt) |
| Announcement | title, body, type, isPublished, publishedAt, author | |
| ActivityLog | user, action, details, ip | deleted automatically after 180 days (TTL) |

## 5. Key designs

### 5.1 Lesson content as blocks
Lessons are stored as an ordered list of typed blocks (heading, paragraph, list, steps, table, example, tip, warning, formula) instead of HTML. React renders them as text, so content can never inject scripts, the admin editor can use simple forms with a live preview, and headings become the "On this page" menu automatically.

### 5.2 Data honesty
Every price row and financial report points to a **Dataset** that records its source, whether it is sample data, and the dates it covers. Pages show this next to the numbers ("Sample data — not real NEPSE prices", source, coverage, last updated). "Latest price" always means the last trading day in the stored dataset; the platform never claims to show live prices. Fictional sample companies are labelled everywhere and cannot be relabelled as real.

### 5.3 Virtual trading engine (`services/tradingService.js`)
1. The browser sends only symbol, BUY/SELL and quantity.
2. The server takes the price from the latest stored day and calculates fees: brokerage by NEPSE slab (0.36 % → 0.24 %, minimum NPR 10), SEBON fee 0.015 %, DP charge NPR 25 per sell, capital gains tax on profit (7.5 % if held ≤ 365 days, otherwise 5 %).
3. Inside one **MongoDB transaction**: cash is reduced only if `cashBalance ≥ cost`, shares only if `quantity ≥ sell quantity` (conditional updates), the holding's weighted average cost is updated, the transaction and a portfolio snapshot are saved. Any failure rolls everything back.

### 5.4 Analysis
- Technical: SMA, EMA (seeded with SMA), RSI (Wilder smoothing), MACD (12/26/9) and Bollinger Bands (20, 2 SD) are calculated on the server from stored prices; the periods can be changed by the user.
- Fundamental: ratios are calculated from stored financial figures each time (never stored), each returning a value plus a status (`ok`, `missing`, `not_meaningful`) and a reason, so missing data is shown honestly instead of as 0.

### 5.5 Security
Summarised in `docs/SECURITY_REVIEW.md`: bcrypt (cost 12), JWT (HS256, 1 day, invalid after password change or deactivation), role-based access on every admin route, ownership filters on all personal data, validation on every input, NoSQL-key sanitising, rate limits, helmet and CORS on the API, and a Content Security Policy on the website.

## 6. Main request flows

**Login** — `POST /api/auth/login` → find user → bcrypt compare (dummy compare for unknown emails) → sign JWT → client stores it → every later request sends `Authorization: Bearer …` → `protect` loads the user and checks active / password-changed.

**Buy shares** — Trade page → `POST /api/trading/preview` (shows cost and fees) → user confirms → `POST /api/trading/orders` → transaction (5.3) → response with the updated account → portfolio, transactions and dashboard read the new state.

**Admin price upload** — CSV file read in the browser → `POST /api/admin/companies/:symbol/prices` with `dryRun: true` (row check, nothing saved) → admin enters the source → same request without `dryRun` → rows upserted by (company, date) → dataset coverage refreshed.

## 7. Testing

248 automated API tests with Node's built-in test runner and Supertest, each test file using its own in-memory MongoDB replica set. See `docs/TEST_REPORT.md`.
