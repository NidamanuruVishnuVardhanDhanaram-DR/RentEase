# RentEase Backend (Express REST API)

Standalone Node.js + Express REST API for the RentEase Furniture & Appliance Rental Platform.

## Run Locally
```bash
npm install
npm run dev      # starts API with file watching on http://localhost:4000
npm start        # production start
```

## Key Features
- `crypto.scryptSync` password hashing & HMAC-SHA256 bearer token auth (`auth.js`)
- Atomic persistent JSON storage (`db.json` auto-seeded from `seed.js`)
- Server-side stock validation & reservation on order placement, stock restoration on return inspection
- Role-protected Admin & Vendor endpoints, KPI analytics, and CSV/JSON report export

See [docs/TECHNICAL_ARCHITECTURE.md](docs/TECHNICAL_ARCHITECTURE.md) for the full endpoint reference.
