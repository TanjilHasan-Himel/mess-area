import { pool, withTransaction } from "../config/db.js";
import { createNotification } from "../services/notification.service.js";
import { AppError } from "../utils/AppError.js";

const HOLD_MINUTES = 10;

export const createBooking = async (req, res, next) => {
  try {
    if (!req.user.onboarding_completed) {
      return res.status(403).json({
        message: "Please complete your student profile before booking a seat.",
      });
    }

    const studentId = req.user.id;
    const { seatId, moveInDate, studentNote } = req.body;
    const idempotencyKey =
      req.body.idempotencyKey || req.headers["idempotency-key"] || null;

    const result = await withTransaction(async (client) => {
      if (idempotencyKey) {
        const existingIdemp = await client.query(
          `SELECT * FROM bookings
           WHERE student_id = $1 AND idempotency_key = $2
           LIMIT 1`,
          [studentId, String(idempotencyKey)]
        );
        if (existingIdemp.rows[0]) {
          return { booking: existingIdemp.rows[0], reused: true };
        }
      }

      const seatRes = await client.query(
        `SELECT s.id, s.hostel_id, s.manager_id, s.monthly_rent, s.advance_deposit,
                s.status, h.verification_status, h.is_active
         FROM seats s
         JOIN hostels h ON h.id = s.hostel_id
         WHERE s.id = $1
         FOR UPDATE OF s`,
        [seatId]
      );

      const seat = seatRes.rows[0];
      if (!seat) {
        throw new AppError("Seat not found", 404);
      }
      if (seat.verification_status !== "verified" || !seat.is_active) {
        throw new AppError("This hostel is not open for bookings", 400);
      }
      if (seat.status !== "available") {
        throw new AppError(
          "This seat is already reserved or occupied. Please choose another seat.",
          409,
          "SEAT_UNAVAILABLE"
        );
      }

      const activeBookingRes = await client.query(
        `SELECT id FROM bookings
         WHERE seat_id = $1 AND status IN ('paid', 'approved')
         LIMIT 1`,
        [seatId]
      );
      if (activeBookingRes.rows[0]) {
        throw new AppError(
          "This seat has already been booked by another student.",
          409,
          "SEAT_ALREADY_BOOKED"
        );
      }

      const holdRes = await client.query(
        `SELECT id, student_id, hold_expires_at
         FROM bookings
         WHERE seat_id = $1 AND status = 'pending' AND hold_expires_at > NOW()
         ORDER BY hold_expires_at DESC
         LIMIT 1`,
        [seatId]
      );

      const activeHold = holdRes.rows[0];
      if (activeHold) {
        if (activeHold.student_id === studentId) {
          const refreshed = await client.query(
            `UPDATE bookings
             SET move_in_date = $2,
                 student_note = $3,
                 hold_expires_at = NOW() + ($4 || ' minutes')::interval,
                 updated_at = NOW()
             WHERE id = $1
             RETURNING *`,
            [activeHold.id, moveInDate, studentNote, String(HOLD_MINUTES)]
          );
          return { booking: refreshed.rows[0], reused: true };
        }

        throw new AppError(
          "Another student is currently checking out this seat. Try again in a few minutes or choose another seat.",
          409,
          "SEAT_HELD"
        );
      }

      const monthlyRent = Number(seat.monthly_rent);
      const advanceDeposit = Number(seat.advance_deposit || 0);
      const bookingAmount = Number((monthlyRent + advanceDeposit).toFixed(2));

      const inserted = await client.query(
        `INSERT INTO bookings (
           student_id, hostel_id, seat_id, manager_id, move_in_date,
           monthly_rent_snapshot, booking_amount, status, payment_status,
           idempotency_key, hold_expires_at, student_note
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7, 'pending', 'unpaid',
           $8, NOW() + ($9 || ' minutes')::interval, $10
         )
         RETURNING *`,
        [
          studentId,
          seat.hostel_id,
          seat.id,
          seat.manager_id,
          moveInDate,
          monthlyRent,
          bookingAmount,
          idempotencyKey ? String(idempotencyKey) : null,
          String(HOLD_MINUTES),
          studentNote,
        ]
      );

      return { booking: inserted.rows[0], reused: false };
    });

    return res.status(result.reused ? 200 : 201).json(result);
  } catch (err) {
    next(err);
  }
};

