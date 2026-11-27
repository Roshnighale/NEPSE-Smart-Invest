# NEPSE Smart Invest

**An Integrated Investor Learning, Market Analysis, and Virtual Trading Platform**
BIT Final-Year Project · MERN Stack (MongoDB, Express.js, React.js, Node.js)

> Educational platform only. Uses stored historical datasets, not live NEPSE data. Virtual trading uses simulated money. Not financial advice.

---

## Project structure

```
nepse smart/
├── client/                React frontend (Vite)
│   └── src/
│       ├── api/           axios.js (shared client + token), authApi, dashboardApi, learnApi
│       ├── components/
│       │   ├── common/    Icon, BrandLogo, SearchBox, Feedback, PageHeader, FormField, StatCard
│       │   ├── layout/    Navbar, UserMenu, TopicBar, Footer, MainLayout
│       │   └── learn/     BlockRenderer, LessonSidebar, TableOfContents
│       ├── context/       AuthContext (who is logged in)
│       ├── hooks/         useAuth
│       ├── data/          learningCatalog.js, siteConfig.js
│       ├── pages/         home/, learn/, auth/, account/, dashboard/, Glossary, Search, About, Disclaimer, ComingSoon, NotFound
│       ├── routes/        AppRoutes, ProtectedRoute (+ GuestOnlyRoute), plannedPages
│       ├── styles/        variables, base, layout, components, pages, auth, dashboard, learn (.css)
│       └── utils/         format.js, validation.js, text.js
├── server/                Express REST API
│   ├── src/
│   │   ├── config/        env.js, db.js
│   │   ├── models/        User, ActivityLog, LearningCategory, Lesson, LearningProgress, GlossaryTerm
│   │   ├── controllers/   auth, user, admin, dashboard, learn, glossary
│   │   ├── services/      learningService (curriculum, progress summary)
│   │   ├── routes/        auth, user, admin, dashboard, learn, glossary
│   │   ├── middleware/    auth (protect/authorize), validate, sanitize, rateLimiters, errorHandler
│   │   ├── validators/    authValidators.js
│   │   ├── utils/         ApiError, token, sendEmail
│   │   ├── scripts/       createAdmin, ensureAdmin
│   │   ├── seed/          seedLearning.js + learning/ (categories, lessons, glossary content)
│   │   ├── app.js         Express app (middleware + routes)
│   │   ├── server.js      starts the API (MongoDB Atlas)
│   │   └── devMemoryServer.js  starts the API with a local dev database
│   └── tests/             auth, dashboard, learn tests (node:test + Supertest)
└── docs/                  PHASE1_PLAN.md, API.md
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
  Data is saved in `server\.devdb`. The admin from `.env` is created and the lessons/glossary are loaded automatically.

- **Option B — MongoDB Atlas** (put your connection string in `MONGO_URI` first):
  ```powershell
  cd "C:\Users\roshn\OneDrive\Desktop\nepse smart\server"
  npm run create-admin
  npm run seed:learning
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
| server | `npm run seed:learning` | Loads/updates lessons and glossary (keeps users' progress) |
| server | `npm test` | Runs the automated API tests (own temporary database) |
| client | `npm run dev` | Frontend development server |
| client | `npm run build` | Production build into `client/dist` |
| client | `npm run lint` | Checks the code for mistakes |

API endpoints are documented in [docs/API.md](docs/API.md).

## Development progress

| Phase | Module | Status |
|---|---|---|
| 1 | Inspection, architecture, planning ([docs/PHASE1_PLAN.md](docs/PHASE1_PLAN.md)) | ✅ Done |
| 2 | Frontend foundation, design system, navigation, home page | ✅ Done |
| 3 | Authentication and user roles | ✅ Done |
| 4 | User dashboard | ✅ Done |
| 5 | W3Schools-style learning module | 🔶 In progress — system, glossary (83 terms) and 22 of 33 lessons done (Basics, Investment Fundamentals, Technical Analysis); Fundamental Analysis and Risk Management next |
| 6 | Company explorer and historical datasets | Planned |
| 7 | Technical analysis | Planned |
| 8 | Fundamental analysis | Planned |
| 9 | Virtual trading engine | Planned |
| 10 | Portfolio, watchlist, trading journal | Planned |
| 11 | Calculators and admin panel | Planned |
| 12 | Testing, security review, deployment, documentation | Planned |

Pages that are not built yet show an honest **"Under development — planned for Phase N"** screen (`client/src/routes/plannedPages.js`).

**Testing note:** backend tests use Node's built-in test runner (`node:test`) with Supertest instead of Jest. Jest's sandbox breaks the MongoDB driver's connection handshake, and the built-in runner needs no extra dependency.
