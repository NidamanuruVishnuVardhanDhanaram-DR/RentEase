# RentEase — Furniture & Appliance Rental Platform

Full-stack responsive web application for renting furniture, appliances, ACs, and water purifiers on flexible 3–24 month plans with city-scoped storefronts, Digital KYC, RentCare Damage Shield, free relocation support, 48-hour maintenance SLA, and an Admin Operations Console.

Both the frontend and backend live in separate directories inside this main `RentEase/` folder:

- [`frontend/`](frontend/README.md) — React 18 + React Router v6 + Vite 5 web app (port `5174`)
- [`backend/`](backend/README.md) — Node.js + Express REST API (port `4000`)

---

## Prerequisites & Required Installations

- **Node.js `v18+`** (tested on `v25.1.0`) and **npm `v9+`** (tested on `11.6.2`)
- **Database**: None required — uses zero-config JSON persistence (`backend/db.json` locally, `/tmp/rentease-db.json` + in-memory fallback on Vercel) auto-seeded from `backend/seed.js`
- **No paid API keys required** (external location lookups use public **India Post PIN/Post Office API** via backend and **OpenStreetMap Nominatim** for GPS/geocoding)

### Packages Installed

| App | Dependencies (`package.json`) |
|---|---|
| `frontend/` | `react`, `react-dom`, `react-router-dom`, `vite`, `@vitejs/plugin-react` |
| `backend/` | `express`, `cors` |

---

## Run Locally

### 1. Start the Backend API (`http://localhost:4000`)
```bash
cd backend
npm install
npm run dev
```

### 2. Start the Frontend App (`http://localhost:5174`)
```bash
cd frontend
npm install
npm run dev
```

Vite automatically proxies `/api/*` requests to `http://localhost:4000`.

---

## Vercel Deployment Architecture

Configured in [`vercel.json`](vercel.json) as Vercel Services:
- `frontend` service (`root: "frontend"`, `framework: "vite"`) handles `/(.*)` SPA routes.
- `backend` service (`root: "backend"`, `entrypoint: "index.js"`) handles `/api/(.*)` endpoints.

---

## Demo Accounts (Password: `demo1234`)

- **Customer**: `ananya@rentease.demo`
- **Admin**: `admin@rentease.demo`