export const getMyBookings = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT b.*,
              s.room_no, s.seat_label, s.room_type,
              h.name AS hostel_name, h.city, h.area, h.address, h.contact_mobile,
              p.gateway_session_id AS tran_id, p.gateway_payment_intent AS val_id,
              p.status AS gateway_payment_status, p.raw_verified_at
       FROM bookings b
       JOIN seats s ON s.id = b.seat_id
       JOIN hostels h ON h.id = b.hostel_id
       LEFT JOIN LATERAL (
         SELECT gateway_session_id, gateway_payment_intent, status, raw_verified_at
         FROM payments
         WHERE booking_id = b.id
         ORDER BY created_at DESC
         LIMIT 1
       ) p ON TRUE
       WHERE b.student_id = $1
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );
    return res.json({ bookings: rows });
  } catch (err) {
    next(err);
  }
};

export const getManagerBookings = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT b.*,
              s.room_no, s.seat_label, s.room_type,
              h.name AS hostel_name, h.city AS hostel_city, h.area AS hostel_area, h.address AS hostel_address,
              u.full_name AS student_name, u.email AS student_email, u.mobile AS student_mobile,
              u.avatar_url AS student_avatar_url,
              sp.institution, sp.city AS student_city, sp.area AS student_area,
              sp.present_address, sp.permanent_address,
              sp.father_name, sp.mother_name, sp.guardian_mobile, sp.gender AS student_gender,
              p.gateway_session_id AS tran_id, p.status AS gateway_payment_status
       FROM bookings b
       JOIN seats s ON s.id = b.seat_id
       JOIN hostels h ON h.id = b.hostel_id
       JOIN users u ON u.id = b.student_id
       LEFT JOIN student_profiles sp ON sp.user_id = b.student_id
       LEFT JOIN LATERAL (
         SELECT gateway_session_id, status
         FROM payments
         WHERE booking_id = b.id
         ORDER BY created_at DESC
         LIMIT 1
       ) p ON TRUE
       WHERE b.manager_id = $1
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );
    return res.json({ bookings: rows });
  } catch (err) {
    next(err);
  }
};

