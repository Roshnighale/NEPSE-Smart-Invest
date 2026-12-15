# NEPSE Smart Invest — Handover guide for any AI assistant (and for me)

> **How to use this file**
> 1. Open a new chat with Claude (free or Pro, claude.ai or Claude Code).
> 2. Paste this **whole file** as your first message, or attach it.
> 3. Then ask your question. Section 10 has ready-made prompts.
> 4. When asking about code, also attach the file(s) involved (paths are in section 4).
>
> If you use **Claude Code** inside the project folder, it reads `CLAUDE.md` automatically, which points here.

---

## 1. Message to the AI assistant

You are helping a BIT final-year student (beginner level in programming) with their finished project **NEPSE Smart Invest**. Please:

- Explain things simply, step by step, and give **Windows PowerShell** commands, one per code block.
- **Inspect before changing**: ask to see the relevant file before editing it; give exact file paths.
- **Do not rewrite working code** without explaining why. Keep the existing structure, style and libraries.
- Respect the project rules in section 7 (no real money, no live data claims, no secrets in Git, no Tailwind, etc.).
- After any change, tell the student how to test it (`npm test` in `server`, `npm run lint` and `npm run build` in `client`, and what to check in the browser).
- Never ask for or print passwords, the JWT secret or the MongoDB connection string.

## 2. What the project is

**NEPSE Smart Invest — An Integrated Investor Learning, Market Analysis and Virtual Trading Platform** for the Nepal Stock Exchange (NEPSE). BIT final-year project, MERN stack.

Beginners can:
- **Learn**: 5 categories, 33 W3Schools-style lessons, progress tracking, 116-term glossary, site search.
- **Explore companies**: sectors, historical price charts and tables, financial figures, compare 2–4 companies.
- **Technical analysis**: SMA, EMA, RSI, MACD, Bollinger Bands (adjustable periods).
- **Fundamental analysis**: EPS, P/E, ROE, ROA, BVPS, P/B, dividend yield, payout ratio.
- **Virtual trading**: NPR 1,00,000 virtual cash; NEPSE-style brokerage slabs, SEBON fee, DP charge, capital gains tax.
- **Portfolio, watchlist, trading journal, dashboard, 4 investment calculators, announcements.**
- **Admin panel**: users, lesson editor with live preview, companies, CSV price upload, financial figures, announcements, activity log.

**Not included (out of scope by design):** real-money trading, broker integration, live market data, AI/price prediction, international markets.

**Data:** the 12 visible companies are **fictional SAMPLE companies** with generated prices (24 Nov 2024 – 26 Nov 2026) and two fiscal years of financials (2080/81, 2081/82), always labelled "Sample". 14 real NEPSE company profiles (NABIL, UPPER, NTC …) exist in the database but are **hidden from users until an admin uploads their real prices** (CSV).

## 3. Current status (as of December 2026)

| Item | Status |
|---|---|
| Phases 1–12 (planning → features → testing, security review, deployment config, documentation) | ✅ Done |
| Automated tests | ✅ 254 passing (`cd server; npm test`) |
| Code on GitHub | ✅ https://github.com/Roshnighale/NEPSE-Smart-Invest (branch `main`) |
| Online deployment (Vercel + Render + MongoDB Atlas) | ⏳ Not done yet — follow `docs/DEPLOYMENT.md` |
| Browser check of admin lesson editor and Companies & data pages | ⏳ To do (covered by tests, not yet clicked through) |
| User acceptance testing (proposal objective 7) | ⏳ To do — form in `docs/TEST_REPORT.md` section 5 |
| Viva preparation | ✅ `docs/NEPSE_Smart_Invest_Viva_Questions.pdf` (179 questions with answers) |

## 4. Technology and folder map

| Part | Technology |
|---|---|
| Frontend (`client/`) | React 19, Vite, React Router 7, Axios, Chart.js 4 (react-chartjs-2), **plain CSS** (no Tailwind), lint with oxlint |
| Backend (`server/`) | Node.js 22, Express 5, Mongoose 9 (CommonJS `require`), JWT (jsonwebtoken), bcryptjs, express-validator, helmet, cors, express-rate-limit, csv-parse, nodemailer |
| Database | MongoDB — **must be a replica set** (trades use transactions). Local: in-memory replica set; production: MongoDB Atlas |
| Tests | Node built-in runner `node:test` + Supertest + mongodb-memory-server (**not Jest**) |
| Hosting (planned) | Website → Vercel, API → Render, DB → Atlas (`render.yaml`, `client/vercel.json`) |

