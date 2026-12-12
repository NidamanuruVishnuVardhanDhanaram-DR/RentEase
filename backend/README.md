# RentEase Backend (Node.js + Express REST API)

Standalone Node.js + Express REST API for the **RentEase — Furniture & Appliance Rental Platform**. Supports local development (`localhost:4000`) and serverless deployment on Vercel (`export default app` with `/tmp` persistence).

---

## 1. Prerequisites & Required Installations

| Requirement | Version / Details | Purpose |
|---|---|---|
| **Node.js** | `v18+` (tested on `v25.1.0`) | Provides ES Modules, built-in `fetch`, `AbortController`, `node:crypto`, `node --watch` |
| **npm** | `v9+` (tested on `11.6.2`) | Installs `express` and `cors` |
| **Database** | **None required** | Uses zero-config JSON persistence (`db.json` locally; `/tmp/rentease-db.json` + in-memory fallback on Vercel) auto-seeded from `seed.js` |

### Installed npm Dependencies (`backend/package.json`)

- `express` (`^4.21.2`) — REST API routing, JSON body parsing, HTTP responses
- `cors` (`^2.8.5`) — Cross-origin resource sharing (`CORS_ORIGIN`)

Install dependencies:
```bash
cd RentEase/backend
npm install
```

---

## 2. Environment Variables

Copy `.env.example` to `.env` if you need custom ports, CORS origins, or production secrets:

```env
PORT=4000
CORS_ORIGIN=http://localhost:5174
RENTEASE_AUTH_SECRET=change-this-in-production
```

| Variable | Default | Description |
|---|---|---|
| `PORT` | `4000` | Port used when running outside Vercel (`!process.env.VERCEL`) |
| `CORS_ORIGIN` | `*` | Allowed origin(s) comma-separated, or `*` to allow all |
| `RENTEASE_AUTH_SECRET` | `rentease-v2-dev-signing-key-2026` | Secret key used for HMAC-SHA256 bearer token signing |
| `VERCEL` | *(set by Vercel)* | Switches persistence to `os.tmpdir()/rentease-db.json` + memory fallback and skips `app.listen()` |

---

## 3. Running Locally

```bash
npm run dev      # Starts API with node --watch on http://localhost:4000
npm start        # Production start (node index.js)
```

---

## 4. Folder Structure

```text
backend/
├── index.js                     # Express application, auth middleware & REST endpoints
├── auth.js                      # scrypt password hashing + HMAC-SHA256 token signing/verification
├── db.js                        # Atomic JSON read/write + Vercel /tmp & in-memory fallback
├── seed.js                      # Seed cities, 8 hubs, 12 SKUs, 4 bundles, 6 users, orders, tickets, returns, vendors
├── db.json                      # Auto-generated runtime store (gitignored; recreated from seed.js)
├── package.json                 # Dependencies (express, cors) & scripts
├── .env.example                 # Environment variable template
└── docs/
    ├── PRD.md                   # Product Requirements Document
    └── TECHNICAL_ARCHITECTURE.md
```

---

## 5. Internal REST API Endpoints

### Health, Bootstrap & Location
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/` | Public | Service status summary |
| `GET` | `/api/health` | Public | Health check (`{ ok, service, time }`) |
| `GET` | `/api/bootstrap` | Optional | Returns `areas`, `stores`, `products`, `bundles`, and authenticated `user` |
| `GET` | `/api/resolve-location?q=...` | Public | Resolves Indian 6-digit PINs, town/post-office names, or addresses to `{ city, locality, state, district, pin }` |

### Authentication & Digital KYC
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Creates customer account (`scryptSync` password hash, title-cases custom `city`), returns `token` + `user` |
| `POST` | `/api/auth/login` | Public | Verifies credentials, returns 7-day HMAC bearer token + sanitized user |
| `GET` | `/api/auth/me` | User | Returns current signed-in user |
| `POST` | `/api/kyc` | User | Submits PAN + address proof and marks `kycStatus: "Verified"` |

### Catalog & Inventory
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/products` | Public | Filter by `cat`, `sub`, `city`, `q`, `tenure` |
| `GET` | `/api/products/:slug` | Public | Get product by `slug` or `id` |
| `POST` | `/api/products` | Admin | Create new rental product |
| `PATCH` | `/api/products/:id` | Admin | Update product pricing, deposit, stock, city, or tenures |
| `DELETE` | `/api/products/:id` | Admin | Remove product from inventory |

### Orders, Tenure & Relocations
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/orders` | User / Admin | User's orders (or all orders for Admin) |
| `POST` | `/api/orders` | User | Validates & decrements SKU stock, applies 12-mo (`-10%`) / 24-mo (`-15%`) pricing & RentCare Shield (`+₹99/mo`) |
| `PATCH` | `/api/orders/:id/swap` | Owner / Admin | Swaps an active SKU for an in-stock replacement and recalculates rent |
| `PATCH` | `/api/orders/:id/extend` | Owner / Admin | Extends rental tenure (`+months`) |
| `PATCH` | `/api/orders/:id/relocate` | Owner / Admin | Schedules free relocation to a new address & move date |
| `PATCH` | `/api/orders/:id/delivery` | Admin | Advances delivery status (`Scheduled` -> `Out for Delivery` -> `Delivered`) |

### Returns, Maintenance & Operations
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/returns` | User / Admin | Return pickup & inspection records |
| `POST` | `/api/returns` | Owner / Admin | Schedules free pickup return |
| `PATCH` | `/api/returns/:id/inspect` | Admin | Settles condition/damage claim, calculates deposit refund, and restores stock |
| `GET` | `/api/maintenance` | User / Admin | List 48h SLA service tickets |
| `POST` | `/api/maintenance` | User | Raise new ticket (auto-assigns city vendor) |
| `PATCH` | `/api/maintenance/:id` | Admin | Reassign vendor or advance ticket status (`Open` -> `In Progress` -> `Resolved`) |
| `GET` | `/api/users` | Admin | List registered users |
| `PATCH` | `/api/users/:id/status` | Admin | Toggle `Active` / `Paused` user status |
| `GET` / `POST` / `PATCH` | `/api/vendors` | Admin | Manage service & logistics partners |
| `GET` / `POST` / `DELETE` | `/api/areas` | Public (`GET`) / Admin | List, add, or remove service cities |
| `GET` | `/api/analytics` | Admin | Live MRR, active rentals, utilization %, retention %, SLA hours, category share & H2 trend |
| `GET` | `/api/analytics/export` | Admin | Download `utilization`, `claims`, `mrr`, or `vendors` report as `csv` or `json` |
| `POST` | `/api/admin/reset` | Admin | Reset storage back to `seed.js` initial dataset |

---

## 6. External APIs Used by the Backend (No API Key Required)

`GET /api/resolve-location` calls these public HTTP endpoints server-side (requiring outbound internet access on the host/serverless function):

1. **India Post Postal PIN Code API**:
   - `https://api.postalpincode.in/pincode/{pin}` (for 6-digit Indian PIN codes)
   - `https://api.postalpincode.in/postoffice/{name}` (for town/post-office searches such as `Ponnur`, `Indiranagar`, `Dwarka`)
2. **OpenStreetMap Nominatim Search API**:
   - `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=1&q={query}` (with `User-Agent: RentEaseApp/2.0`)
