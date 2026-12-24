import { pool, withTransaction } from "../config/db.js";
import { initSSLCommerz, validateSSLCommerz } from "../config/payment.js";
import { createNotification, notifyAdmins } from "../services/notification.service.js";

const clientUrl = () => process.env.CLIENT_URL;
const serverUrl = () => process.env.SERVER_URL;

export const initiatePayment = async (req, res, next) => {
  try {
    const { bookingId } = req.body;
    const studentId = req.user.id;

    if (!bookingId) {
      return res.status(400).json({ message: "bookingId is required" });
    }

    const { rows } = await pool.query(
      `SELECT b.id, b.hostel_id, b.seat_id, b.booking_amount, b.status, b.payment_status,
              b.hold_expires_at,
              u.full_name, u.email, u.mobile,
              sp.present_address, sp.city,
              h.name AS hostel_name
       FROM bookings b
       JOIN users u ON u.id = b.student_id
       LEFT JOIN student_profiles sp ON sp.user_id = b.student_id
       JOIN hostels h ON h.id = b.hostel_id
       WHERE b.id = $1 AND b.student_id = $2`,
      [bookingId, studentId]
    );

    const booking = rows[0];
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    if (booking.payment_status === "paid") {
      return res.status(409).json({ message: "Booking is already paid" });
    }
    if (booking.status !== "pending") {
      return res.status(409).json({ message: "Only pending bookings can be paid" });
    }

    // Refresh hold window while entering payment gateway if seat is still free
    const conflictCheck = await pool.query(
      `SELECT id FROM bookings
       WHERE seat_id = $1 AND id <> $2
         AND (status IN ('paid', 'approved') OR (status = 'pending' AND hold_expires_at > NOW()))
       LIMIT 1`,
      [booking.seat_id, booking.id]
    );
    if (conflictCheck.rows[0]) {
      return res.status(409).json({
        message: "This seat was reserved by another student. Please choose another seat.",
      });
    }

    await pool.query(
      `UPDATE bookings SET hold_expires_at = NOW() + INTERVAL '10 minutes', updated_at = NOW() WHERE id = $1`,
      [booking.id]
    );

    const tranId = `MA-${booking.id.slice(0, 8)}-${Date.now()}`;

    await pool.query(
      `INSERT INTO payments (
         booking_id, student_id, hostel_id, provider,
         gateway_session_id, amount, currency, status
       ) VALUES ($1, $2, $3, 'sslcommerz', $4, $5, 'BDT', 'initiated')`,
      [booking.id, studentId, booking.hostel_id, tranId, booking.booking_amount]
    );

    const sslResponse = await initSSLCommerz({
      total_amount: Number(booking.booking_amount).toFixed(2),
      currency: "BDT",
      tran_id: tranId,
      success_url: `${serverUrl()}/api/payments/ssl/success`,
      fail_url: `${serverUrl()}/api/payments/ssl/fail`,
      cancel_url: `${serverUrl()}/api/payments/ssl/cancel`,
      ipn_url: `${serverUrl()}/api/payments/ssl/ipn`,
      shipping_method: "NO",
      product_name: `Seat Booking - ${booking.hostel_name}`,
      product_category: "Hostel Accommodation",
      product_profile: "general",
      cus_name: booking.full_name,
      cus_email: booking.email,
      cus_add1: booking.present_address || "Dhaka",
      cus_city: booking.city || "Dhaka",
      cus_country: "Bangladesh",
      cus_phone: booking.mobile || "01700000000",
    });

    if (sslResponse.status !== "SUCCESS" || !sslResponse.GatewayPageURL) {
      await pool.query(
        `UPDATE payments SET status = 'failed' WHERE gateway_session_id = $1`,
        [tranId]
      );
      return res.status(502).json({
        message: "Failed to initialize SSLCommerz payment session",
        reason: sslResponse.failedreason || "Gateway unavailable",
      });
    }

    return res.json({
      gatewayUrl: sslResponse.GatewayPageURL,
      tranId,
    });
  } catch (err) {
    next(err);
  }
};