```
nepse smart/
├── README.md               overview, commands, progress
├── CLAUDE.md               short note for Claude Code (points to this guide)
├── render.yaml             Render deployment settings for the API
├── docs/                   ARCHITECTURE, API, USER_MANUAL, DATA_IMPORT, TEST_REPORT,
│                           SECURITY_REVIEW, DEPLOYMENT, PHASE1_PLAN, this guide, viva PDF
├── server/
│   ├── .env                LOCAL SECRETS — never commit, never share
│   ├── .env.example        placeholders (safe to commit)
│   ├── src/app.js          Express app: security middleware + all routes
│   ├── src/server.js       production start (needs MONGO_URI)
│   ├── src/devMemoryServer.js  local start with built-in database (use this for development)
│   ├── src/config/         env.js, db.js, tradingConfig.js (capital + fee rates)
│   ├── src/routes/         15 routers, 71 endpoints (all under /api)
│   ├── src/controllers/    request handlers (auth, learn, company, trading, admin, …)
│   ├── src/services/       business logic (tradingService = trading engine, marketService, …)
│   ├── src/models/         17 Mongoose models (User, Lesson, Company, PriceHistory, Transaction, …)
│   ├── src/middleware/     auth (protect/authorize), validate, sanitize, rateLimiters, errorHandler
│   ├── src/utils/          indicators.js, ratios.js, fees.js, lessonInput.js, token.js, sendEmail.js
│   ├── src/seed/           lesson/glossary content + sample market data (insert-only)
│   ├── src/scripts/        createAdmin, ensureAdmin, importPrices, generateSampleData
│   └── tests/              15 test files
└── client/
    ├── .env                optional local setting (VITE_API_URL)
    ├── vercel.json         Vercel routing + security headers
    └── src/
        ├── api/            axios.js (token + base URL) and one file per area
        ├── context/        AuthContext (current user, login/logout)
        ├── routes/         AppRoutes.jsx (all pages), ProtectedRoute.jsx
        ├── pages/          home, learn, companies, analysis, trading, portfolio, journal, tools, admin, auth, …
        ├── components/     layout, common, learn, market, charts
        └── styles/         one CSS file per area + variables.css
```

## 5. How to run it on Windows (step by step)

You need **two PowerShell terminals**. First time only: Node.js 20+ installed (`node -v`).

**Terminal 1 — backend**
```powershell
cd "C:\Users\roshn\OneDrive\Desktop\nepse smart\server"
```
```powershell
npm install
```
```powershell
npm run dev:memory
```
Wait for `API running at http://localhost:5000/api`. Leave it open.
> Use `npm run dev:memory`, **not** `npm run dev`. `npm run dev` needs a MongoDB Atlas address (`MONGO_URI`) and stops with "MONGO_URI is empty" if it is not set.

**Terminal 2 — website**
```powershell
cd "C:\Users\roshn\OneDrive\Desktop\nepse smart\client"
```
```powershell
npm install
```
```powershell
npm run dev
```
Open **http://localhost:5173**.

**Admin login** — the admin account is created automatically from `server/.env`. To see the email/password (on your own screen only):
```powershell
Get-Content "C:\Users\roshn\OneDrive\Desktop\nepse smart\server\.env" | Select-String "ADMIN_"
```
If you are already logged in as a normal user: click your initials (top right) → **Log out** → **Log in** with the admin details → **Admin panel** appears in the menu.

**Run the tests** (takes 2–4 minutes):
```powershell
cd "C:\Users\roshn\OneDrive\Desktop\nepse smart\server"; npm test
```

**Check the frontend code:**
```powershell
cd "C:\Users\roshn\OneDrive\Desktop\nepse smart\client"; npm run lint; npm run build
```

**Stop:** press `Ctrl + C` in each terminal.

**Save work to GitHub after any change:**
```powershell
cd "C:\Users\roshn\OneDrive\Desktop\nepse smart"
```
```powershell
git add -A
```
```powershell
git commit -m "Describe the change"
```
```powershell
git push
```

## 6. Common problems and fixes