export const exportManagerMonthlyReport = async (req, res, next) => {
  try {
    const { month } = req.query; // optional YYYY-MM
    const params = [req.user.id];
    let monthFilter = "";
    if (month && /^\d{4}-\d{2}$/.test(String(month))) {
      params.push(`${month}%`);
      monthFilter = `AND TO_CHAR(b.created_at, 'YYYY-MM') LIKE $2`;
    }

    const { rows } = await pool.query(
      `SELECT b.id, b.created_at, b.move_in_date, b.status, b.payment_status,
              b.monthly_rent_snapshot, b.booking_amount,
              s.room_no, s.seat_label,
              u.full_name AS student_name, u.mobile AS student_mobile, u.email AS student_email,
              COALESCE(p.gateway_session_id, '') AS tran_id
       FROM bookings b
       JOIN seats s ON s.id = b.seat_id
       JOIN users u ON u.id = b.student_id
       LEFT JOIN LATERAL (
         SELECT gateway_session_id FROM payments WHERE booking_id = b.id ORDER BY created_at DESC LIMIT 1
       ) p ON TRUE
       WHERE b.manager_id = $1 ${monthFilter}
       ORDER BY b.created_at DESC`,
      params
    );

    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const header = [
      "Booking ID",
      "Created At",
      "Move-In Date",
      "Student Name",
      "Mobile",
      "Email",
      "Room",
      "Seat",
      "Monthly Rent (BDT)",
      "Total Paid/Due (BDT)",
      "Booking Status",
      "Payment Status",
      "Transaction ID",
    ];
    const lines = [
      header.join(","),
      ...rows.map((r) =>
        [
          r.id,
          new Date(r.created_at).toISOString().slice(0, 10),
          String(r.move_in_date).slice(0, 10),
          r.student_name,
          r.student_mobile || "",
          r.student_email,
          r.room_no,
          r.seat_label,
          r.monthly_rent_snapshot,
          r.booking_amount,
          r.status,
          r.payment_status,
          r.tran_id,
        ]
          .map(escapeCsv)
          .join(",")
      ),
    ];

    const label = month || new Date().toISOString().slice(0, 7);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="messarea-report-${label}.csv"`
    );
    return res.send(lines.join("\n"));
  } catch (err) {
    next(err);
  }
};

export const updateBookingStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status: nextStatus, managerNote } = req.body;
    const actor = req.user;

    const updated = await withTransaction(async (client) => {
      const bRes = await client.query(
        `SELECT b.*, h.name AS hostel_name, s.room_no, s.seat_label
         FROM bookings b
         JOIN hostels h ON h.id = b.hostel_id
         JOIN seats s ON s.id = b.seat_id
         WHERE b.id = $1
         FOR UPDATE OF b`,
        [id]
      );

      const booking = bRes.rows[0];
      if (!booking) {
        throw new AppError("Booking not found", 404);
      }

      if (actor.role !== "admin" && booking.manager_id !== actor.id) {
        throw new AppError(
          "Forbidden: You can only manage bookings for your own hostel",
          403
        );
      }

      const validTransitions = {
        paid: ["approved", "rejected"],
        approved: ["completed"],
      };

      const allowed = validTransitions[booking.status] || [];
      if (!allowed.includes(nextStatus)) {
        throw new AppError(
          `Cannot change booking from '${booking.status}' to '${nextStatus}'`,
          400
        );
      }

      const seatStatusMap = {
        approved: "occupied",
        rejected: "available",
        completed: "available",
      };

      const { rows } = await client.query(
        `UPDATE bookings
         SET status = $2,
             manager_note = COALESCE(NULLIF($3, ''), manager_note),
             move_out_date = CASE WHEN $2 = 'completed' THEN CURRENT_DATE ELSE move_out_date END,
             completed_at = CASE WHEN $2 = 'completed' THEN NOW() ELSE completed_at END,
             updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id, nextStatus, managerNote]
      );

      await client.query(
        `UPDATE seats SET status = $2, updated_at = NOW() WHERE id = $1`,
        [booking.seat_id, seatStatusMap[nextStatus]]
      );

      const titleMap = {
        approved: "Booking Approved",
        rejected: "Booking Rejected",
        completed: "Stay Completed",
      };

      await createNotification(client, {
        recipientId: booking.student_id,
        hostelId: booking.hostel_id,
        type: `booking_${nextStatus}`,
        title: titleMap[nextStatus],
        message: `Your booking for ${booking.hostel_name} (Room ${booking.room_no} - ${booking.seat_label}) is now ${nextStatus}.`,
        actionUrl: "/dashboard/student",
      });

      return rows[0];
    });

    return res.json({ booking: updated });
  } catch (err) {
    next(err);
  }
};

export const cancelMyBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      `UPDATE bookings
       SET status = 'cancelled', hold_expires_at = NULL, updated_at = NOW()
       WHERE id = $1 AND student_id = $2 AND status = 'pending' AND payment_status = 'unpaid'
       RETURNING *`,
      [id, req.user.id]
    );
    if (!rows[0]) {
      return res.status(400).json({
        message: "Only pending unpaid bookings belonging to you can be cancelled",
      });
    }
    return res.json({ booking: rows[0] });
  } catch (err) {
    next(err);
  }
};

export const deleteMyBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id;

    const deleted = await withTransaction(async (client) => {
      const check = await client.query(
        `SELECT id, status, payment_status FROM bookings WHERE id = $1 AND student_id = $2 FOR UPDATE`,
        [id, studentId]
      );
      const booking = check.rows[0];
      if (!booking) {
        throw new AppError("Booking not found", 404);
      }
      if (
        !["pending", "cancelled"].includes(booking.status) ||
        booking.payment_status === "paid"
      ) {
        throw new AppError("Cannot delete a paid or active booking", 409);
      }

      await client.query(
        `DELETE FROM payments WHERE booking_id = $1 AND status IN ('initiated', 'failed')`,
        [id]
      );

      await client.query(`DELETE FROM bookings WHERE id = $1 AND student_id = $2`, [
        id,
        studentId,
      ]);
      return booking.id;
    });

    return res.json({ message: "Booking deleted", id: deleted });
  } catch (err) {
    next(err);
  }
};
