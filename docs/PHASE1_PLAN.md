# NEPSE Smart Invest — Phase 1: Requirements, Architecture & Plan

> An Integrated Investor Learning, Market Analysis, and Virtual Trading Platform
> BIT Final-Year Project · National College of Management and Technical Science
> Stack: MongoDB · Express.js · React.js · Node.js (MERN) · Chart.js · plain CSS

---

## 0. Current state of the project (inspection result)

| Item | Finding |
|---|---|
| `Desktop\nepse smart\` | **Empty.** No code, no `package.json`, no git repo. |
| Other copies | Only documents found (`6th sem\nepse doc\*.docx`, `.pptx`, `.pdf`). No source code anywhere on Desktop. |
| GitHub | No repository is linked to this folder yet. |
| Node.js | v22.18.0 ✅ |
| npm | 10.9.3 ✅ |
| Git | 2.51 ✅ (user name configured) |
| MongoDB Compass | Installed (shortcut on Desktop) ✅ |
| Local MongoDB server | **Not installed** → we will use **MongoDB Atlas** (free M0 cluster) from day one. This also matches the deployment plan. |

**Conclusion:** we start from a clean folder. Nothing will be overwritten.

---

## 1. Summary of the exact requirements (from the proposal)

### 1.1 General objective
Design, develop and evaluate a web-based investor learning, market analysis and virtual trading platform that improves financial literacy and investment decision-making for NEPSE investors.

### 1.2 Specific objectives (Section 1.4)
1. Comprehensive investor learning platform (basic → advanced).
2. Secure user authentication and profile management.
3. Educational company profiles, historical market datasets and financial information.
4. Technical indicators: **MA, EMA, RSI, MACD, Bollinger Bands**.
5. Virtual trading with simulated money.
6. Portfolio management: performance, transaction history, profit/loss.
7. Evaluate usability and effectiveness (UAT with limited users).

### 1.3 Functional requirements (Section 3.2.4.1)
| # | The system shall… |
|---|---|
| FR1 | allow users to register |
| FR2 | allow secure login |
| FR3 | **provide password recovery** |
| FR4 | allow users to manage/update profiles |
| FR5 | provide investment tutorials for beginners |
| FR6 | provide educational articles |
| FR7 | provide financial-literacy learning materials |
| FR8 | display NEPSE company profiles with sector info |
| FR9 | store and display historical price **and trading-volume** data |
| FR10 | calculate MA, EMA, RSI, MACD, Bollinger Bands |
| FR11 | calculate EPS, P/E, ROE, ROA, BVPS, Dividend Yield **where data is available** |
| FR12 | buy/sell shares with virtual funds only |
| FR13 | update cash, holdings, history and P/L after each valid trade |
| FR14 | add/remove watchlist companies |
| FR15 | CRUD trading-journal entries |
| FR16 | admins manage learning materials, companies, announcements, users |

### 1.4 Non-functional requirements (3.2.4.2)
User-friendly UI · acceptable response time · availability/reliability · bcrypt + secure auth · data confidentiality and integrity · concurrent users.

### 1.5 Security (3.6)
bcrypt · JWT · RBAC (user/admin) · client **and** server validation · protection against NoSQL injection and XSS · DB only reachable from backend · backups · HTTPS · error handling and logging without leaking details.

### 1.6 Testing (3.2.6, 3.7)
Unit (auth, indicator maths, ratio maths, trade processing) · Integration (API) · Black-box (valid/invalid/boundary) · White-box (calculations, validation) · System · Functional · UAT · Performance · Security.

### 1.7 Limitations (1.6) — must be respected
No real money · no broker integration · no real-time NEPSE feed · locally stored historical data · educational only, not advice · NEPSE only · no AI/ML forecasting.

### 1.8 Schedule
18 weeks, 6 Agile sprints (Sprint 1 planning → Sprint 6 testing/deployment).

---

## 2. Missing technical details & recommended improvements

These are gaps between the proposal and a buildable system. My recommendation is next to each one.

| # | Gap in proposal | Recommendation |
|---|---|---|
| 1 | **Password recovery (FR3)** — no method described. | Email reset link with a one-time token (hashed in DB, 15-min expiry), sent through **Nodemailer + a free SMTP (Gmail app password or Brevo)**. Fallback for demo: show reset link in server console in development mode. |
| 2 | **Separate `Admin` collection** in the data dictionary duplicates `Users`. | Use **one `users` collection with a `role` field** (`user`/`admin`). Simpler, standard RBAC, and easier to defend. Explain in viva that the ERD "Admin" entity is a role specialisation. |
| 3 | **Data dictionary missing tables** for FinancialData, LearningCategories, UserLearningProgress, Holdings. | Added in Section 4 below. |
| 4 | **Transaction table** links to portfolio only; no `total`, `fees`, or `realizedPL`. | Store `pricePerShare`, `quantity`, `grossAmount`, `fees`, `netAmount`, `realizedPL` (on sells) and `cashAfter` for an auditable ledger. |
| 5 | **"Current price"** for virtual trading is undefined (no live feed). | Use the **latest stored close price** of the dataset as the "educational market price". Always label it: *"Price as of <date> — educational dataset, not live."* |
| 6 | **Concurrency / double-spend** in trading not addressed. | Use a **MongoDB transaction (session)** for buy/sell, plus an atomic conditional update (`cash >= cost`). Atlas supports transactions. |
| 7 | **Data source** for historical prices not named. | Prepare CSV datasets for ~20–30 companies (2–3 years of daily OHLCV) collected manually from public NEPSE/ShareSansar historical pages, cite the source and date in the app, and import with a **seed script** + an **admin CSV upload**. |
| 8 | **Fee model** for calculator/trades not given. | Use configurable educational rates (stored in one config file / settings document): broker commission by slab, SEBON fee 0.015 %, DP charge NPR 25 per company per sell day, capital gains tax 5 %/7.5 %. Label: *"Educational assumption — verify current rates with SEBON/your broker."* |
| 9 | **Lesson storage format** not specified. | Store lessons as **structured blocks** (heading, paragraph, table, example, tip, takeaway) in JSON. Rendered safely by React — **no raw HTML** → no XSS. Admin edits via a block editor form. |
| 10 | **Indicator calculation location** unspecified. | Compute on the **backend** in pure functions (`utils/indicators.js`) — easy to unit-test (proposal requires unit tests of calculations). Frontend just draws. |
| 11 | **Rate limiting / headers** not mentioned. | Add `helmet`, `express-rate-limit` (on auth routes), `express-mongo-sanitize`, CORS restricted to the frontend URL. |
| 12 | **Testing tools** not named. | **Jest + Supertest** for backend unit/integration tests; Postman collection for manual API tests; a written UAT questionnaire. |
| 13 | **Token storage** not specified. | JWT in **httpOnly cookie** is most secure, but cross-domain cookies between Vercel and Render are tricky for a beginner. Recommendation: **JWT in `Authorization: Bearer` header, stored in `localStorage`, short expiry (1 day)**, plus strict XSS prevention. Simple and fully defensible. |
| 14 | **Profile image** in data dictionary. | Optional/out of scope for v1 (needs file storage). Use generated initials avatar. Can add later with Cloudinary. |
| 15 | **Activity logging** (admin "monitor system activities"). | `activitylogs` collection recording login, register, trade, and admin create/update/delete actions. |

---

## 3. Recommended system architecture

### 3.1 Three-tier architecture (matches proposal 3.5.1)

```
┌────────────────────────── PRESENTATION TIER (Vercel) ──────────────────────────┐
│ React (Vite) SPA · React Router · Axios · Chart.js (react-chartjs-2) · plain CSS │
│  Public pages · Learn · Companies · Analysis · Trade · Portfolio · Admin          │
│  AuthContext (JWT)  ·  ProtectedRoute / AdminRoute  ·  api/axios.js interceptor   │
└───────────────────────────────┬────────────────────────────────────────────────┘
                                │  HTTPS  REST/JSON  (Authorization: Bearer <JWT>)