| Problem | Fix |
|---|---|
| `MONGO_URI is empty` | You ran `npm run dev`. Use `npm run dev:memory` for local work. |
| `Port 5000 is already in use` / `EADDRINUSE` | An old backend is still running. Close other terminals (or end `node` in Task Manager) and start again. |
| Website says "Cannot reach the server" | Terminal 1 (backend) is not running or crashed — read its last lines. |
| Admin pages show "Access denied (403)" | You are logged in as a normal user. Log out and log in with the admin account. |
| Login says "Too many attempts" | Rate limit (20 tries per 15 minutes). Wait, or restart the backend. |
| A company is missing from the explorer | Only companies **with price data** are shown. Upload prices in Admin → Companies & data. |
| Lessons edited by admin got "reset" | They don't: seeds are insert-only. Only `npm run seed:learning -- --update` overwrites them. |
| `npm` not recognised | Install Node.js LTS from nodejs.org, then open a new terminal. |
| Tests fail with a MongoDB timeout the first time | The test database downloads MongoDB once; run `npm test` again with internet on. |
| `git push` rejected | Run `git pull` then `git push`. Ask the AI with the exact error text. |

## 7. Project rules (keep these when changing anything)

1. **Educational only**: no real money, no broker connection, no live prices, no AI predictions, no buy/sell advice.
2. **Data honesty**: every price/financial number points to a `Dataset` with its source and dates; sample data stays labelled SAMPLE; "latest" means the last day in the dataset. Companies without price data are hidden from users.
3. **Security**: passwords hashed with bcrypt; JWT; admin routes use `protect` + `authorize('admin')`; personal data always filtered by the logged-in user; validate every input on the server; never trust prices or roles sent by the browser.
4. **Trades** go through `server/src/services/tradingService.js` inside a MongoDB transaction with conditional updates — do not bypass it.
5. **Secrets**: never commit `server/.env` or `client/.env`; only `.env.example` with placeholders.
6. **Style**: plain CSS (no Tailwind/Bootstrap); React function components; server uses CommonJS `require`.
7. **Lessons** are stored as typed blocks (heading, paragraph, list, steps, table, example, tip, warning, formula) — never raw HTML.
8. **Seeds are insert-only** (they never overwrite admin edits).
9. **Fee rates** live only in `server/src/config/tradingConfig.js`.
10. Every change should keep `npm test` (server) and `npm run lint` + `npm run build` (client) passing.

## 8. Key facts the AI may need

- **Fees** (educational assumptions): brokerage on the whole amount — 0.36% up to NPR 50,000; 0.33% up to 5 lakh; 0.31% up to 20 lakh; 0.27% up to 1 crore; 0.24% above; minimum NPR 10. SEBON fee 0.015% (buy and sell). DP charge NPR 25 per sell. Capital gains tax on profit: 7.5% if held ≤ 365 days, 5% if longer.
- **Trading**: price = close of the latest stored day (server side only); quantity 1–1,00,000 whole shares; average cost includes fees.
- **Indicators**: SMA; EMA seeded with SMA, k = 2/(n+1); RSI with Wilder smoothing (default 14); MACD 12/26/9; Bollinger 20 days, 2 population SD.
- **Ratios**: EPS = profit/shares; P/E = price/EPS; ROE = profit/equity; ROA = profit/assets; BVPS = equity/shares; dividend per share = cash dividend % × NPR 100 face value. Each ratio returns `ok`, `missing` or `not_meaningful` with a reason.
- **Auth**: JWT in localStorage key `nsi_token`, 1-day expiry; invalid after password change or deactivation. Rate limits: 20 login/register per 15 min, 5 reset requests per hour, 300 API calls per 15 min.
- **Main API groups** (`/api/...`): `auth`, `users`, `dashboard`, `learn`, `glossary`, `search`, `companies`, `market`, `analysis`, `trading`, `watchlist`, `journal`, `calculators`, `announcements`, `admin`. Full list: `docs/API.md`.
- **Environment variables** (`server/.env`): `NODE_ENV, PORT, MONGO_URI, JWT_SECRET, JWT_EXPIRES_IN, CLIENT_URL, SMTP_*, EMAIL_FROM, VIRTUAL_INITIAL_CAPITAL, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD`. Client: `VITE_API_URL`.

## 9. Which document answers what

