import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import dotenv from "dotenv";

dotenv.config();

import app from "../src/app.js";
import { pool } from "../src/config/db.js";
import { initSSLCommerz } from "../src/config/payment.js";

let server;
let baseUrl;

const request = async (path, options = {}) => {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let body = {};
  try {
    body = JSON.parse(text);
  } catch {
    body = { raw: text };
  }
  return { status: res.status, body };
};

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

test("rejects admin self-registration via role validation", async () => {
  const res = await request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      fullName: "Attacker",
      email: "attacker@gmail.com",
      mobile: "01799999999",
      password: "Password123!",
      role: "admin",
    }),
  });
  assert.equal(res.status, 400);
});

test("rejects untrusted email domain and non-11-digit BD mobile on register", async () => {
  const badEmail = await request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      fullName: "Test User",
      email: "user@randomuntrusted123.xyz",
      mobile: "01799999998",
      password: "Password123!",
      role: "student",
    }),
  });
  assert.equal(badEmail.status, 400);

  const badPhone = await request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      fullName: "Test User",
      email: "validuser@gmail.com",
      mobile: "01712345",
      password: "Password123!",
      role: "student",
    }),
  });
  assert.equal(badPhone.status, 400);
});

test("blocks student token from admin endpoint and verifies public seat listing", async () => {
  const loginRes = await request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      identifier: "student@messarea.com",
      password: "Password123!",
    }),
  });
  assert.equal(loginRes.status, 200);
  assert.ok(loginRes.body.token);

  const adminRes = await request("/api/admin/users", {
    headers: { Authorization: `Bearer ${loginRes.body.token}` },
  });
  assert.equal(adminRes.status, 403);

  const seatsRes = await request("/api/seats?availableOnly=true&limit=5");
  assert.equal(seatsRes.status, 200);
  assert.ok(Array.isArray(seatsRes.body.seats));
  assert.ok(seatsRes.body.seats.length > 0);
});

test("student favorites toggle and unified history endpoint work", async () => {
  const [loginRes, seatsRes] = await Promise.all([
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        identifier: "student@messarea.com",
        password: "Password123!",
      }),
    }),
    request("/api/seats?availableOnly=true&limit=3"),
  ]);

  const token = loginRes.body.token;
  const seatId = seatsRes.body.seats[0].id;

  const toggleOn = await request(`/api/favorites/${seatId}/toggle`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(toggleOn.status, 201);
  assert.equal(toggleOn.body.favorited, true);

  const toggleOff = await request(`/api/favorites/${seatId}/toggle`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(toggleOff.status, 200);
  assert.equal(toggleOff.body.favorited, false);

  const historyRes = await request("/api/student/history", {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(historyRes.status, 200);
  assert.ok(Array.isArray(historyRes.body.notifications));
  assert.ok(Array.isArray(historyRes.body.payments));
  assert.ok(Array.isArray(historyRes.body.pastHostels));

  // Verify single-query /auth/me includes unreadCount & role profile
  const meRes = await request("/api/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.user.role, "student");
  assert.equal(typeof meRes.body.unreadCount, "number");

  // Verify lightweight unread-count endpoint
  const unreadRes = await request("/api/notifications/unread-count", {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(unreadRes.status, 200);
  assert.equal(unreadRes.body.unreadCount, meRes.body.unreadCount);
});

test("manager monthly csv report exports cleanly", async () => {
  const loginRes = await request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      identifier: "manager@messarea.com",
      password: "Password123!",
    }),
  });
  assert.equal(loginRes.status, 200);

  const csvRes = await request("/api/bookings/manager/report", {
    headers: { Authorization: `Bearer ${loginRes.body.token}` },
  });
  assert.equal(csvRes.status, 200);
  assert.ok(csvRes.body.raw.includes("Booking ID,Created At"));
});

test("enforces idempotency and prevents concurrent double booking on the same seat", async () => {
  const [s1Login, s2Login, seatsRes] = await Promise.all([
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        identifier: "student@messarea.com",
        password: "Password123!",
      }),
    }),
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        identifier: "student2@messarea.com",
        password: "Password123!",
      }),
    }),
    request("/api/seats?availableOnly=true&limit=5"),
  ]);

  const token1 = s1Login.body.token;
  const token2 = s2Login.body.token;
  const targetSeat = seatsRes.body.seats[0];
  const moveInDate = new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10);
  const idempKey = `test-idemp-${Date.now()}`;

  const [r1, r2] = await Promise.all([
    request("/api/bookings", {
      method: "POST",
      headers: { Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        seatId: targetSeat.id,
        moveInDate,
        idempotencyKey: idempKey,
      }),
    }),
    request("/api/bookings", {
      method: "POST",
      headers: { Authorization: `Bearer ${token2}` },
      body: JSON.stringify({
        seatId: targetSeat.id,
        moveInDate,
        idempotencyKey: `other-${Date.now()}`,
      }),
    }),
  ]);

  const statuses = [r1.status, r2.status].sort();
  assert.deepEqual(statuses, [201, 409]);

  const winnerToken = r1.status === 201 ? token1 : token2;
  const winnerBookingId = r1.status === 201 ? r1.body.booking.id : r2.body.booking.id;

  if (r1.status === 201) {
    const retry = await request("/api/bookings", {
      method: "POST",
      headers: { Authorization: `Bearer ${token1}` },
      body: JSON.stringify({
        seatId: targetSeat.id,
        moveInDate,
        idempotencyKey: idempKey,
      }),
    });
    assert.equal(retry.status, 200);
    assert.equal(retry.body.booking.id, winnerBookingId);
  }

  await request(`/api/bookings/${winnerBookingId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${winnerToken}` },
  });
});

test("sslcommerz sandbox session initialization succeeds with configured store credentials", async () => {
  const res = await initSSLCommerz({
    total_amount: "5200.00",
    currency: "BDT",
    tran_id: `MATEST-${Date.now()}`,
    success_url: "http://localhost:5000/api/payments/ssl/success",
    fail_url: "http://localhost:5000/api/payments/ssl/fail",
    cancel_url: "http://localhost:5000/api/payments/ssl/cancel",
    ipn_url: "http://localhost:5000/api/payments/ssl/ipn",
    shipping_method: "NO",
    product_name: "messArea Test Seat",
    product_category: "Hostel Accommodation",
    product_profile: "general",
    cus_name: "Test Student",
    cus_email: "student@messarea.com",
    cus_add1: "Dhaka",
    cus_city: "Dhaka",
    cus_country: "Bangladesh",
    cus_phone: "01700000004",
  });
  assert.equal(res.status, "SUCCESS");
  assert.ok(res.GatewayPageURL);
});