┌───────────────────────────────▼──── APPLICATION TIER (Render) ─────────────────┐
│ Node.js + Express                                                              │
│  routes → middleware (auth, role, validate, rateLimit) → controllers → services│
│  services: tradingService · indicatorService · ratioService · progressService  │
│  utils: indicators.js · ratios.js · fees.js  (pure, unit-tested)               │
│  security: helmet · cors · mongo-sanitize · bcrypt · jsonwebtoken              │
└───────────────────────────────┬────────────────────────────────────────────────┘
                                │  Mongoose (TLS)
┌───────────────────────────────▼──── DATA TIER (MongoDB Atlas) ─────────────────┐
│ users · companies · pricehistories · financials · learningcategories · lessons │
│ learningprogress · portfolios · holdings · transactions · watchlists           │
│ journals · announcements · glossaryterms · activitylogs · datasets             │
└────────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Folder structure (monorepo, one GitHub repo)

```
nepse smart/
├── client/                      # React frontend (Vite)
│   ├── public/
│   ├── src/
│   │   ├── api/                 # axios instance + one file per resource
│   │   ├── components/
│   │   │   ├── layout/          # Navbar, Footer, Sidebar, PageLayout
│   │   │   ├── common/          # Button, Card, Loader, EmptyState, Alert, Modal, Table
│   │   │   ├── charts/          # PriceChart, IndicatorChart, AllocationChart
│   │   │   └── learn/           # LessonRenderer, TOC, LessonNav
│   │   ├── context/             # AuthContext
│   │   ├── hooks/               # useAuth, useFetch
│   │   ├── pages/               # one folder per module (see Section 5)
│   │   ├── routes/              # AppRoutes, ProtectedRoute, AdminRoute
│   │   ├── styles/              # variables.css, base.css, layout.css, components.css
│   │   ├── utils/               # formatters (NPR, dates, %)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── server/                      # Express backend
│   ├── src/
│   │   ├── config/              # db.js, env.js, fees.js
│   │   ├── models/              # Mongoose schemas
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/          # auth.js, requireRole.js, validate.js, errorHandler.js
│   │   ├── services/            # trading, analysis, progress
│   │   ├── utils/               # indicators.js, ratios.js, ApiError.js, asyncHandler.js
│   │   ├── validators/          # express-validator rule sets
│   │   ├── seed/                # seed.js + data/*.json, *.csv
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                   # Jest + Supertest
│   ├── .env.example
│   └── package.json
├── docs/                        # this plan, API docs, test cases, Postman collection
├── .gitignore
└── README.md
```

