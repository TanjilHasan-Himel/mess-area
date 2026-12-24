# messArea REST API Contract

Base path: `/api` (proxied from Next.js `/api/*` to Express `/api/*`).

## Auth
- `POST /api/auth/register` — Public. Body: `{ fullName, email, mobile, password, role: "student" | "manager" }`.
- `POST /api/auth/login` — Public. Body: `{ identifier (email or mobile), password }`.
- `POST /api/auth/google` — Public. Body: `{ credential, role? }`.
- `POST /api/auth/logout` — Public. Clears `access_token` cookie.
- `GET /api/auth/me` — `verifyJWT`. Returns user + onboarding/hostel status.

## Onboarding & Uploads
- `POST /api/onboarding/complete` — `verifyJWT`. Body: `{ fullName, mobile, role: "student" | "manager", profile }`. Finalizes Google/local onboarding, re-issues JWT, and notifies admins for new hostels.
- `POST /api/onboarding/student` — `verifyJWT`, `student`. Saves `student_profiles`.
- `POST /api/onboarding/manager` — `verifyJWT`, `manager`. Creates/updates `hostels`.
- `POST /api/uploads/image` — `verifyJWT`, `manager | admin`. Multipart `image` (JPG/PNG/WebP, max 5MB) uploaded to Supabase Storage `messarea-images` bucket.

## Hostels, Seats & Favorites
- `GET /api/hostels` — Public. Verified active hostels.
- `GET /api/hostels/mine` — `verifyJWT`, `manager`. Current manager's hostel.
- `PATCH /api/hostels/mine` — `verifyJWT`, `manager`. Update own hostel profile.
- `GET /api/seats` — Public. Server-side `search, city, area, gender, roomType, facility, minRent, maxRent, availableOnly, sort, page, limit`.
- `GET /api/seats/nearby` — `verifyJWT`, `student`. Matches student's `city` + `area`.
- `GET /api/seats/mine` — `verifyJWT`, `manager`. Lists seats for own `hostel_id`.
- `GET /api/seats/:id` — Public. Seat + hostel details + active hold timestamp.
- `POST /api/seats` — `verifyJWT`, `manager`. Create seat in own hostel.
- `PATCH /api/seats/:id` — `verifyJWT`, `manager`. Ownership check (`manager_id = req.user.id`).
- `DELETE /api/seats/:id` — `verifyJWT`, `manager`. Ownership check + rejects if active booking exists.
- `GET /api/favorites` — `verifyJWT`, `student`. Saved favorite seats & IDs.
- `POST /api/favorites/:seatId/toggle` — `verifyJWT`, `student`. Toggle seat favorite.

## Bookings & Student History
- `POST /api/bookings` — `verifyJWT`, `student`. Body: `{ seatId, moveInDate, studentNote?, idempotencyKey? }`. Uses `FOR UPDATE` + 10-min hold.
- `GET /api/bookings/mine` — `verifyJWT`, `student`. Student's booking + payment history.
- `GET /api/bookings/manager` — `verifyJWT`, `manager`. Incoming bookings with full student verification profile for own `hostel_id`.
- `GET /api/bookings/manager/report` — `verifyJWT`, `manager`. Query `month=YYYY-MM`. Downloads monthly CSV statement.
- `PATCH /api/bookings/:id/status` — `verifyJWT`, `manager | admin`. Transitions: `paid -> approved | rejected`, `approved -> completed` (records `move_out_date`).
- `PATCH /api/bookings/:id/cancel` — `verifyJWT`, `student`. Cancels own `pending` booking and releases hold.
- `DELETE /api/bookings/:id` — `verifyJWT`, `student`. Deletes own `pending` or `cancelled` booking record.
- `GET /api/student/history` — `verifyJWT`, `student`. Unified `notifications`, `payments`, `currentStay`, and `pastHostels`.

## Payments (SSLCommerz Sandbox)
- `POST /api/payments/checkout` — `verifyJWT`, `student`. Body: `{ bookingId }`. Initializes SSLCommerz session, returns `{ gatewayUrl, tranId }`.
- `GET /api/payments/receipt/:tranId` — `verifyJWT`. Returns printable receipt details.
- `POST /api/payments/ssl/success` — Public SSLCommerz callback. Verifies `val_id` with Validation API, updates DB, redirects `303` to `/payment/success`.
- `POST /api/payments/ssl/fail` — Public SSLCommerz callback.
- `POST /api/payments/ssl/cancel` — Public SSLCommerz callback.
- `POST /api/payments/ssl/ipn` — Public SSLCommerz IPN. Idempotent server-to-server verification.

## Admin, Stats & Notifications
- `GET /api/admin/users` — `verifyJWT`, `admin`.
- `PATCH /api/admin/users/:id` — `verifyJWT`, `admin`. Update `role` or `is_blocked`.
- `GET /api/admin/hostels` — `verifyJWT`, `admin`.
- `PATCH /api/admin/hostels/:id/verify` — `verifyJWT`, `admin`. Set `verified` or `rejected`.
- `GET /api/admin/payments` — `verifyJWT`, `admin`. All payments across tenants.
- `GET /api/stats/dashboard` — `verifyJWT`. Role-specific counts, totals, and chart series.
- `GET /api/notifications` — `verifyJWT`. Own notifications + unread count.
- `PATCH /api/notifications/:id/read` — `verifyJWT`.
- `PATCH /api/notifications/read-all` — `verifyJWT`.