// Shared idempotent verification called by both browser callback and IPN
export const verifyAndConfirmPayment = async (tranId, valId) => {
  if (!tranId || !valId) {
    return { status: "invalid" };
  }

  const paymentLookup = await pool.query(
    `SELECT id, booking_id, amount, status FROM payments WHERE gateway_session_id = $1`,
    [tranId]
  );
  const existing = paymentLookup.rows[0];
  if (!existing) return { status: "not_found" };
  if (existing.status === "verified") {
    return { status: "verified", alreadyVerified: true };
  }

  const validation = await validateSSLCommerz(valId);
  const isValidStatus =
    validation.status === "VALID" || validation.status === "VALIDATED";
  const paidAmount = Number(validation.currency_amount ?? validation.amount);
  const expectedAmount = Number(existing.amount);
  const currency = validation.currency_type || validation.currency || "BDT";

  if (
    !isValidStatus ||
    validation.tran_id !== tranId ||
    currency !== "BDT" ||
    Math.abs(paidAmount - expectedAmount) >= 0.01
  ) {
    await pool.query(
      `UPDATE payments SET status = 'failed'
       WHERE gateway_session_id = $1 AND status = 'initiated'`,
      [tranId]
    );
    return { status: "failed" };
  }

  try {
    return await withTransaction(async (client) => {
      const pRes = await client.query(
        `SELECT * FROM payments WHERE gateway_session_id = $1 FOR UPDATE`,
        [tranId]
      );
      const payment = pRes.rows[0];
      if (payment.status === "verified") {
        return { status: "verified", alreadyVerified: true };
      }

      const bRes = await client.query(
        `SELECT id, student_id, seat_id, hostel_id, manager_id, status
         FROM bookings WHERE id = $1 FOR UPDATE`,
        [payment.booking_id]
      );
      const booking = bRes.rows[0];

      await client.query(`SELECT id FROM seats WHERE id = $1 FOR UPDATE`, [
        booking.seat_id,
      ]);

      await client.query(
        `UPDATE payments
         SET status = 'verified', gateway_payment_intent = $2, raw_verified_at = NOW()
         WHERE id = $1`,
        [payment.id, valId]
      );

      // uq_active_seat_booking enforces first-paid-wins at DB level (error 23505)
      await client.query(
        `UPDATE bookings
         SET status = 'paid', payment_status = 'paid', hold_expires_at = NULL, updated_at = NOW()
         WHERE id = $1`,
        [booking.id]
      );

      await client.query(
        `UPDATE seats SET status = 'reserved', updated_at = NOW() WHERE id = $1`,
        [booking.seat_id]
      );

      await createNotification(client, {
        recipientId: booking.manager_id,
        hostelId: booking.hostel_id,
        type: "booking_paid",
        title: "New Paid Seat Booking",
        message: `Payment verified (Tran ID: ${tranId}). Please review and approve this booking.`,
        actionUrl: "/dashboard/manager",
      });

      return { status: "verified" };
    });
  } catch (err) {
    if (err.code === "23505") {
      await withTransaction(async (client) => {
        const pRes = await client.query(
          `UPDATE payments SET status = 'refund_pending', gateway_payment_intent = $2
           WHERE gateway_session_id = $1
           RETURNING booking_id, student_id, hostel_id`,
          [tranId, valId]
        );
        const pRow = pRes.rows[0];
        if (pRow) {
          await client.query(
            `UPDATE bookings
             SET status = 'cancelled',
                 payment_status = 'refund_pending',
                 hold_expires_at = NULL,
                 manager_note = 'Seat confirmed for an earlier payer during concurrent checkout.',
                 updated_at = NOW()
             WHERE id = $1`,
            [pRow.booking_id]
          );
          await createNotification(client, {
            recipientId: pRow.student_id,
            hostelId: pRow.hostel_id,
            type: "booking_conflict",
            title: "Seat Taken During Checkout (Refund Pending)",
            message: `Another student confirmed payment first for this seat. Your payment (${tranId}) is marked for refund.`,
            actionUrl: "/dashboard/student",
          });
          await notifyAdmins(client, {
            hostelId: pRow.hostel_id,
            type: "payment_refund_pending",
            title: "Concurrent Booking Refund Needed",
            message: `Duplicate seat checkout conflict on Tran ID ${tranId}.`,
          });
        }
      });
      return { status: "conflict" };
    }
    throw err;
  }
};

export const sslSuccess = async (req, res, next) => {
  try {
    const { tran_id: tranId, val_id: valId } = req.body;
    const result = await verifyAndConfirmPayment(tranId, valId);

    const qs = new URLSearchParams({
      tran_id: tranId || "",
      status: result.status,
    });
    return res.redirect(303, `${clientUrl()}/payment/success?${qs.toString()}`);
  } catch (err) {
    next(err);
  }
};

export const sslFailOrCancel = (outcome) => async (req, res, next) => {
  try {
    const tranId = req.body?.tran_id || "";
    if (tranId) {
      await withTransaction(async (client) => {
        const pRes = await client.query(
          `UPDATE payments SET status = 'failed'
           WHERE gateway_session_id = $1 AND status = 'initiated'
           RETURNING booking_id`,
          [tranId]
        );
        if (pRes.rows[0]) {
          await client.query(
            `UPDATE bookings SET hold_expires_at = NULL, updated_at = NOW()
             WHERE id = $1 AND status = 'pending'`,
            [pRes.rows[0].booking_id]
          );
        }
      });
    }
    const qs = new URLSearchParams({ tran_id: tranId, status: outcome });
    return res.redirect(303, `${clientUrl()}/payment/cancel?${qs.toString()}`);
  } catch (err) {
    next(err);
  }
};

export const sslIpn = async (req, res, next) => {
  try {
    const { tran_id: tranId, val_id: valId } = req.body;
    const result = await verifyAndConfirmPayment(tranId, valId);
    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const getPaymentReceipt = async (req, res, next) => {
  try {
    const { tranId } = req.params;
    const { rows } = await pool.query(
      `SELECT p.id, p.gateway_session_id AS tran_id, p.gateway_payment_intent AS val_id,
              p.amount, p.currency, p.status, p.raw_verified_at, p.created_at,
              b.id AS booking_id, b.move_in_date, b.status AS booking_status,
              s.room_no, s.seat_label, s.room_type,
              h.name AS hostel_name, h.city, h.area, h.address,
              u.full_name AS student_name, u.email AS student_email
       FROM payments p
       JOIN bookings b ON b.id = p.booking_id
       JOIN seats s ON s.id = b.seat_id
       JOIN hostels h ON h.id = p.hostel_id
       JOIN users u ON u.id = p.student_id
       WHERE p.gateway_session_id = $1 AND (p.student_id = $2 OR $3 = 'admin')
       LIMIT 1`,
      [tranId, req.user.id, req.user.role]
    );
    if (!rows[0]) {
      return res.status(404).json({ message: "Payment record not found" });
    }
    return res.json({ receipt: rows[0] });
  } catch (err) {
    next(err);
  }
};