> **Note on Vite:** `create-react-app` is deprecated. Vite is the current official way to start a React project. It is still React.js + JavaScript (ES6) exactly as the proposal states — only the build tool differs.

### 3.3 Key libraries

| Side | Packages |
|---|---|
| Client | `react`, `react-dom`, `react-router-dom`, `axios`, `chart.js`, `react-chartjs-2`, `chartjs-chart-financial` (candlesticks, optional) |
| Server | `express`, `mongoose`, `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors`, `helmet`, `express-rate-limit`, `express-validator`, `express-mongo-sanitize`, `morgan`, `nodemailer`, `csv-parse` |
| Dev/Test | `nodemon`, `jest`, `supertest`, `mongodb-memory-server` |

---

## 4. Database schema & relationships

### 4.1 Entity relationships

```
User 1───1 Portfolio 1───* Holding  *───1 Company
  │            └──────────* Transaction *───1 Company
  ├──* Watchlist item *───1 Company
  ├──* JournalEntry  (optional ref → Transaction / Company)
  ├──* LearningProgress *───1 Lesson *───1 LearningCategory
  └──* ActivityLog
Company 1───* PriceHistory (daily OHLCV)
Company 1───* FinancialData (per fiscal year/quarter)
Announcement *───1 User (author, admin)
Dataset (metadata: source, coverage dates, last updated)
GlossaryTerm (standalone, optional ref → Lesson)
```

### 4.2 Collections

**`users`**
| Field | Type | Rules |
|---|---|---|
| fullName | String | required, 2–100 |
| email | String | required, unique, lowercase, valid email |
| password | String | required, min 8, bcrypt hash, `select:false` |
| phone | String | optional, 10 digits (Nepal) |
| role | String | enum `user`/`admin`, default `user` |
| isActive | Boolean | default true (admin can deactivate) |
| resetPasswordToken / resetPasswordExpires | String / Date | hashed token |
| lastLoginAt | Date | |
| timestamps | | createdAt, updatedAt |
Index: `email` unique.

