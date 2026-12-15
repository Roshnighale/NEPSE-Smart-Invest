# NEPSE Smart Invest

**An Integrated Investor Learning, Market Analysis, and Virtual Trading Platform**
BIT Final-Year Project · MERN Stack (MongoDB, Express.js, React.js, Node.js)

> Educational platform only. Uses stored historical datasets, not live NEPSE data. Virtual trading uses simulated money. Not financial advice.

## Features

- **Learning** — 33 W3Schools-style lessons in 5 categories (stock market basics → risk management), progress tracking, a 116-term glossary and site search
- **Company explorer** — NEPSE sectors, historical price charts and tables, financial figures, company comparison; every number shows its data source and dates
- **Technical analysis** — SMA, EMA, RSI, MACD and Bollinger Bands with adjustable periods and plain-language explanations
- **Fundamental analysis** — EPS, P/E, ROE, ROA, book value, P/B, dividend yield and payout ratio with formulas and sector comparison
- **Virtual trading** — NPR 1,00,000 of virtual cash, NEPSE-style brokerage, SEBON fee, DP charge and capital gains tax, atomic orders that can never overspend or oversell
- **Portfolio, watchlist and trading journal** — profit/loss, sector allocation and value-over-time charts
- **Investment calculators** — fees, profit/loss with break-even price, affordable quantity, percentage return
- **Admin panel** — users, announcements, activity log, lesson editor with live preview, companies, CSV price upload and financial figures
- **Security** — bcrypt, JWT, role-based access, ownership checks, input validation, rate limits, security headers ([review](docs/SECURITY_REVIEW.md))

## Documentation

| Document | Contents |
|---|---|
| [docs/PHASE1_PLAN.md](docs/PHASE1_PLAN.md) | Requirements from the proposal and the development plan |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design, folders, data model, key designs, request flows |
| [docs/API.md](docs/API.md) | Every API endpoint with request and response |
| [docs/USER_MANUAL.md](docs/USER_MANUAL.md) | How to use the website as a learner and as an administrator |
| [docs/DATA_IMPORT.md](docs/DATA_IMPORT.md) | Loading real historical prices; sample data |
| [docs/TEST_REPORT.md](docs/TEST_REPORT.md) | Automated tests (254), calculation checks, manual checks, UAT form |
| [docs/AI_HANDOVER_GUIDE.md](docs/AI_HANDOVER_GUIDE.md) | Paste into any AI assistant: project summary, status, how to run, rules, common problems, ready-made prompts |
| [docs/QA_REPORT.md](docs/QA_REPORT.md) | Full QA pass: problems found, fixes and how each was verified |
| [docs/SECURITY_REVIEW.md](docs/SECURITY_REVIEW.md) | Security controls, fixes, accepted risks, deployment checklist |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Step-by-step deployment to Vercel, Render and MongoDB Atlas |

---

## Project structure

```
nepse smart/
├── render.yaml            Render blueprint for the API (deployment)
├── client/                React frontend (Vite) — client/vercel.json: Vercel routing and security headers
│   └── src/
│       ├── api/           axios.js (shared client + token), authApi, dashboardApi, learnApi, marketApi, tradingApi, adminApi
│       ├── components/
│       │   ├── common/    Icon, BrandLogo, SearchBox, Feedback, PageHeader, FormField, StatCard, Modal
│       │   ├── layout/    Navbar, UserMenu, TopicBar, Footer, MainLayout
│       │   ├── learn/     BlockRenderer, LessonSidebar, TableOfContents
│       │   ├── market/    MarketBits (DatasetNotice, PriceChange, SampleBadge), MarketSummary
│       │   └── charts/    chartSetup, PriceChart (Chart.js)
│       ├── context/       AuthContext (who is logged in)
│       ├── hooks/         useAuth
│       ├── data/          learningCatalog.js, siteConfig.js
│       ├── pages/         home/, learn/, auth/, account/, dashboard/, companies/, analysis/, trading/, portfolio/, journal/, tools/, admin/, Glossary, Search, About, Disclaimer, ComingSoon, NotFound
│       ├── routes/        AppRoutes, ProtectedRoute (+ GuestOnlyRoute), plannedPages
│       ├── styles/        variables, base, layout, components, pages, auth, dashboard, learn, market, analysis, trading, portfolio, admin (.css)
│       └── utils/         format.js, validation.js, text.js
├── server/                Express REST API
│   ├── src/
│   │   ├── config/        env.js, db.js, tradingConfig.js (starting capital, fee assumptions)
│   │   ├── models/        User, ActivityLog, LearningCategory, Lesson, LearningProgress, GlossaryTerm,
│   │   │                  Company, PriceHistory, FinancialReport, Dataset, Portfolio, Holding, Transaction,
│   │   │                  PortfolioSnapshot, WatchlistItem, JournalEntry, Announcement
│   │   ├── controllers/   auth, user, admin, dashboard, learn, glossary, search, company, market, analysis, trading, watchlist, journal,
│   │   │                  calculator, announcement, adminLearning, adminMarket
│   │   ├── services/      learningService, marketService, priceImportService (CSV), technicalService, fundamentalService, tradingService, portfolioService
│   │   ├── routes/        auth, user, admin, dashboard, learn, glossary, search, company, market, analysis, trading, watchlist, journal,
│   │   │                  calculators, announcements
│   │   ├── middleware/    auth (protect/authorize), validate, sanitize, rateLimiters, errorHandler
│   │   ├── validators/    authValidators.js
│   │   ├── utils/         ApiError, token, sendEmail, indicators (SMA, EMA, RSI, MACD, Bollinger), ratios (EPS, P/E, ROE, ROA, BVPS, DY), fees (trading costs), lessonInput (lesson editor checks)
│   │   ├── scripts/       createAdmin, ensureAdmin, importPrices, generateSampleData
│   │   ├── seed/          seedLearning.js + learning/ content; seedMarket.js + market/ (companies, sample CSVs, financials)
│   │   ├── app.js         Express app (middleware + routes)
│   │   ├── server.js      starts the API (MongoDB Atlas)
│   │   └── devMemoryServer.js  starts the API with a local dev database
│   └── tests/             auth, dashboard, learn, market, indicators, technical, ratios, fundamental, fees, trading, portfolio, calculators, admin, adminContent, robustness tests
└── docs/                  PHASE1_PLAN.md, ARCHITECTURE.md, API.md, USER_MANUAL.md, DATA_IMPORT.md, TEST_REPORT.md, SECURITY_REVIEW.md, DEPLOYMENT.md
```

