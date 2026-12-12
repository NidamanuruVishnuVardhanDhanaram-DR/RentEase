# RentEase Frontend (React 18 + Vite)

Standalone React 18 single-page application for the **RentEase — Furniture & Appliance Rental Platform**. Provides multi-city storefronts (`/delhi`, `/mumbai`, `/bengaluru`, `/pune`, or any custom Indian city/PIN), BHK savings calculator, modular bundle customizer, catalog filters, tenure-based pricing, Digital KYC, checkout with RentCare Shield, active rental management (extend, swap, relocate, return), 48h maintenance support, and the Admin Console.

---

## 1. Prerequisites & Required Installations

| Requirement | Version / Details | Purpose |
|---|---|---|
| **Node.js** | `v18+` (tested on `v25.1.0`) | Runs Vite dev server and production build |
| **npm** | `v9+` (tested on `11.6.2`) | Package installation and scripts |
| **Running Backend** | `rentease-backend` on port `4000` | Required for `/api/*` endpoints (unless `VITE_API_URL` points elsewhere) |

### Installed npm Dependencies (`frontend/package.json`)

**Runtime Dependencies:**
- `react` (`^18.3.1`) — UI component framework
- `react-dom` (`^18.3.1`) — DOM rendering
- `react-router-dom` (`^6.28.0`) — Client-side routing (`/`, `/delhi`, `/catalog`, `/product/:slug`, `/checkout`, `/rentals`, `/support`, `/admin`)

**Development Dependencies:**
- `vite` (`^5.4.11`) — Fast dev server (`localhost:5174`), HMR, `/api` proxy, and production bundler
- `@vitejs/plugin-react` (`^4.3.4`) — React Fast Refresh and JSX transform

Install dependencies:
```bash
cd RentEase/frontend
npm install
```

---

## 2. Environment Configuration

Copy `.env.example` to `.env` only if pointing to a separate remote backend URL:

```env
# Leave empty in local dev to use Vite's /api proxy to http://localhost:4000.
# Set to your deployed backend origin in production (e.g. https://api.rentease.example).
VITE_API_URL=
```

When `VITE_API_URL` is empty:
- **Local dev**: `vite.config.js` proxies `/api/*` requests to `http://localhost:4000`.
- **Vercel monorepo (`RentEase/vercel.json`)**: `/api/(.*)` routes directly to the `backend` Express service on the same origin.

---

## 3. Running & Building

```bash
npm run dev      # Start dev server on http://localhost:5174
npm run build    # Build production bundle into dist/
npm run preview  # Preview the production build locally
```

---

## 4. Folder Structure

```text
frontend/
├── index.html                   # HTML shell & SVG favicon
├── package.json                 # Dependencies & npm scripts
├── vite.config.js               # Port 5174 & /api -> :4000 proxy config
├── vercel.json                  # Standalone frontend SPA rewrite rules
├── .env.example                 # Optional VITE_API_URL template
├── docs/
│   ├── PRD.md                   # Product Requirements Document
│   └── TECHNICAL_ARCHITECTURE.md
├── public/
│   ├── _redirects               # Netlify SPA fallback rule
│   └── images/                  # 12 product/hero JPG assets
└── src/
    ├── main.jsx                 # BrowserRouter entry
    ├── App.jsx                  # Shell, Header, LocalityModal, CityRoute, Footer, Routes
    ├── store.jsx                # React Context store, cart/wishlist/location localStorage, SVG imgFallback
    ├── api.js                   # Fetch wrapper with Bearer token auth & VITE_API_URL
    ├── styles.css               # Teal & Slate responsive CSS design system
    ├── components/
    │   ├── AuthModal.jsx        # Sign In, Create Account (free-text city input), Digital KYC
    │   ├── CartDrawer.jsx       # Slide-over rental bag with quantity & 12-mo tenure toggle
    │   └── Toast.jsx            # Toast notification provider
    └── pages/
        ├── Home.jsx             # City hero, BHK savings calculator, customizable bundles, trending items, hubs
        ├── Catalog.jsx          # Filters (category, subcategory, city, budget, tenure, stock, saved, search, sort)
        ├── ProductPage.jsx      # Tenure pricing (3/6/12/24 mo), deposit summary, specs, related SKUs
        ├── Checkout.jsx         # Bag summary, RentCare Shield (+₹99/mo), delivery slot & payment checkout
        ├── MyRentals.jsx        # Active rentals & history, +3 mo extend, item swap, free relocation, return
        ├── Support.jsx          # 48h SLA maintenance ticket creation & status table
        └── Admin.jsx            # KPIs, charts, inventory/vendor CRUD, delivery & ticket workflow, CSV/JSON export
```

---

## 5. Key Features & Routes

- **`/` & `/:citySlug` (e.g. `/delhi`, `/mumbai`, `/bengaluru`, `/pune`)**: City-scoped storefront with dynamic hero banners, BHK monthly savings calculator (`1 BHK`, `2 BHK`, `Studio`), modular packages (`Rent Pack` & `Customize` item swapper), trending catalog, neighbourhood hubs, and Buy vs EMI vs RentEase comparison.
- **Location Picker (`LocalityModal`)**:
  - **GPS Detection (`navigator.geolocation`)** + Nominatim reverse geocoding.
  - **PIN Code & Area Search**: Calls backend `GET /api/resolve-location?q=...` (supporting any Indian 6-digit PIN code or town/neighbourhood, e.g. `110017`, `560038`, `522329`, `Ponnur`, `Connaught Place`) with Nominatim & local keyword fallbacks.
- **Authentication & Digital KYC (`AuthModal`)**:
  - Free-text **City** field on **Create Account** (`#v2-rcity`) so customers can enter any city/town name.
  - 1-minute Digital KYC submission (PAN + Address Proof).
- **`/catalog` & `/product/:slug`**: Live inventory filtering (`In Stock`, `♥ Saved` wishlist, budget tiers, 3/6/12/24-month tenures where 12-mo saves 10% and 24-mo saves 15%).
- **`/checkout`, `/rentals`, `/support`, `/admin`**: End-to-end rental lifecycle backed by Express APIs.

---

## 6. Backend & External APIs Consumed

| API | Usage in Frontend | Key / Auth Required? |
|---|---|---|
| **RentEase Backend (`/api/*`)** | Bootstrap catalog/stores/bundles, auth/KYC, orders, swaps, relocations, maintenance, returns, admin CRUD & analytics | JWT-style `Bearer` token for protected endpoints |
| **Backend Location API (`GET /api/resolve-location?q=...`)** | Resolves Indian PIN codes, post offices, towns, and street addresses server-side without CORS issues | None |
| **OpenStreetMap Nominatim (`nominatim.openstreetmap.org`)** | Browser GPS reverse geocoding (`/reverse`) & client-side search fallback (`/search`) | None (requires browser internet access; may prompt for GPS permission) |

---

## 7. Demo Accounts (Password: `demo1234`)

- **Customer**: `ananya@rentease.demo`
- **Admin**: `admin@rentease.demo`
