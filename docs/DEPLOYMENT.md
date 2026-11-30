# Deployment guide — NEPSE Smart Invest

This puts the project online for free:

```
 Browser ──► Vercel  (React website, client/)
               │  calls  https://<your-api>.onrender.com/api
               ▼
            Render  (Express API, server/)
               │  connects with MONGO_URI
               ▼
         MongoDB Atlas  (database, free M0 cluster)
```

You need free accounts on **GitHub**, **MongoDB Atlas**, **Render** and **Vercel** (Render and Vercel can sign in with GitHub). Allow about one hour the first time. All commands are for **PowerShell**.

> The configuration is already in the repository: `render.yaml` (Render), `client/vercel.json` (Vercel: page routing, security headers, caching). You only create the accounts, paste secrets into their dashboards, and click deploy. **Never put a real password or secret into a file that is committed to GitHub.**

---

## Step 1 — Put the code on GitHub

1. On github.com click **New repository**. Name it e.g. `nepse-smart-invest`, choose **Private**, and do **not** add a README (the project has one).
2. In PowerShell, inside the project folder, first check that no secrets will be uploaded:

   ```powershell
   cd "C:\Users\roshn\OneDrive\Desktop\nepse smart"
   git status --ignored --short | Select-String ".env"
   ```

   You should see `!! server/.env` (and `!! client/.env` if you have one). The `!!` means *ignored* — good. Only the `.env.example` files are tracked.
3. Connect and upload (replace `YOUR-USERNAME`):

   ```powershell
   git remote add origin https://github.com/YOUR-USERNAME/nepse-smart-invest.git
   git push -u origin main
   ```

## Step 2 — Create the database (MongoDB Atlas)

1. On cloud.mongodb.com create a project, then **Create cluster → M0 (Free)**. Pick a region close to Nepal (e.g. Mumbai `ap-south-1` or Singapore).
2. **Database Access → Add new database user**: choose *Password*, click **Autogenerate secure password** and copy it somewhere safe. Role: *Read and write to any database*.
3. **Network Access → Add IP address → Allow access from anywhere** (`0.0.0.0/0`). Render's free plan has no fixed IP address, so this is needed; the long random password protects the database.
4. **Database → Connect → Drivers** and copy the connection string. It looks like

   ```
   mongodb+srv://<username>:<password>@<cluster-host>/?retryWrites=true&w=majority&appName=...
   ```

   Put your password in place of `<password>` and add the database name **after the `/`**:

   ```
   mongodb+srv://<username>:<password>@<cluster-host>/nepse_smart_invest?retryWrites=true&w=majority
   ```

   This full string is your **`MONGO_URI`**. Treat it like a password.

## Step 3 — Load the learning content, sample data and admin account into Atlas