## Requirements

- Node.js 20 or newer (`node -v`) and npm 10 or newer (`npm -v`)
- A MongoDB Atlas cluster (free M0) — optional until you deploy; see "Option A" below

## First-time setup (Windows PowerShell)

```powershell
cd "C:\Users\roshn\OneDrive\Desktop\nepse smart\server"
npm install
Copy-Item .env.example .env
```

Then open `server\.env` and fill in `JWT_SECRET` (generate it with the command written in the file), `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

```powershell
cd "C:\Users\roshn\OneDrive\Desktop\nepse smart\client"
npm install
Copy-Item .env.example .env
```

## Run the project (two terminals)

**Terminal 1 — backend API** (pick one option):

- **Option A — local development database (no Atlas needed):**
  ```powershell
  cd "C:\Users\roshn\OneDrive\Desktop\nepse smart\server"
  npm run dev:memory
  ```
  Data is saved in `server\.devdb`. The admin from `.env` is created and the lessons, glossary and sample market data are loaded automatically.

- **Option B — MongoDB Atlas** (put your connection string in `MONGO_URI` first):
  ```powershell
  cd "C:\Users\roshn\OneDrive\Desktop\nepse smart\server"
  npm run create-admin
  npm run seed:learning
  npm run seed:market
  npm run dev
  ```

Wait for `[server] API running at http://localhost:5000/api`.

**Terminal 2 — frontend:**

```powershell
cd "C:\Users\roshn\OneDrive\Desktop\nepse smart\client"
npm run dev
```

Open http://localhost:5173.

> Password-reset emails: if `SMTP_HOST` is empty, the reset link is printed in **Terminal 1** instead of being emailed.

## Useful commands

| Folder | Command | What it does |
|---|---|---|
| server | `npm run dev` | API with Atlas, restarts on file changes |
| server | `npm run dev:memory` | API with the local development database |
| server | `npm run create-admin` | Creates/promotes the admin account from `.env` |
| server | `npm run seed:learning` | Adds missing lessons and glossary terms (insert-only: keeps admin edits and users' progress). Add `-- --update` to reset them to the files |
| server | `npm run seed:market` | Adds missing companies, sample prices and sample financials (insert-only). Add `-- --update` to reset sample data |
| server | `npm run import:prices -- --symbol X --file X.csv --source "…"` | Imports real historical prices ([guide](docs/DATA_IMPORT.md)) |
| server | `npm run generate:sample` | Regenerates the sample price CSV files |
| server | `npm test` | Runs the automated API tests (own temporary database) |
| client | `npm run dev` | Frontend development server |
| client | `npm run build` | Production build into `client/dist` |
| client | `npm run lint` | Checks the code for mistakes |

API endpoints are documented in [docs/API.md](docs/API.md).

## Deployment

The project deploys for free: website on **Vercel**, API on **Render**, database on **MongoDB Atlas**. The configuration files (`render.yaml`, `client/vercel.json`) are ready; follow the step-by-step guide in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Run the security checklist in [docs/SECURITY_REVIEW.md](docs/SECURITY_REVIEW.md) before sharing the link.

## Development progress

| Phase | Module | Status |
|---|---|---|
| 1 | Inspection, architecture, planning ([docs/PHASE1_PLAN.md](docs/PHASE1_PLAN.md)) | ✅ Done |
| 2 | Frontend foundation, design system, navigation, home page | ✅ Done |
| 3 | Authentication and user roles | ✅ Done |
| 4 | User dashboard | ✅ Done |
| 5 | W3Schools-style learning module (33 lessons, 116-term glossary, site search) | ✅ Done |
| 6 | Company explorer and historical datasets | ✅ Done |
| 7 | Technical analysis (MA, EMA, RSI, MACD, Bollinger Bands) | ✅ Done |
| 8 | Fundamental analysis (EPS, P/E, ROE, ROA, BVPS, Dividend Yield) | ✅ Done |
| 9 | Virtual trading engine (atomic orders, fees, transaction history) | ✅ Done |
| 10 | Portfolio (performance, allocation, reset), watchlist, trading journal | ✅ Done |
| 11 | Calculators and admin panel | ✅ Done (calculators, announcements, admin dashboard, users, activity log, lesson editor with live preview, company/price CSV/financials management) |
| 12 | Testing, security review, deployment, documentation | ✅ Done (254 tests, security review, deployment config and guide, architecture, user manual, test report). Still to do by the student: deploy with your own accounts, run the UAT in docs/TEST_REPORT.md |

Pages that are not built yet show an honest **"Under development — planned for Phase N"** screen (`client/src/routes/plannedPages.js`).

**Testing note:** backend tests use Node's built-in test runner (`node:test`) with Supertest instead of Jest. Jest's sandbox breaks the MongoDB driver's connection handshake, and the built-in runner needs no extra dependency.
