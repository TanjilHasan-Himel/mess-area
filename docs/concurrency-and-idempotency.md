# Concurrency, Double-Booking Prevention, and Idempotency

This document explains how `messArea` handles concurrent booking requests, payment callbacks, and retries without double-booking a seat or charging twice.

## 1. What Happens When Two Students Book the Same Seat Simultaneously?

Suppose Student A and Student B click **Book & Pay** on Seat `A-1` at the exact same moment.

### Stage 1: Row-Level Lock + Checkout Hold (`POST /api/bookings`)
1. Both requests enter a PostgreSQL transaction (`BEGIN`).
2. Both run:
   ```sql
   SELECT id, hostel_id, manager_id, monthly_rent, advance_deposit, status
   FROM seats
   WHERE id = $1
   FOR UPDATE;
   ```
3. PostgreSQL serializes `FOR UPDATE` locks:
   - **Student A** acquires the lock first, sees `seat.status = 'available'` and no active `paid`/`approved` booking or unexpired `pending` hold (`hold_expires_at > NOW()`).
   - The server inserts Student A's `bookings` row with `status = 'pending'`, `payment_status = 'unpaid'`, and `hold_expires_at = NOW() + INTERVAL '10 minutes'`, then commits.
   - **Student B** acquires the lock right after Student A commits. The server checks for active holds and sees Student A's unexpired `pending` hold (`hold_expires_at > NOW()`).
   - **Result for Student B:** HTTP `409 Conflict` with a clear message:
     > "This seat is currently held in checkout by another student. Please try again in a few minutes or pick another seat."
   - In the UI, Student B sees a crisp amber conflict banner with a button to browse other available seats in the same hostel/area.

### Stage 2: First-Verified-Payment Wins (`uq_active_seat_booking`)
What if Student A's 10-minute hold expires, Student B creates a new booking, and somehow both complete payment on SSLCommerz around the same time?
1. The database enforces a partial unique index:
   ```sql
   CREATE UNIQUE INDEX uq_active_seat_booking
     ON bookings (seat_id)
     WHERE status IN ('paid', 'approved');
   ```
2. During `verifyAndConfirmPayment(tranId, valId)`:
   - The server validates the transaction directly with SSLCommerz Validation API (`val_id`, `tran_id`, `currency = 'BDT'`, and exact `amount`).
   - Inside a transaction, it locks the `payments` row (`FOR UPDATE`), then attempts to update the booking to `status = 'paid'`.
   - The **first student whose payment is verified** succeeds, sets `seats.status = 'reserved'`, and notifies the manager.
   - The **second student's** update violates `uq_active_seat_booking` (PostgreSQL error `23505`).
   - The server catches `23505`, marks the second payment as `refund_pending`, marks the second booking as `cancelled` with `manager_note = 'Seat booked by another student during checkout (refund pending)'`, notifies Admin & Student, and redirects to `/payment/success?status=conflict`.
   - The UI clearly shows **Booking Conflict — Refund Pending** with the `tran_id` so the student is never left confused.

## 2. Idempotency Guarantees
- **Booking Creation Idempotency:** Clients send an `idempotencyKey` (UUID generated per checkout attempt). `bookings` has `UNIQUE (student_id, idempotency_key) WHERE idempotency_key IS NOT NULL`. Double-clicking or retrying returns the existing pending booking instead of creating duplicates.
- **Payment Checkout Idempotency:** `POST /api/payments/checkout` checks if an `initiated` payment session was already created recently for the same booking or `idempotency_key`; if not expired, or when creating a fresh `tran_id`, it prevents checkout if `payment_status === 'paid'`.
- **Gateway Verification & IPN Idempotency:** Both `/api/payments/ssl/success` (browser POST redirect) and `/api/payments/ssl/ipn` (server-to-server webhook) call the exact same `verifyAndConfirmPayment`. Locking the `payments` row with `FOR UPDATE` guarantees that if `status === 'verified'`, the second call exits cleanly with `alreadyVerified: true` and never double-updates seats or sends duplicate notifications.