**`companies`**
| Field | Type | Rules |
|---|---|---|
| symbol | String | required, unique, uppercase, ≤10 (e.g. `NABIL`) |
| name | String | required |
| sector | String | enum: Commercial Banks, Development Banks, Finance, Microfinance, Life Insurance, Non-Life Insurance, Hydropower, Manufacturing & Processing, Hotels & Tourism, Trading, Investment, Others |
| description | String | ≤1000 |
| listedShares, paidUpCapital | Number | optional |
| website, establishedYear | String / Number | optional |
| isActive | Boolean | default true |
Indexes: `symbol` unique, `sector`, text index on `name`+`symbol` for search.

**`pricehistories`** (HistoricalMarketData)
| Field | Type | Rules |
|---|---|---|
| company | ObjectId → Company | required |
| date | Date | required |
| open, high, low, close | Number | required, ≥0, high ≥ low |
| volume | Number | required, ≥0 |
| turnover | Number | optional |
Index: `{company:1, date:1}` **unique** (no duplicate days).

**`financials`** (FinancialData)
| Field | Type | Notes |
|---|---|---|
| company | ObjectId | required |
| fiscalYear | String | e.g. `2080/81` |
| period | String | `Annual`, `Q1`–`Q4` |
| netProfit, totalAssets, totalEquity, sharesOutstanding | Number | nullable |
| eps, bookValuePerShare, dividendPerShare (cash), bonusSharePct | Number | nullable — stored if reported |
| source, reportDate | String / Date | |
Index: `{company, fiscalYear, period}` unique. Ratios (P/E, ROE, ROA, DY) are **calculated**, not stored, and shown as "Not available" if inputs are missing.

**`datasets`** (metadata for honesty labels)
`name`, `type` (prices/financials), `source`, `coverageFrom`, `coverageTo`, `lastUpdated`, `notes`.

**`learningcategories`**
`title`, `slug` (unique), `description`, `order`, `level` (Beginner/Intermediate/Advanced), `icon`.

**`lessons`**
| Field | Type | Notes |
|---|---|---|
| category | ObjectId | required |
| title, slug | String | slug unique |
| order | Number | position in sidebar |
| summary | String | |
| blocks | Array of `{type, data}` | `type` ∈ heading, paragraph, list, table, example, tip, warning, formula, takeaways |
| keyTerms | [String] | |
| relatedLessons | [ObjectId] | |
| estimatedMinutes | Number | |
| isPublished | Boolean | |
| author | ObjectId → User | |
Indexes: `slug` unique, `{category, order}`, text index on `title`.

**`learningprogress`** (UserLearningProgress)
`user`, `lesson`, `category`, `completedAt`. Index `{user, lesson}` unique.

**`portfolios`**
| Field | Type | Notes |
|---|---|---|
| user | ObjectId | required, **unique** (one portfolio per user) |
| initialCapital | Number | default 100000 (from config) |
| cashBalance | Number | ≥0 |
| realizedPL | Number | default 0 |
| resetCount | Number | user may reset portfolio |
Invested amount, market value and unrealized P/L are **calculated** from holdings (never stored stale).

**`holdings`**
`portfolio`, `user`, `company`, `quantity` (≥0 int), `averagePrice`, `totalCost`. Index `{portfolio, company}` unique.

**`transactions`**
`portfolio`, `user`, `company`, `type` (BUY/SELL), `quantity`, `pricePerShare`, `priceDate` (date of dataset price used), `grossAmount`, `fees` `{brokerage, sebon, dp, cgt}`, `netAmount`, `realizedPL` (sell only), `cashAfter`, `createdAt`. Indexes `{user, createdAt:-1}`, `{portfolio}`.

**`watchlists`**
`user`, `company`, `note` (optional), timestamps. Index `{user, company}` unique.

**`journals`** (TradingJournals)
`user`, `title` (≤100), `company` (optional), `transaction` (optional), `tradeType` (Buy/Sell/Observation), `reason`, `observation`, `lessonsLearned`, `tags` [String], timestamps. Index `{user, createdAt:-1}`.

**`announcements`**
`title`, `content`, `type` (info/update/maintenance), `isPublished`, `publishDate`, `author` → User.

**`glossaryterms`**
`term` (unique), `definition`, `example`, `category`, `relatedLesson`.

