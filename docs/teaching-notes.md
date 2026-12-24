# Teaching Notes for Hiring Task 2 (Bangla + English Technical Terms)

## Video 1: Theoretical Explanation (8-12 mins)
**Topic:** Multi-Tenant RBAC, JWT Authentication, and Concurrency Control (Double-Booking Prevention)

1. **What it is:**
   - **JWT + RBAC:** Stateless signed token (`httpOnly` cookie) proves identity (`verifyJWT`), while `verifyRole` ensures `student`, `manager`, and `admin` stay inside their boundaries.
   - **Row-Level Multi-Tenancy:** One shared Postgres database where each hostel manager only owns rows matching their `hostel_id` / `manager_id` from the JWT.
   - **Double-Booking & Idempotency:** Two students clicking "Book" at the exact same millisecond cannot both win the same seat.

2. **Real-Life Analogy:**
   - Think of a **multi-floor apartment building** (`messArea` database). Each floor (`hostel_id`) belongs to a landlord (`manager`). A visitor keycard (`JWT`) tells security who you are, and floor access (`verifyRole` + `manager_id` check) stops Landlord A from unlocking Landlord B's rooms.
   - For double booking: Imagine **one last train ticket counter**. When Student A reaches the counter, the clerk puts a **10-minute hold slip** (`SELECT ... FOR UPDATE` + `hold_expires_at`) while Student A pays. If Student B walks up, they see it's temporarily held. Even if both somehow reach payment, the register stamps the first confirmed receipt (`uq_active_seat_booking`) and refunds the second.

3. **Why it matters in real-world apps:**
   - Stops IDOR attacks (changing an ID in Postman to edit another hostel's seats).
   - Stops fake client-side payment tampering (always verify `val_id` and `amount` server-side with SSLCommerz).

## Video 2: Hands-on Code Walkthrough (8-12 mins)
Walk through in order:
1. `server/src/middlewares/verifyJWT.js` & `verifyRole.js` (checking `is_blocked` live in DB).
2. `server/src/controllers/seat.controller.js` (`WHERE id = $1 AND manager_id = $2` ownership rule).
3. `server/src/controllers/booking.controller.js` (`withTransaction` + `FOR UPDATE` + `hold_expires_at` + `idempotency_key`).
4. `server/src/controllers/payment.controller.js` (`validateSSLCommerz`, amount check, and catching Postgres `23505` conflict).
5. **Common beginner mistakes:**
   - Trusting `req.body.managerId` or `req.body.amount` from the client.
   - Redirecting directly to a Next.js page from SSLCommerz `success_url` (causes 405 on POST) instead of verifying on Express first.
   - Checking availability with a normal `SELECT` without `FOR UPDATE`, leaving a race-condition gap.
