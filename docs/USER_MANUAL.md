# User manual — NEPSE Smart Invest

NEPSE Smart Invest is a free **educational** website for learning about the Nepal Stock Exchange. You can read lessons, study historical company data, use technical and fundamental analysis, and practise buying and selling shares with **virtual money**.

> **Important:** nothing on this website is real trading or financial advice. Prices come from stored historical datasets — never live NEPSE prices — and many companies are clearly labelled **Sample** (fictional, for learning). Virtual money cannot be withdrawn or deposited.

---

## Part 1 — For learners

### 1.1 Getting around

| Where | What you find |
|---|---|
| Top menu | **Learn**, **Companies**, **Analysis** (Technical Analysis, Fundamental Analysis, Compare Companies), **Virtual Trading**, **Calculators**, **Glossary**, and the search box |
| Green topic bar | The five learning categories, from *Stock Market Basics* to *Risk Management* |
| Account menu (your initials, top right) | **My dashboard**, **Virtual portfolio**, **Watchlist**, **Trading journal**, **Profile settings**, **Log out** |
| Footer | About the project, Disclaimer & Data Sources, Announcements |

On a phone, the top menu opens with the **☰** button.

### 1.2 Creating an account

1. Click **Sign up free**, enter your full name, email and a password (at least 8 characters with a letter and a number). Phone is optional.
2. You are logged in straight away and receive **NPR 1,00,000 of virtual cash**.
3. Forgot your password? Use **Forgot password?** on the login page; a reset link valid for 15 minutes is emailed to you.

Learning pages, company pages, analysis, the glossary and calculators work **without** an account. An account is needed to track lesson progress, trade, and keep a watchlist and journal.

### 1.3 Learning

1. Open **Learn** (or a category in the topic bar). Lessons are listed in a recommended order.
2. In a lesson, the left menu lists every lesson; **On this page** jumps to sections; **Previous / Next** move through the whole course.
3. Each lesson ends with **Important terminology** and **Key takeaways**.
4. Click **Mark as completed** when you finish. Your progress appears on the Learn page and **My dashboard**.
5. **Glossary**: 116 terms, filter by letter or search. **Search** (top menu) finds lessons, glossary terms and companies.

### 1.4 Companies and market data

- **Companies** lists every company that has stored price data, with sector filters and a search box. **Sample** badges mark fictional companies. Real NEPSE companies appear automatically once an administrator has loaded their historical prices; until then they are not shown anywhere on the public site.
- A company page shows the price chart (choose 1M, 3M, 6M, 1Y, 2Y or All), statistics, a daily price table and financial figures.
- The yellow/blue notice on each page states the **dataset source, the dates covered and when it was updated**. "Latest price" means the last day in the dataset.
- **Compare Companies** puts 2 to 4 companies on one chart, rebased to 100 so their performance can be compared fairly.

### 1.5 Analysis

- **Technical Analysis**: choose a company and range. The price chart shows SMA, EMA and Bollinger Bands; separate charts show RSI and MACD. You can change each indicator's period. Each indicator has a short explanation of how to read it. Indicators describe the past — they do not predict prices.
- **Fundamental Analysis**: choose a company to see EPS, P/E, ROE, ROA, book value per share, P/B, dividend yield and payout ratio with the formula used, a comparison with the sector, and notes. A value shows *"not available"* when the figures needed are missing.

### 1.6 Virtual trading

1. Open **Virtual Trading** and choose a company.
2. Choose **Buy** or **Sell** and enter the number of shares. The page shows the price used (last stored day), **estimated brokerage, SEBON fee, DP charge and capital gains tax**, and your cash after the order.
3. Click the buy/sell button and **confirm** in the dialog. The order is checked by the server: you cannot spend more cash than you have or sell more shares than you own.
4. **Recent virtual trades** and **View history** (the Transactions page) list every order with fees and profit/loss.