Run these **from your own computer** (Render's free plan has no shell):

1. Open `server/.env` (your local, git-ignored file) and set:

   ```
   MONGO_URI=<the full string from Step 2>
   ADMIN_EMAIL=<the email you will log in with>
   ADMIN_PASSWORD=<a NEW strong password — not the one you used in development>
   ```

2. Load everything:

   ```powershell
   cd "C:\Users\roshn\OneDrive\Desktop\nepse smart\server"
   npm run seed:learning
   npm run seed:market
   npm run create-admin
   ```

   Expected: `5 categories, 33 lessons, 116 glossary terms`, `12 sample companies (6300 price rows)`, and the admin account created.
   The seeds are **insert-only** — running them again later never overwrites what admins changed on the live site.

3. (Optional) Test the API locally against Atlas with `npm run dev` and open `http://localhost:5000/api/health` — it should say `"database":"connected"`.

> Keep using `npm run dev:memory` for day-to-day development so you do not change the live database by accident. If you want, remove `MONGO_URI` from `server/.env` again after this step.

## Step 4 — Choose the website address

Vercel gives each project the address `https://<project-name>.vercel.app`. Decide the project name now, e.g. `nepse-smart-invest` → `https://nepse-smart-invest.vercel.app`. The API needs this address (`CLIENT_URL`) so that only your website may call it. If the name is taken, Vercel adds a suffix — you will update `CLIENT_URL` in Step 7.

## Step 5 — Deploy the API (Render)

1. On dashboard.render.com click **New → Blueprint** and choose your GitHub repository. Render reads `render.yaml` and shows the service **nepse-smart-invest-api** (free plan, root folder `server`).
2. Fill in the values it asks for:

   | Variable | Value |
   |---|---|
   | `MONGO_URI` | the string from Step 2 |
   | `CLIENT_URL` | the address from Step 4, e.g. `https://nepse-smart-invest.vercel.app` (no `/` at the end) |
   | `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | leave empty for now (see Step 9) |

   `JWT_SECRET` is generated automatically by Render — you never need to see it.
3. Click **Apply**. The first build takes a few minutes. When it is live, copy the service address, e.g. `https://nepse-smart-invest-api.onrender.com`.
4. Check it: open `https://<your-api>.onrender.com/api/health` → `{"success":true,"status":"ok","database":"connected",...}`.

If the deploy fails, open **Logs**. `[config] Cannot start the server` lists exactly which variable is missing; `Could not connect to MongoDB` means `MONGO_URI` or Atlas Network Access is wrong.

## Step 6 — Deploy the website (Vercel)

1. On vercel.com click **Add New → Project** and import the GitHub repository.
2. Set:
   - **Project name**: the name from Step 4
   - **Root Directory**: `client` (click *Edit* and choose the folder) — important
   - Framework preset: **Vite** (detected automatically)
   - **Environment Variables**: `VITE_API_URL` = `https://<your-api>.onrender.com/api`
3. Click **Deploy**. After about a minute you get the website address.

## Step 7 — Connect the two

If the Vercel address is different from what you entered in Step 5, go to Render → your service → **Environment**, change `CLIENT_URL` to the real Vercel address and save (Render redeploys automatically).

## Step 8 — Check the live site

| Check | Expected |
|---|---|
| Open the website | Home page with "33 Lessons"; the first visit can take up to a minute while the free API wakes up |
| Refresh on a deep page, e.g. `/companies/ECBL` | The page loads (not a 404) |
| Company page | "Sample data — not real NEPSE prices" notice with source and dates |
| Register a new account, buy 10 shares on **Virtual Trading** | Order confirmed; portfolio shows the holding |
| Log in with the admin account from Step 3 | **Admin** appears in the account menu; admin dashboard loads |
| Log in as a normal user and open `/admin` | "Access denied (403)" |
| Browser console (F12) | No red CORS or "Content Security Policy" errors |

## Step 9 — Password-reset emails (optional)

Without email settings, "Forgot password" shows *"Could not send the reset email"*; everything else works. To enable it, use any SMTP provider, for example a free **Brevo** account (SMTP host `smtp-relay.brevo.com`, port `587`) or a Gmail **app password** (host `smtp.gmail.com`, port `587`; needs 2-step verification on the Google account). In Render → **Environment** set `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` and `EMAIL_FROM` (e.g. `NEPSE Smart Invest <your-address>`), then save.

## Updating the live site

Commit and push to GitHub — Render and Vercel both redeploy automatically:

```powershell
git push
```

New lessons or sample data added to the seed files reach the live database when you run the seeds against Atlas again (Step 3); existing records are never overwritten. To load **real** historical prices, log in as admin and use **Admin → Companies & data** (see `docs/DATA_IMPORT.md`).

## Troubleshooting

| Problem | Cause and fix |
|---|---|
| Website says "Cannot reach the server" or "took too long" on the first visit | The free Render service sleeps after ~15 minutes without visitors and needs up to a minute to wake up. Try again. |
| Browser console shows a **CORS** error | `CLIENT_URL` in Render does not exactly match the website address (check `https`, no trailing `/`). |
| Console shows **Content Security Policy** blocking the API | The API is not on `*.onrender.com` (e.g. a custom domain). Add its address to `connect-src` in `client/vercel.json`. |
| Refreshing a page gives **404** on Vercel | Root Directory is not `client`, so `vercel.json` was not used. Fix it in Vercel → Settings → General. |
| Render log: `MONGO_URI is empty` / `JWT_SECRET ...` / `CLIENT_URL must be set` | Add the missing variable in Render → Environment. |
| Render log: `Could not connect to MongoDB` | Wrong password in `MONGO_URI` (special characters must be URL-encoded) or Atlas Network Access does not allow `0.0.0.0/0`. |
| Pages show no lessons or companies | Step 3 was not run against Atlas (or `MONGO_URI` has no database name, so data went to the `test` database). |
| Trades fail with a transaction error | You are not using Atlas (transactions need a replica set). Atlas clusters, including M0, are replica sets. |

## Free-plan limits to mention in the report

- Render free web service: sleeps when idle (slow first request), limited monthly hours, restarts on each deploy.
- MongoDB Atlas M0: 512 MB storage, shared resources — far more than this project needs (about 6 300 price rows and a few thousand user records).
- Vercel Hobby: for personal, non-commercial projects — suitable for a final-year project.

See `docs/SECURITY_REVIEW.md` → *Deployment checklist* before sharing the link.
