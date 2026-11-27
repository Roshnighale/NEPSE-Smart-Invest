# NEPSE Smart Invest

**An Integrated Investor Learning, Market Analysis, and Virtual Trading Platform**
BIT Final-Year Project · MERN Stack (MongoDB, Express.js, React.js, Node.js)

> Educational platform only. Uses stored historical datasets, not live NEPSE data. Virtual trading uses simulated money. Not financial advice.

---

## Project structure

```
nepse smart/
├── client/          React frontend (Vite)
│   ├── public/      favicon and static files
│   └── src/
│       ├── components/
│       │   ├── common/   Icon, BrandLogo, SearchBox, Feedback (Alert/Loader/EmptyState/Disclaimer), PageHeader
│       │   └── layout/   Navbar, TopicBar, Footer, MainLayout
│       ├── data/         learningCatalog.js, siteConfig.js
│       ├── pages/        home/, learn/, Search, About, Disclaimer, ComingSoon, NotFound
│       ├── routes/       AppRoutes.jsx, plannedPages.js
│       ├── styles/       variables.css, base.css, layout.css, components.css, pages.css
│       ├── utils/        format.js
│       ├── App.jsx
│       └── main.jsx
├── server/          Express backend (starts in Phase 3)
└── docs/            Planning and project documents
```

## Requirements

- Node.js 20 or newer (`node -v`)
- npm 10 or newer (`npm -v`)

## Run the frontend (Windows PowerShell)

```powershell
cd "C:\Users\roshn\OneDrive\Desktop\nepse smart\client"
npm install
npm run dev
```

Open http://localhost:5173 in your browser. Press `Ctrl + C` in the terminal to stop the server.

Other commands (run them inside `client`):

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server with live reload |
| `npm run build` | Builds the production version into `client/dist` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | Checks the code for mistakes |

## Development progress

| Phase | Module | Status |
|---|---|---|
| 1 | Inspection, architecture, planning ([docs/PHASE1_PLAN.md](docs/PHASE1_PLAN.md)) | ✅ Done |
| 2 | Frontend foundation, design system, navigation, home page | ✅ Done |
| 3 | Authentication and user roles | ⏳ Next |
| 4 | User dashboard | Planned |
| 5 | W3Schools-style learning module | Planned |
| 6 | Company explorer and historical datasets | Planned |
| 7 | Technical analysis | Planned |
| 8 | Fundamental analysis | Planned |
| 9 | Virtual trading engine | Planned |
| 10 | Portfolio, watchlist, trading journal | Planned |
| 11 | Calculators and admin panel | Planned |
| 12 | Testing, security review, deployment, documentation | Planned |

Pages that are not built yet show an honest **"Under development — planned for Phase N"** screen. The list lives in `client/src/routes/plannedPages.js`.
