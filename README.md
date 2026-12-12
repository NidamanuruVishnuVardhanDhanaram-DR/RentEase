# RentEase — Furniture & Appliance Rental Platform

Both the frontend and backend live in separate subdirectories inside this main `RentEase/` folder:

- `frontend/` — Standalone React 18 + Vite web application ([frontend/README.md](frontend/README.md))
- `backend/` — Standalone Node.js + Express REST API ([backend/README.md](backend/README.md))

## Run Locally

Start the backend API (`http://localhost:4000`):
```bash
cd backend
npm install
npm run dev
```

Start the frontend app (`http://localhost:5174`, proxies `/api` to `http://localhost:4000`):
```bash
cd frontend
npm install
npm run dev
```
