# Security review — NEPSE Smart Invest (Phase 12)

Reviewed: November 2026, at the end of Phase 11. Scope: the Express API (`server/`) and the React website (`client/`).
NEPSE Smart Invest is an educational platform: it has **no real money, no broker connection and no payment data**, which keeps the attack surface small. The main assets to protect are user accounts (email, password, profile), users' learning/trading records, and the integrity of admin-managed content.

## 1. Summary

| Area | Result |
|---|---|
| Dependency vulnerabilities (`npm audit --omit=dev`, server and client) | 0 found |
| Secrets in the Git repository | None — only `.env.example` files with placeholders are tracked; `.env` and the local database folder are git-ignored |
| Malformed / hostile input (44 automated cases) | No endpoint returns HTTP 500 |
| Issues found and fixed in this review | 3 (see section 4) |
| Accepted risks | 4 (see section 5) |

## 2. Controls in place

### Authentication
- Passwords hashed with **bcrypt, cost 12**; never returned by the API (`select: false` and removed in `toJSON`).
- Password rule: 8–128 characters with at least one letter and one number (checked on the server).
- **JWT** signed with HS256 (algorithm pinned when verifying), secret of at least 32 characters required at start-up, 1-day expiry.
- A token stops working when the password is changed (`passwordChangedAt`) or the account is deactivated.
- Login answers "Invalid email or password" for both unknown email and wrong password, and **takes the same time** for both (dummy bcrypt check — fixed in this review).
- Password reset: 32 random bytes, only the SHA-256 hash is stored, valid 15 minutes, single use; "forgot password" gives the same answer whether or not the email exists.
- Rate limits per IP: login/register 20 per 15 min, forgot-password 5 per hour, whole API 300 per 15 min.

### Authorisation (RBAC and ownership)
- `protect` + `authorize('admin')` on every `/api/admin/*` route; automated tests check **every admin route** returns 401 for guests and 403 for normal users.
- The role is never read from a request: registration always creates a `user`; the profile update accepts only `fullName` and `phone`.
- Every user-owned record (journal entries, watchlist, transactions, holdings, learning progress) is queried with `user: req.user._id`, so one user can never read or change another user's data.
- Admins cannot change their own role/status, and a safety check prevents removing the last active admin.

### Virtual trading integrity
- Prices come **only from the database** — the browser sends symbol, side and quantity, never a price.
- Orders run inside a **MongoDB transaction** with conditional updates (`cashBalance >= cost`, `quantity >= sellQty`), so double-clicks or parallel requests cannot overspend or oversell.
- Quantities are validated as whole numbers within configured limits.

### Input handling
- `express-validator` rules on every route that accepts input; Mongoose schema validation as a second layer.
- NoSQL-injection protection: keys starting with `$` or containing `.` are removed from body, query and params (`middleware/sanitize.js`); tested with `{ "$ne": null }` style logins.
- Every user-supplied search text is **regex-escaped** before use (no ReDoS or regex injection).
- JSON body limit 100 KB (2 MB only for the admin CSV upload route, parsed after the admin check).
- Lesson content is stored as typed text blocks, not HTML, and rendered by React — **no `dangerouslySetInnerHTML` anywhere** in the client, so admin or user text cannot inject scripts. The only HTML the server builds (the reset email) escapes the user's name.

### Transport, headers and errors
- `helmet` security headers on the API; CORS allows only `CLIENT_URL`.
- In production the server refuses to start without `MONGO_URI`, a strong `JWT_SECRET` (no placeholder) and an explicit `CLIENT_URL` (added in this review).
- Errors return `{ success: false, message }`; stack traces are never sent in production and 500 messages are replaced by "Internal server error".
- `trust proxy` is set to 1, so rate limits use the real visitor IP behind Render's proxy.

### Accountability
- Activity log for logins, failed logins, password changes, trades and every admin action (kept 180 days, TTL index).

### Data honesty (project rule)
- Every price and financial figure points to a dataset with a source and dates; sample data is always labelled SAMPLE and cannot be relabelled as real by an admin; "latest" means the last day in the dataset, never live.

## 3. How it was tested

| Test file | What it proves |
|---|---|
| `auth.test.js` | registration, login, wrong passwords, reset tokens, token invalidation after password change |
| `admin.test.js`, `adminContent.test.js` | 401/403 on every admin route, no self-demotion, content rules |
| `trading.test.js`, `portfolio.test.js` | no overspending/overselling, server-side prices, transaction rollback |
| `robustness.test.js` (new) | 44 malformed/hostile requests (operator objects, regex bombs, 5 000-character strings, negative pages, broken CSV) never cause a 500; equal login timing; profile update cannot change role |

Run all tests: `cd server; npm test`.

## 4. Issues found and fixed in this review

| # | Issue | Risk | Fix |
|---|---|---|---|
| 1 | A login with an unknown email skipped the bcrypt check and answered much faster (no bcrypt work), so an attacker could tell which emails are registered | Low | Unknown emails are checked against a dummy bcrypt hash (`authController.js`); covered by a timing test |
| 2 | In production, a missing `CLIENT_URL` silently fell back to `http://localhost:5173`, breaking the site, and a placeholder `JWT_SECRET` would be accepted | Low | Start-up check refuses both in production (`config/env.js`) |
| 3 | The home page showed lesson counts and "popular" links from a built-in list, which would drift from the real content once admins edit lessons (data honesty) | Low | Home page now uses the live curriculum from the API |

## 5. Accepted risks (documented, not fixed)

| Risk | Why accepted | Mitigation |
|---|---|---|
| The login token is kept in `localStorage`, readable by JavaScript if an XSS bug ever existed | Simple and standard for a student SPA on a different domain from its API; cookies would need CSRF protection and cross-site cookie settings | React escaping, no raw HTML, CSP headers on the website (Phase 12 part B), 1-day token expiry |
| Registration says "an account with this email already exists" | Users need this message; rate limiting (20 per 15 min) makes bulk probing slow | Rate limit |
| Rate limits are kept in memory per server instance | One Render instance is used; limits reset on restart | Acceptable for the project scale; a Redis store would be needed for several instances |
| No email verification or two-factor login | No real money or personal financial data is held | Could be added as future work |

## 6. Deployment checklist (security)

- [ ] Strong random `JWT_SECRET` (at least 32 characters) set in Render — generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- [ ] `NODE_ENV=production`, `CLIENT_URL` = the exact Vercel address (no trailing slash)
- [ ] MongoDB Atlas: a database user with access to this database only, a strong password, and network access limited as far as Render allows
- [ ] Admin account created with `npm run create-admin` and a strong password; the default/dev admin password is not reused
- [ ] `.env` files never committed (check `git status` before every commit)
- [ ] HTTPS only (Vercel and Render provide it automatically)