**`activitylogs`**
`user`, `action` (e.g. `LOGIN`, `TRADE_BUY`, `ADMIN_LESSON_UPDATE`), `entity`, `entityId`, `ip`, `createdAt`. TTL index optional (e.g. 180 days).

### 4.3 Ownership rule (privacy)
Every private query is filtered by `user: req.user.id` taken from the **verified JWT**, never from the request body or URL. E.g. `Journal.findOneAndUpdate({_id: id, user: req.user.id}, …)`. A user requesting someone else's ID gets **404**.

### 4.4 Safe trade algorithm (backend)
```
BUY  qty of SYMBOL:
  validate qty is positive integer
  price = latest close from pricehistories
  cost  = qty*price + fees
  start Mongo session/transaction
    portfolio = findOneAndUpdate({user, cashBalance: {$gte: cost}}, {$inc:{cashBalance:-cost}})
    if none → abort "Insufficient virtual cash"
    upsert holding: newAvg = (oldQty*oldAvg + qty*price)/(oldQty+qty)
    insert transaction, insert activity log
  commit

SELL qty of SYMBOL:
  start session
    holding = findOneAndUpdate({portfolio, company, quantity:{$gte: qty}}, {$inc:{quantity:-qty}})
    if none → abort "You cannot sell more shares than you own"
    proceeds = qty*price - fees ;  realized = (price - avgPrice)*qty - fees
    portfolio.cashBalance += proceeds ; portfolio.realizedPL += realized
    delete holding if quantity = 0
    insert transaction + log
  commit
```

---

## 5. Page-by-page website structure

### Public (Guest)
| Route | Page | Contents |
|---|---|---|
| `/` | Home | Hero + search, featured categories, popular tutorials, features grid, "How virtual trading works" (4 steps), daily educational market summary, CTA, disclaimer |
| `/learn` | Learn home | Category cards, **beginner roadmap**, progress bar (if logged in) |
| `/learn/:categorySlug/:lessonSlug` | Lesson | **Left sidebar** (categories → lessons, ✓ completed), main content, **right TOC**, Prev/Next, related topics, "Mark as completed" |
| `/glossary` | Glossary | Searchable A–Z terms |
| `/companies` | Company Explorer | Search by name/symbol, sector filter, table with last close & change |
| `/companies/:symbol` | Company profile | Info, sector, price chart (range 1M/3M/6M/1Y/All), OHLCV table, financials, dataset label, "Add to watchlist", "Trade" buttons |
| `/compare` | Compare | Pick 2–4 companies → side-by-side table + normalised price chart |
| `/analysis/technical` | Technical analysis | Company + indicator selector, chart, explanation and formula for each indicator |
| `/analysis/fundamental` | Fundamental analysis | Company selector, ratio cards with formula, inputs, meaning, "Not available" badges |
| `/calculators` | Calculators | Fee estimator, P/L, % return, investment amount — public |
| `/announcements` | Announcements | List |
| `/about`, `/disclaimer` | Static | Project info, data sources, educational disclaimer |
| `/login`, `/register`, `/forgot-password`, `/reset-password/:token` | Auth | Forms with validation |

### Registered user
| Route | Page |
|---|---|
| `/dashboard` | Learning % by category, next lesson, portfolio value, cash, P/L, recent trades, watchlist snapshot, announcements |
| `/trade` (`?symbol=`) | Trade ticket: company search, price-as-of date, qty, fee preview, total, cash available, Buy/Sell, confirmation modal |
| `/portfolio` | Summary cards, holdings table, allocation doughnut, performance line chart, reset portfolio |
| `/transactions` | Filterable history |
| `/watchlist` | Saved companies with last price/change, remove |
| `/journal`, `/journal/new`, `/journal/:id/edit` | Journal CRUD |
| `/profile` | Edit name/phone, change password |

### Admin (`/admin/*`)
| Route | Page |
|---|---|
| `/admin` | Stats: users, active today, lessons, companies, trades, recent activity |
| `/admin/users` | Search, view, activate/deactivate, change role |
| `/admin/lessons`, `/admin/categories` | CRUD with block editor, publish toggle |
| `/admin/companies` | CRUD companies, **CSV upload** price history & financials, dataset metadata |
| `/admin/announcements` | CRUD |
| `/admin/glossary` | CRUD |
| `/admin/activity` | Activity log viewer |

