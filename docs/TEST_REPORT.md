# Test report — NEPSE Smart Invest

Date of the automated run: 30 November 2026 · Node.js 22.18 · Windows 11

Testing was done at four levels:
1. **Automated API tests** (unit and integration).
2. **Calculation checks** against worked examples written in the lessons.
3. **Manual browser checks** after each development phase, plus a production-mode rehearsal.
4. **User acceptance testing (UAT)** with a small group of users (proposal objective 7). The form for this is in section 5; it still has to be carried out.

---

## 1. Automated tests

**Tools:** Node.js built-in test runner (`node:test`), Supertest for HTTP requests, `mongodb-memory-server` (a fresh in-memory MongoDB replica set for each test file, wiped between tests, so tests never touch real data).

**Run:** `cd server; npm test`

**Result: 254 tests, 254 passed, 0 failed** (248 at the end of Phase 12, plus 6 added during the QA pass in `docs/QA_REPORT.md`).

| Test file | Tests | What is tested |
|---|---:|---|
| `auth.test.js` | 20 | Register (validation, duplicate email, role cannot be chosen), login (wrong password, unknown email, deactivated account), `/me`, forgot/reset password (token hashing, expiry, single use), token rejected after password change, password change |
| `learn.test.js` | 26 | Seed safety (no duplicates, every lesson valid), curriculum order, lesson page with previous/next across categories, related lessons, progress mark/unmark, glossary filters and search, site search |
| `dashboard.test.js` | 3 | Dashboard summary for a new and an active user |
| `market.test.js` | 20 | CSV parsing (column names, bad dates, high/low rules, duplicates), import and re-import, company list/filters/search, company page, price ranges, compare (rebased to 100), dataset source shown |
| `indicators.test.js` | 19 | SMA, EMA, RSI, MACD and Bollinger Bands against hand-calculated values, edge cases (too few prices, flat prices) |
| `technical.test.js` | 9 | Technical analysis endpoint: default and custom periods, invalid settings, ranges, signals |
| `ratios.test.js` | 17 | EPS, P/E, ROE, ROA, BVPS, P/B, dividend yield, payout ratio; missing and "not meaningful" cases (e.g. negative earnings) |
| `fundamental.test.js` | 11 | Fundamental analysis endpoint, sector comparison, growth, companies without financial figures |
| `fees.test.js` | 10 | Brokerage slabs and minimum, SEBON fee, DP charge, capital gains tax (short/long term, no tax on loss) |
| `trading.test.js` | 22 | Preview and orders, average cost, realized P/L, not enough cash, overselling, five simultaneous buys or sells cannot overspend or oversell, invalid quantities, unknown or price-less companies, prices never taken from the client, ledger reconciliation |
| `portfolio.test.js` | 14 | Valuation, allocation, performance snapshots, portfolio reset, watchlist (duplicates, ownership), journal (CRUD, ownership, links to transactions) |
| `calculators.test.js` | 8 | Fee, profit/loss (break-even price) and affordable-quantity calculators |
| `admin.test.js` | 10 | 401/403 on every admin route, overview statistics, user search, activate/deactivate, role change, no self-change, announcements CRUD and drafts |
| `adminContent.test.js` | 18 | Categories and lessons (block cleaning, error messages per block, drafts hidden, progress moved with a lesson, deletion clean-up), seeds keep admin edits, companies, CSV dry run and import, 2 MB upload limit, sample-data rules, financial figures, delete protection |
| `robustness.test.js` | 45 | 42 malformed or hostile requests (NoSQL operators, regex bombs, 5 000-character strings, negative pages, broken CSV) never cause a server error; equal login timing for unknown emails; role cannot be changed through the profile |
| `rateLimit.test.js` | 2 | API limit counted per account (not per shared IP), limits leave room for classrooms |
| **Total** | **254** | |

Static checks: `npm run lint` (oxlint) on the client — no warnings; `npm run build` — succeeds, main bundle 476 KB (143 KB gzipped); `npm audit --omit=dev` — 0 vulnerabilities in server and client.

## 2. Calculation checks against the lessons

Numbers used as worked examples in the lessons were recomputed by the API and compared:

| Check | Lesson example | API result |
|---|---|---|
| Simple moving average | 410 and 416 | ✔ equal |
| Exponential moving average | 416.67 | ✔ equal |
| RSI | 66.67 | ✔ equal |
| Bollinger Bands | 470 – 530 | ✔ equal |
| ECBL fundamentals | EPS 25, P/E 20, ROE 12.5 %, ROA 1 %, BVPS 200, P/B 2.5, dividend yield 3 %, payout 60 % | ✔ equal |
| Trade example (fees and tax) | buy cost NPR 40,150; CGT NPR 423.94; net profit NPR 5,228.56 | ✔ equal |

The SMA and Bollinger values for ECBL were also recalculated independently from the CSV file and matched the API.

## 3. Manual browser checks

After each phase the new pages were opened in a browser at desktop width and at mobile width (checking for horizontal overflow), with the browser console checked for errors. Problems found this way were fixed before committing; examples:

| Problem found | Fix |
|---|---|
| Logging out sent the user to the login page instead of home | Logout flag in the auth context |
| After login the user did not return to the page they came from | Login honours the original page |
| A network error on page load logged the user out | Token cleared only when the server answers 401 |
| 1-year change differed between two pages | Both use the first trading day inside the 12-month window |
| Trade preview did not refresh after an order; stale quote after switching company | Refresh key and quote guard |
| Portfolio chart exaggerated small changes | Y-axis range fixed around the starting capital |
| RSI axis labels skipped; compare chart labels overlapped | Chart options adjusted |

**Not yet checked in a browser:** the Phase 11 part B admin pages (lesson editor, companies and data). Their API behaviour is covered by `adminContent.test.js`; a manual check with an admin account is still to be done.

### Production-mode rehearsal (Phase 12)
The API was run with `NODE_ENV=production` against an empty database, seeded with the same commands used for Atlas, and the built website was served with the same headers as `vercel.json`. Checked and passed:

- seeds loaded 33 lessons and 6 300 price rows; the server refused a placeholder secret
- CORS returns only the website origin; security headers present; no `X-Powered-By`; no error details leaked
- direct link to a deep page loads; charts render under the Content Security Policy with no console errors
- register → buy 10 shares (201) → sell 11 refused (400) → normal user on an admin route (403)

## 4. Known limitations

- Market data is historical and partly fictional (sample companies). Real prices must be loaded by an administrator from a CSV file.
- The free Render plan sleeps when idle; the first request can take up to a minute.
- Password-reset emails need SMTP settings; without them the feature shows an error.
- Rate limits are kept in memory (one server instance).

## 5. User acceptance testing (to be completed)

Proposal objective 7 asks for an evaluation with a limited number of users. Suggested plan: 5–10 participants (students or beginner investors), each doing the tasks below on the deployed site, then answering the questions. **Record the real results here — the table is intentionally empty.**

### Tasks

| # | Task | Success when |
|---|---|---|
| T1 | Create an account | Reaches the dashboard |
| T2 | Find and complete the lesson "Introduction to NEPSE" | Lesson marked completed |
| T3 | Look up "Book closure" in the glossary | Definition found |
| T4 | Open a company and say its last price and the data source | Both stated correctly |
| T5 | Read the RSI of a company on the Technical Analysis page | Value stated |
| T6 | Buy 10 shares of any company and read the total fees | Order placed, fees stated |
| T7 | Sell 5 of them and find the realized profit/loss | Value stated |
| T8 | Add a company to the watchlist and write a journal entry | Both saved |

### Questions (1 = strongly disagree … 5 = strongly agree)

1. The lessons were easy to understand.
2. I could find what I was looking for.
3. The charts and indicators were understandable.
4. Virtual trading helped me understand how buying and selling works.
5. It was always clear that the data is historical/sample and the money is virtual.
6. I would use this platform to learn before investing real money.
7. Open question: what was confusing, and what would you add?

### Results

| Participant | T1 | T2 | T3 | T4 | T5 | T6 | T7 | T8 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Comments |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| P1 | | | | | | | | | | | | | | | |
| P2 | | | | | | | | | | | | | | | |
| P3 | | | | | | | | | | | | | | | |
| P4 | | | | | | | | | | | | | | | |
| P5 | | | | | | | | | | | | | | | |
| **Summary** | | | | | | | | | | | | | | | |
