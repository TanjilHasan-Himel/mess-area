# messArea

Multi-tenant hostel and mess seat booking platform built with **Next.js (App Router)**, **Node.js + Express**, **PostgreSQL (Supabase)**, and **SSLCommerz Sandbox (BDT)**.

## Problem Statement
University students struggle to find verified mess/hostel seats near their campus with transparent pricing, while hostel managers handle seat availability and payments manually—often causing double bookings and payment mismatches. `messArea` solves this by providing verified area-based seat discovery for students, isolated tenant workspaces for hostel managers, and platform-wide verification and payment oversight for admins.

## Roles & Permissions
1. **Student (`student`)**
   - Register/login (Email/Mobile + Password or Google Sign-In) and complete student onboarding.
   - Discover nearby verified seats matched by city/area, plus server-side search, filter, sort, and pagination.
   - Book a seat with idempotency protection, pay online via SSLCommerz (BDT), view booking/payment history, cancel unpaid bookings, and print payment receipts.
2. **Hostel Manager (`manager`)**
   - Onboard their hostel/mess (pending admin verification).
   - Full CRUD on seats scoped strictly to their own `hostel_id` / `manager_id`.
   - Approve, reject, or mark bookings completed with real-time student notifications.
3. **Admin (`admin`)**
   - View platform stats and charts, manage user roles, block/unblock users, verify/reject hostels, and audit all SSLCommerz payments.

## Tech Stack
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Zod, Lucide Icons
- **Backend:** Node.js, Express, `pg` (PostgreSQL pool + transactions), Zod, `bcryptjs`, `jsonwebtoken`, `helmet`, `express-rate-limit`
- **Database:** PostgreSQL (Supabase)
- **Payment Gateway:** SSLCommerz Sandbox v4 (`gwprocess/v4/api.php` + server-side `validationserverAPI.php`)

## Live Links & Repository
- **GitHub Repository:** https://github.com/TanjilHasan-Himel/mess-area
- **Live Client:** _Add Vercel URL after deployment_
- **Live Server:** _Add Render URL after deployment_

## Demo Test Accounts
All seeded accounts use password: `Password123!`
- **Admin:** `admin@messarea.com`
- **Hostel Manager:** `manager@messarea.com` (and `manager2@messarea.com`)
- **Student:** `student@messarea.com` (and `student2@messarea.com`)

## Token Storage Decision (Where & Why)
We store the signed JWT inside an **`httpOnly`, `SameSite=Lax` cookie (`access_token`)** issued by Express, paired with Next.js `rewrites()` proxying `/api/*` to the Express backend so the cookie remains first-party across domains.
- **Why:** `httpOnly` cookies cannot be read by client-side JavaScript, protecting against XSS token theft, while `Authorization: Bearer <token>` is also accepted by `verifyJWT` as a clean fallback for API clients. Every private API call also checks the database `is_blocked` flag so admin bans take effect immediately.

## Key Design Decisions (Multi-Tenancy & Concurrency)
1. **Shared-Schema Multi-Tenancy with JWT-Derived Ownership:** Every `seats`, `bookings`, and `payments` record stores `hostel_id` and `manager_id`. Manager endpoints always filter by `req.user.id` from the verified JWT—never from request parameters—preventing IDOR across hostels.
2. **Two-Stage Double-Booking & Idempotency Protection:**
   - **Booking creation:** Uses a PostgreSQL transaction with `SELECT ... FOR UPDATE` on the seat row, checks for active holds (`hold_expires_at > NOW()`, 10-minute checkout hold), and supports `idempotency_key` so retries never create duplicate rows. If two students click "Book" simultaneously, the first acquires the row lock and hold while the second gets a clear `409 Conflict` prompt.
   - **Payment confirmation:** Enforces a partial unique index `uq_active_seat_booking ON bookings(seat_id) WHERE status IN ('paid', 'approved')`. Both `success_url` and `ipn_url` run the same idempotent `verifyAndConfirmPayment` after calling SSLCommerz Validation API (`val_id`, `tran_id`, `BDT` amount match). If a race ever reaches payment after hold expiry, first-verified-payment wins and the second payment is flagged `refund_pending`.

## Local Setup
1. Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env.local`.
2. Install dependencies and run schema + seed:
   ```bash
   cd server && npm install && npm run db:push && npm run db:seed
   npm run dev
   ```
3. Start the Next.js frontend:
   ```bash
   cd client && npm install && npm run dev
   ```
