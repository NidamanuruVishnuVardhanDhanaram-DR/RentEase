# RentEase Frontend (React 18 + Vite)

Standalone React web application for the RentEase Furniture & Appliance Rental Platform.

## Run Locally
1. Ensure `rentease-backend` is running on `http://localhost:4000` (or set `VITE_API_URL` in `.env`).
2. Start the frontend:
```bash
npm install
npm run dev      # http://localhost:5174 (proxies /api to http://localhost:4000)
npm run build    # outputs production bundle to dist/
npm run preview
```

## Demo Accounts (Password: `demo1234`)
- **Customer**: `ananya@rentease.demo`
- **Admin**: `admin@rentease.demo`
