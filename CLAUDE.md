# NEPSE Smart Invest — notes for Claude Code

Read `docs/AI_HANDOVER_GUIDE.md` first: it explains the project, current status, how to run it, the project rules and common problems.

Essentials:
- BIT final-year MERN project: learning + market analysis + **virtual** trading for NEPSE. Educational only — no real money, no live prices, no AI prediction.
- The user is a beginner on Windows: give PowerShell commands one per code block, explain step by step, inspect files before changing them, and never rewrite working code without saying why.
- Run locally: `cd server; npm run dev:memory` (not `npm run dev`, which needs Atlas) and `cd client; npm run dev` → http://localhost:5173.
- Checks after any change: `cd server; npm test` (node:test + Supertest, not Jest) and `cd client; npm run lint; npm run build`.
- Rules: plain CSS (no Tailwind); server uses CommonJS; trades only through `server/src/services/tradingService.js` (MongoDB transaction); fee rates only in `server/src/config/tradingConfig.js`; every number keeps its dataset source; sample data stays labelled; companies without prices stay hidden; seeds are insert-only.
- Never commit, print or ask for the contents of `server/.env` or `client/.env`.