Fee assumptions (shown on the page): brokerage 0.36 %–0.24 % by amount (minimum NPR 10), SEBON fee 0.015 %, DP charge NPR 25 per sell, capital gains tax 7.5 % (held 365 days or less) or 5 % (longer).

### 1.7 Portfolio, watchlist and journal

- **Virtual portfolio**: total value, cash, unrealized and realized profit/loss, holdings with average cost, **Allocation by sector** and **Portfolio value over time** charts. Each chart has a table view. **Reset portfolio** (type `RESET` to confirm) starts again with fresh virtual cash. It permanently removes your holdings, transaction history and value chart (journal entries are kept).
- **Watchlist**: follow companies (the **Add to watchlist** button on a company page). It shows the change since you added each one.
- **Trading journal**: write why you made a trade, what you observed and what you learned. An entry can be linked to a company or to one of your transactions.

### 1.8 Calculators

Four calculators: **Brokerage and transaction cost estimator**, **Profit and loss calculator** (including the break-even sell price), **Investment amount calculator** (how many shares you can buy) and **Percentage return calculator** (total, annualised and real return). They use the same fee rules as virtual trading.

### 1.9 Your account

**Profile settings** lets you change your name, phone and password. After a password change you are logged out on other devices.

---

## Part 2 — For administrators

Administrators see **Admin panel** in the account menu. Every admin action is recorded in the activity log.

### 2.1 Dashboard
Totals for users, learning, market data, virtual trading and community activity, plus the most recent activity.

### 2.2 Users
Search by name or email and filter by role or status. **Deactivate** blocks the account immediately (even if the user is logged in); **Make admin / Make user** changes the role. You cannot change your own account, and the last active administrator cannot be removed.

### 2.3 Lessons
- **New category / Edit category**: title, web address (slug), description, level, order, colour and visibility. A category can be deleted only when it has no lessons.
- **New lesson / Edit**: opens the lesson editor.
  - *Lesson details*: category, title, slug, summary, reading time, order and **Published**.
  - *Content blocks*: add Heading, Paragraph, Bullet list, Numbered steps, Table, Example, Tip, Warning or Formula blocks and move them with ↑ ↓. Lists take one item per line; tables use `|` between cells; `**text**` makes bold text.
  - *Important terminology*, *Key takeaways* (one per line) and up to 6 *Related lessons*.
  - The **Preview** shows exactly how learners will see the lesson. Switch between **Editor**, **Both** and **Preview**.
  - **Save draft** keeps it hidden; **Save and publish** makes it visible. Problems are listed with the block number, e.g. "Block 2 (list): add at least one item".
- **Unpublish** hides a lesson without losing learners' progress. **Delete** removes it permanently together with its completion records.

### 2.4 Companies & data
- **Add real company**: NEPSE symbol (cannot change later), name, sector, description, website. Fictional *Sample* companies come only from the seed data and must keep "(Sample)" in their name.
- **Inactive** companies are hidden from users and cannot be traded. A company that users have traded cannot be deleted — mark it inactive instead.
- **Data** → *Historical prices* (real companies only):
  1. Choose a CSV file with columns `Date, Open, High, Low, Close (or LTP), Volume (or Qty)`, dates as `YYYY-MM-DD`, up to 1.9 MB.
  2. **Check file** — nothing is saved; you see how many rows are valid, new or already stored, and every problem row with its line number.
  3. Enter **where the data came from** (e.g. "NEPSE website, downloaded 2026-11-27") and click **Import**. Existing days are updated, new days added. The source is shown to users next to the prices.
- **Data** → *Financial figures*: **Add fiscal year** (e.g. `2081/82`) with net profit, total equity, total assets, shares outstanding, cash dividend % and bonus share %. Leave a figure empty if it is not available. Real companies need a source. Ratios update automatically.

### 2.5 Announcements
Write information, update or maintenance notices. Published announcements appear on the home page banner and the Announcements page; drafts are visible only to admins.

### 2.6 Activity log
Filter by action or search by user or details to see logins, failed logins, trades and every admin change (kept for 180 days).
