# messArea Architecture

messArea is a multi-tenant hostel and mess seat booking platform with three roles: `student`, `manager`, and `admin`.

## Stack
- Frontend: Next.js App Router, Tailwind CSS, Zod (`client/`)
- Backend: Node.js, Express, `pg`, Zod, `bcryptjs`, `jsonwebtoken` (`server/`)
- Database: PostgreSQL (Supabase Postgres)
- Payment: SSLCommerz Sandbox v4 (`gwprocess/v4/api.php` + `validationserverAPI.php`)

## Multi-Tenancy Model
Shared database schema with strict row-level tenant scoping:
- `hostels` is the tenant table (`1 manager = 1 hostel` in MVP).
- Every `seats`, `bookings`, and `payments` record carries `hostel_id` and `manager_id`.
- Manager endpoints derive `manager_id` exclusively from the verified JWT (`req.user.id`), never from request bodies or query parameters, preventing IDOR.
- Public discovery (`/api/seats` and `/api/seats/:id`) only exposes seats belonging to hostels where `verification_status = 'verified'` and `is_active = TRUE`.

## Authentication & JWT Storage
- Passwords hashed with `bcryptjs` (salt rounds 10).
- Google Sign-In verifies Google ID tokens server-side with `google-auth-library`.
- Server issues a signed JWT stored in an `httpOnly`, `SameSite=Lax` cookie (`access_token`).
- `Authorization: Bearer <token>` is also accepted as a fallback for API testing.
- Next.js proxies `/api/*` to the Express backend via `next.config.mjs` `rewrites()`, keeping cookies first-party across Vercel and Render.
- `verifyJWT` queries `users` on each request to enforce live `role` and `is_blocked` checks immediately.
