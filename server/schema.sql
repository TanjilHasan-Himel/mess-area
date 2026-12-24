-- messArea PostgreSQL Schema
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. USERS
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  mobile VARCHAR(20) UNIQUE,
  password_hash TEXT,
  auth_provider VARCHAR(20) NOT NULL DEFAULT 'local'
    CHECK (auth_provider IN ('local', 'google')),
  google_id VARCHAR(120) UNIQUE,
  role VARCHAR(20) NOT NULL DEFAULT 'student'
    CHECK (role IN ('student', 'manager', 'admin')),
  is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_lower ON users (LOWER(email));

-- 2. STUDENT PROFILES
CREATE TABLE IF NOT EXISTS student_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  institution VARCHAR(160) NOT NULL,
  city VARCHAR(80) NOT NULL,
  area VARCHAR(100) NOT NULL,
  present_address TEXT NOT NULL,
  permanent_address TEXT NOT NULL,
  father_name VARCHAR(120) NOT NULL,
  mother_name VARCHAR(120) NOT NULL,
  guardian_mobile VARCHAR(20) NOT NULL,
  gender VARCHAR(20) NOT NULL CHECK (gender IN ('male', 'female', 'other')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. HOSTELS (Tenant table: 1 manager = 1 hostel)
CREATE TABLE IF NOT EXISTS hostels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manager_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
  name VARCHAR(160) NOT NULL,
  description TEXT,
  image_url TEXT NOT NULL,
  city VARCHAR(80) NOT NULL,
  area VARCHAR(100) NOT NULL,
  address TEXT NOT NULL,
  contact_mobile VARCHAR(20) NOT NULL,
  contact_email VARCHAR(160) NOT NULL,
  gender_type VARCHAR(20) NOT NULL CHECK (gender_type IN ('male', 'female', 'coed')),
  total_rooms INTEGER NOT NULL CHECK (total_rooms > 0),
  mess_size INTEGER NOT NULL CHECK (mess_size > 0),
  facilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  verification_status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. SEATS (Tenant-scoped)
CREATE TABLE IF NOT EXISTS seats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hostel_id UUID NOT NULL REFERENCES hostels(id) ON DELETE CASCADE,
  manager_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  room_no VARCHAR(30) NOT NULL,
  seat_label VARCHAR(50) NOT NULL,
  room_type VARCHAR(30) NOT NULL
    CHECK (room_type IN ('single', 'shared_2', 'shared_3', 'shared_4', 'dorm')),
  monthly_rent NUMERIC(10, 2) NOT NULL CHECK (monthly_rent > 0),
  advance_deposit NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (advance_deposit >= 0),
  image_url TEXT,
  amenities JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(20) NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'reserved', 'occupied', 'maintenance')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (hostel_id, room_no, seat_label)
);

-- 5. BOOKINGS (Row lock + hold window + partial unique index + idempotency key)
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  hostel_id UUID NOT NULL REFERENCES hostels(id) ON DELETE RESTRICT,
  seat_id UUID NOT NULL REFERENCES seats(id) ON DELETE RESTRICT,
  manager_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  move_in_date DATE NOT NULL,
  move_out_date DATE,
  completed_at TIMESTAMPTZ,
  monthly_rent_snapshot NUMERIC(10, 2) NOT NULL CHECK (monthly_rent_snapshot > 0),
  booking_amount NUMERIC(10, 2) NOT NULL CHECK (booking_amount > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'approved', 'completed', 'cancelled', 'rejected')),
  payment_status VARCHAR(20) NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'paid', 'failed', 'refund_pending', 'refunded')),
  idempotency_key VARCHAR(120),
  hold_expires_at TIMESTAMPTZ,
  student_note TEXT,
  manager_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE bookings ADD COLUMN IF NOT EXISTS move_out_date DATE;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS uq_active_seat_booking
  ON bookings (seat_id)
  WHERE status IN ('paid', 'approved');

CREATE UNIQUE INDEX IF NOT EXISTS uq_bookings_student_idempotency
  ON bookings (student_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 6. PAYMENTS (Server-verified & idempotent)
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  hostel_id UUID NOT NULL REFERENCES hostels(id) ON DELETE RESTRICT,
  provider VARCHAR(20) NOT NULL CHECK (provider IN ('sslcommerz')),
  gateway_session_id VARCHAR(255) UNIQUE NOT NULL,
  gateway_payment_intent VARCHAR(255),
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'BDT',
  status VARCHAR(20) NOT NULL DEFAULT 'initiated'
    CHECK (status IN ('initiated', 'verified', 'failed', 'refund_pending', 'refunded')),
  raw_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  hostel_id UUID REFERENCES hostels(id) ON DELETE SET NULL,
  type VARCHAR(40) NOT NULL,
  title VARCHAR(140) NOT NULL,
  message TEXT NOT NULL,
  action_url VARCHAR(255),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. STUDENT FAVORITES
CREATE TABLE IF NOT EXISTS favorites (
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seat_id UUID NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (student_id, seat_id)
);

-- 9. PERFORMANCE INDEXES
CREATE INDEX IF NOT EXISTS idx_hostels_city_area_verified
  ON hostels (LOWER(city), LOWER(area))
  WHERE verification_status = 'verified' AND is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_seats_hostel_status_rent ON seats (hostel_id, status, monthly_rent);
CREATE INDEX IF NOT EXISTS idx_seats_manager ON seats (manager_id);
CREATE INDEX IF NOT EXISTS idx_bookings_student_created ON bookings (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_manager_status ON bookings (manager_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_seat_hold ON bookings (seat_id, hold_expires_at) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_bookings_hostel ON bookings (hostel_id);
CREATE INDEX IF NOT EXISTS idx_payments_hostel_created ON payments (hostel_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread
  ON notifications (recipient_id, is_read, created_at DESC);