### Shared UI pieces (W3Schools-inspired, original identity)
- Colours: primary green `#04804A`-ish (own shade, not W3Schools' `#04AA6D`), dark navy text `#1F2937`, light-grey `#F3F4F6` panels, white cards, red/green for loss/gain.
- Top navbar (logo "NEPSE Smart Invest", Learn, Companies, Analysis, Trade, Calculators, search, Login/Avatar).
- Sticky left sidebar in Learn; right TOC on wide screens; collapsible on mobile.
- Reusable: `Button`, `Card`, `StatCard`, `Badge`, `Alert`, `Loader`, `EmptyState`, `Modal`, `DataTable`, `DatasetNotice`, `Disclaimer`.

---

## 6. Development roadmap (12 phases, mapped to the 6 proposal sprints)

| Phase | Sprint | Deliverable | Est. |
|---|---|---|---|
| 1 | S1 | This plan approved; GitHub repo created; Atlas cluster ready | 2–3 days |
| 2 | S2 | Vite client, design system CSS, Navbar/Footer/layout, Home page, routing for all pages (with honest "coming in Phase X" pages only during development) | 1 week |
| 3 | S2 | Express server, DB connection, User model, register/login/JWT, roles, protected routes, forgot/reset password, profile | 1 week |
| 4 | S3 | Dashboard skeleton connected to real data as modules arrive | 2–3 days |
| 5 | S3 | Learning module: categories, lessons (all 5 categories, ~32 real lessons), sidebar/TOC/prev-next, progress, glossary | 2 weeks |
| 6 | S3 | Companies + CSV seed (20–30 companies), explorer, profile, price chart, comparison, dataset labels | 1.5 weeks |
| 7 | S4 | Indicator functions + unit tests, technical-analysis page | 1 week |
| 8 | S4 | Financial data, ratio functions + tests, fundamental page | 1 week |
| 9 | S5 | Trading engine with Mongo transactions, fees, trade page, tests | 1.5 weeks |
| 10 | S5 | Portfolio page + charts, transactions, watchlist, journal | 1.5 weeks |
| 11 | S5 | Calculators, full admin panel, announcements, activity log | 1.5 weeks |
| 12 | S6 | Test suite, Postman collection, security review, deploy (Vercel + Render + Atlas), README, UAT questionnaire | 1.5 weeks |

Every milestone ends with: **what we built · files changed · how to run · how to test · what remains.**

---

## 7. Essential vs optional features

### Essential (must work for the viva — directly in the proposal)
- Register / login / logout / JWT / bcrypt / roles / password recovery / profile
- Learning module with all 5 categories, real lesson content, sidebar, prev/next, mark complete, progress %
- Company explorer, profile, historical OHLCV chart and table, dataset labels
- MA, EMA, RSI, MACD, Bollinger Bands with charts and explanations
- EPS, P/E, ROE, ROA, BVPS, Dividend Yield with formulas and "not available" handling
- Virtual trading with backend validation (cash and quantity checks), fees, history
- Portfolio summary, holdings, avg price, realized/unrealized P/L, allocation and performance charts
- Watchlist, trading journal CRUD
- Investment calculators (4)
- Admin: dashboard stats, users, lessons, companies (+CSV import), announcements
- Disclaimers, loading/empty/error states, responsive layout
- Unit tests for indicators, ratios, trading; deployment

### Recommended (high value, low complexity — planned)
- Beginner roadmap, searchable glossary, daily educational market summary (top gainers/losers of the last dataset day), company comparison, activity log, portfolio reset

### Optional (only if time remains)
- Candlestick chart (chartjs-chart-financial)
- Short quiz at end of each category
- Dark mode
- Profile image upload (Cloudinary)
- Export transactions to CSV
- Leaderboard among users (by % return)

### Explicitly out of scope (proposal limitations)
Real-money trading · broker/TMS integration · live NEPSE feed · AI/ML prediction · chatbot · international markets.

---

## 8. Things I need from you before Phase 2

1. **Approval** of this plan (or changes).
2. A **GitHub account** — we'll create a repository `nepse-smart-invest` (I'll give exact commands).
3. A free **MongoDB Atlas** account (I'll guide you step-by-step in Phase 3; not needed for Phase 2).
4. Decide the initial **company list** (I can propose 25 well-known NEPSE companies across sectors).
