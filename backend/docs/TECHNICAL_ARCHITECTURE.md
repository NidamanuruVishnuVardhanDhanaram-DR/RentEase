# Technical & API Architecture — RentEase v2

## 1. Stack Overview
- **Frontend (`client/`)**: React 18, React Router 6, Vite 5 (dev port `5174`, proxies `/api` to `http://localhost:4000`).
- **Backend (`server/`)**: Node.js + Express 4 REST API (`http://localhost:4000`) with `crypto.scryptSync` password hashing, HMAC-SHA256 bearer tokens, and atomic persistent JSON storage (`server/db.json`).
- **Production Serving**: Express serves `client/dist/` directly when built (`npm run build && npm start`).

## 2. REST API Reference
| Method & Path | Auth | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | Health check |
| `GET /api/bootstrap` | Optional | Initial catalog, bundles, cities, active user |
| `POST /api/auth/register` | Public | Register customer account + return token |
| `POST /api/auth/login` | Public | Authenticate user + return token |
| `GET /api/auth/me` | Bearer | Current user profile |
| `GET /api/products` | Public | List/filter products and bundles |
| `POST /api/products` | Admin | Create SKU |
| `PATCH /api/products/:id` | Admin | Update SKU pricing, tenures, or stock |
| `DELETE /api/products/:id` | Admin | Delete SKU |
| `GET /api/orders` | Bearer | List user orders (or all orders for Admin) |
| `POST /api/orders` | Bearer | Reserve stock & create rental order |
| `PATCH /api/orders/:id/extend` | Bearer | Extend rental tenure (+3 mo) |
| `PATCH /api/orders/:id/relocate` | Bearer | Schedule relocation address & date |
| `PATCH /api/orders/:id/delivery` | Admin | Advance delivery schedule status |
| `GET /api/returns` | Bearer | List returns |
| `POST /api/returns` | Bearer | Schedule return pickup |
| `PATCH /api/returns/:id/inspect` | Admin | Inspect return, settle deposit, restore stock |
| `GET /api/maintenance` | Bearer | List tickets |
| `POST /api/maintenance` | Bearer | Create 48h SLA ticket |
| `PATCH /api/maintenance/:id` | Admin | Assign vendor or advance status |
| `GET /api/users` | Admin | List registered users |
| `PATCH /api/users/:id/status` | Admin | Toggle Active / Paused |
| `GET /api/vendors`, `POST`, `PATCH` | Admin | Manage service partners |
| `GET /api/areas`, `POST`, `DELETE` | Public/Admin | Manage service cities |
| `GET /api/analytics` | Admin | Compute live KPIs, category share, trend |
| `GET /api/analytics/export` | Admin | Export `utilization`, `claims`, `mrr`, `vendors` as CSV/JSON |
| `POST /api/admin/reset` | Admin | Reset `server/db.json` to seed state |

## 3. Demo Credentials
- **Customer**: `ananya@rentease.demo` / `demo1234`
- **Admin**: `admin@rentease.demo` / `demo1234`
