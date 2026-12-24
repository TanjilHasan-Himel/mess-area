import { pool } from "../config/db.js";

export const getStudentHistory = async (req, res, next) => {
  try {
    const studentId = req.user.id;

    const [notificationsRes, paymentsRes, staysRes] = await Promise.all([
      pool.query(
        `SELECT id, type, title, message, action_url, is_read, created_at
         FROM notifications
         WHERE recipient_id = $1
         ORDER BY created_at DESC
         LIMIT 50`,
        [studentId]
      ),
      pool.query(
        `SELECT p.id, p.gateway_session_id AS tran_id, p.gateway_payment_intent AS val_id,
                p.amount, p.currency, p.status, p.raw_verified_at, p.created_at,
                b.id AS booking_id, b.move_in_date, b.status AS booking_status,
                b.booking_amount, b.payment_status,
                h.name AS hostel_name, s.room_no, s.seat_label, s.room_type
         FROM payments p
         JOIN bookings b ON b.id = p.booking_id
         JOIN hostels h ON h.id = p.hostel_id
         JOIN seats s ON s.id = b.seat_id
         WHERE p.student_id = $1
         ORDER BY p.created_at DESC`,
        [studentId]
      ),
      pool.query(
        `SELECT b.id, b.status, b.payment_status, b.move_in_date,
                b.move_out_date, b.completed_at, b.monthly_rent_snapshot,
                b.booking_amount, b.created_at,
                h.id AS hostel_id, h.name AS hostel_name, h.area, h.city,
                h.image_url AS hostel_image_url,
                s.id AS seat_id, s.room_no, s.seat_label, s.room_type
         FROM bookings b
         JOIN hostels h ON h.id = b.hostel_id
         JOIN seats s ON s.id = b.seat_id
         WHERE b.student_id = $1
         ORDER BY b.created_at DESC`,
        [studentId]
      ),
    ]);

    return res.json({
      notifications: notificationsRes.rows,
      payments: paymentsRes.rows,
      currentStay: staysRes.rows.filter((b) =>
        ["pending", "paid", "approved"].includes(b.status)
      ),
      pastHostels: staysRes.rows.filter((b) =>
        ["completed", "cancelled", "rejected"].includes(b.status)
      ),
    });
  } catch (err) {
    next(err);
  }
};