| Need | Open |
|---|---|
| Overview, commands | `README.md` |
| How the system is built (diagrams, data model, flows) | `docs/ARCHITECTURE.md` |
| Every API endpoint | `docs/API.md` |
| How to use the website (learner + admin) | `docs/USER_MANUAL.md` |
| Loading real NEPSE prices | `docs/DATA_IMPORT.md` |
| Tests and results, UAT form | `docs/TEST_REPORT.md` |
| Security | `docs/SECURITY_REVIEW.md` |
| Putting it online | `docs/DEPLOYMENT.md` |
| Original requirements and plan | `docs/PHASE1_PLAN.md` |
| Viva questions with answers | `docs/NEPSE_Smart_Invest_Viva_Questions.pdf` |

## 10. Ready-made prompts (copy, fill in the brackets, paste after this guide)

**Running and errors**
- "I am trying to run NEPSE Smart Invest on Windows. I ran `[command]` in `[folder]` and got this error: `[paste the full error]`. What does it mean and what exactly should I type?"
- "Explain, step by step, how to start the backend and the website and log in as admin."
- "My tests fail. Here is the output of `npm test`: `[paste]`. Which test fails, why, and how do I fix it without breaking anything else?"

**Understanding the code (attach the file)**
- "Explain this file line by line in simple words: `[path]`. What would break if I removed it?"
- "Walk me through what happens, file by file, when a user clicks Buy on the Virtual Trading page."
- "How does login work in this project? Show me the files involved and the order they run."
- "Explain how RSI is calculated in `server/src/utils/indicators.js` with a small numeric example."

**Changing or adding features (attach the related files)**
- "I want to change `[what]`. Which files must change? Show me the exact edits, explain each, and tell me how to test it. Keep the project rules in section 7."
- "Add `[new feature]` to NEPSE Smart Invest. First list the files you need to see, then plan the change, then give the code."
- "The brokerage rate changed to `[new rates]`. Update it correctly and tell me which tests to check."
- "Help me add a new lesson about `[topic]` using the admin lesson editor (blocks: heading, paragraph, list, steps, table, example, tip, warning, formula)."

**Data**
- "I downloaded real prices for `[SYMBOL]` as a CSV. Help me check the format (Date, Open, High, Low, Close, Volume) and import it through Admin → Companies & data."
- "How do I add a real company and its financial figures (fiscal year like 2081/82) correctly?"

**Deployment and GitHub**
- "Guide me through `docs/DEPLOYMENT.md` one step at a time. I am at step `[n]`. Wait for my confirmation before the next step." (Attach `docs/DEPLOYMENT.md`.)
- "Render shows this error in the logs: `[paste]`. What is wrong?"
- "My live website shows a CORS / Content Security Policy error: `[paste]`. How do I fix it?"
- "I made changes. Give me the exact git commands to commit and push them to GitHub."

**Report, viva and presentation**
- "Using this guide and `docs/ARCHITECTURE.md`, help me write the `[chapter, e.g. System Design]` chapter of my BIT project report in simple academic English."
- "Ask me viva questions about my project one at a time, wait for my answer, then correct me." (Attach the viva PDF or `docs/TEST_REPORT.md`.)
- "Explain the difference between technical and fundamental analysis using examples from my project."
- "Help me make a 10-slide presentation outline for my project defence."
- "Help me prepare and analyse the user acceptance test in `docs/TEST_REPORT.md` section 5. Here are my participants' answers: `[paste]`."

**Tips for good answers**
- Always paste the **full** error message and say which folder and command you used.
- Attach the files the AI asks for — it cannot see your computer.
- Ask for **one step at a time** if you are unsure.
- If an answer suggests deleting files, changing `.env`, or rewriting large parts, ask "Why? Is there a smaller change?" first.

## 11. Remaining to-do list

1. Deploy the project (`docs/DEPLOYMENT.md`): GitHub ✅ → MongoDB Atlas → load data into Atlas → Render → Vercel → check the live site.
2. Log in as admin (locally or live) and click through Lessons and Companies & data.
3. Run the user acceptance test with 5–10 people and fill in `docs/TEST_REPORT.md` section 5.
4. Optional: load real historical prices for a few real NEPSE companies (they then appear automatically).
5. Prepare the viva with `docs/NEPSE_Smart_Invest_Viva_Questions.pdf`, especially the "YOUR ANSWER" questions.
