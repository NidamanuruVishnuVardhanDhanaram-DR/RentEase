# Product Requirements Document (PRD) — RentEase v2 (Full-Stack Edition)

## 1. Context & Problem Statement
Students and working professionals frequently relocate for education or employment and prefer renting furniture and appliances rather than purchasing them outright.

**Key renter challenges:**
- High upfront cost of purchasing furniture and appliances
- Difficulty transporting bulky items during relocation
- Lack of flexible rental plans
- Limited transparent local rental options
- Poor maintenance and delayed support services

## 2. Objectives
- **Primary**: Provide affordable monthly rental options, flexible 3/6/12-month tenures, simplified discovery & checkout, and urban convenience with 48h maintenance SLA.
- **Secondary**: Reduce unnecessary purchases, promote circular/sustainable consumption, enable easy relocation support, and build a scalable multi-city rental & vendor ecosystem.

## 3. Scope
- **In-Scope**: Responsive web platform (React + Vite), Node.js/Express REST API, persistent JSON database (`server/db.json`), furniture & appliance catalog, lifestyle bundles, delivery/relocation/return scheduling, and Admin/Vendor operations console.
- **Out of Scope**: Native mobile apps, cross-border rentals, AI dynamic pricing, second-hand peer-to-peer resale marketplace.

## 4. Functional Coverage
### Customer Features
- **Auth (`AuthModal.jsx`, `/api/auth/*`)**: Registration, Sign In with `scrypt` password hashing & signed HMAC tokens, plus quick demo switching.
- **Catalog & Bundles (`Home.jsx`, `Catalog.jsx`, `ProductPage.jsx`)**: Category/subcategory/city/tenure filters, lifestyle room bundles (`Student Studio Starter`, `WFH Pro Living`, `Smart Home Kitchen`, `Complete 1BHK Setup`), real-time stock tracking, tenure matrix (`3 / 6 / 12` mo with 10% savings on 12-mo).
- **Bag & Checkout (`CartDrawer.jsx`, `Checkout.jsx`)**: Slide-over rental bag, delivery date & time slot selection, payment readiness (`UPI AutoPay`, `Card Auto-pay`, `Pay on Delivery`), server-side stock validation & reservation.
- **Rentals & Support (`MyRentals.jsx`, `Support.jsx`)**: Active/History tabs, extend +3 months, request home relocation, schedule free return pickup, and submit per-product maintenance tickets (48h SLA).

### Admin & Vendor Features (`/admin`)
- **Dashboard**: 5 live KPIs (Active rentals, MRR, Utilization %, Retention %, Avg resolution SLA), H2 trend bar chart, category revenue share donut, and CSV/JSON downloadable reports.
- **Inventory & Pricing**: Add/edit/delete products, stock counts, cities, and tenures.
- **Orders & Delivery**: Advance delivery workflow (`Scheduled` → `Out for Delivery` → `Delivered`).
- **Maintenance**: Reassign service partners and advance ticket status (`Open` → `In Progress` → `Resolved`).
- **Returns, Damages & Claims**: Inspect scheduled returns, record damage notes & claims, deduct deposit or issue full refund, and restore stock.
- **Users, Vendors & Service Areas**: Toggle user active/paused status, add/edit vendors (`Name`, `Skill Type`, `Services Offered`, `Product List`, `Pricing`), and add/remove service cities.

## 5. KPIs Tracked
1. Active rentals count
2. Monthly Recurring Revenue (MRR)
3. Product utilization rate
4. Customer retention rate
5. Maintenance request resolution time (SLA)
