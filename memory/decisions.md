# Technical Decisions Log

1. **SSLCommerz Sandbox (BDT) over Stripe:** Matches local Bangladesh hostel/mess pricing (`BDT`) and avoids extra gateway setup. Server verifies every payment via `validationserverAPI.php` before marking any booking `paid`.
2. **Shared Schema Multi-Tenancy:** Single Postgres database with `hostels` as tenant boundary (`hostel_id` + `manager_id` on `seats`, `bookings`, `payments`). Keeps cross-hostel search and admin stats fast while preventing IDOR via JWT-derived `manager_id`.
3. **httpOnly Cookie + `/api` Rewrite Proxy:** Next.js proxies `/api/*` to Express so the `access_token` cookie stays first-party in production (Vercel + Render), while still supporting `Authorization: Bearer` headers.
4. **Two-Stage Double-Booking Protection:**
   - Booking hold (`FOR UPDATE` + 10-minute `hold_expires_at`) stops simultaneous checkout collisions cleanly with `409 Conflict`.
   - Partial unique index `uq_active_seat_booking` on `bookings(seat_id) WHERE status IN ('paid', 'approved')` guarantees first-verified-payment wins even if holds expire.
5. **External Image URLs + Local Fallback:** Hostels/seats store validated `https://` or `/images/*` URLs with `onError` fallback to `/images/sample-room.jpg`.
