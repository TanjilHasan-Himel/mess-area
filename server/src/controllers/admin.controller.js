import { pool } from "../config/db.js";
import { createNotification } from "../services/notification.service.js";

export const getAllUsers = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, full_name, email, mobile, auth_provider, role, is_blocked,
              onboarding_completed, created_at
       FROM users
       ORDER BY created_at DESC`
    );
    return res.json({ users: rows });
  } catch (err) {
    next(err);
  }
};

export const updateUserAccess = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role, isBlocked } = req.body;

    if (id === req.user.id) {
      return res.status(400).json({ message: "You cannot change your own role or block status" });
    }

    const fields = [];
    const values = [id];

    if (role !== undefined) {
      if (!["student", "manager", "admin"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }
      values.push(role);
      fields.push(`role = $${values.length}`);
    }

    if (isBlocked !== undefined) {
      values.push(Boolean(isBlocked));
      fields.push(`is_blocked = $${values.length}`);
    }

    if (fields.length === 0) {
      return res.status(400).json({ message: "No updates supplied" });
    }

    const { rows } = await pool.query(
      `UPDATE users
       SET ${fields.join(", ")}, updated_at = NOW()
       WHERE id = $1
       RETURNING id, full_name, email, mobile, role, is_blocked, onboarding_completed`,
      values
    );

    if (!rows[0]) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
};

export const getAllHostels = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT h.*, u.full_name AS manager_name, u.email AS manager_email,
              COUNT(s.id)::int AS seat_count
       FROM hostels h
       JOIN users u ON u.id = h.manager_id
       LEFT JOIN seats s ON s.hostel_id = h.id
       GROUP BY h.id, u.full_name, u.email
       ORDER BY
         CASE h.verification_status WHEN 'pending' THEN 1 WHEN 'verified' THEN 2 ELSE 3 END,
         h.created_at DESC`
    );
    return res.json({ hostels: rows });
  } catch (err) {
    next(err);
  }
};

export const verifyHostel = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { verificationStatus, isActive } = req.body;

    if (!["verified", "rejected", "pending"].includes(verificationStatus)) {
      return res.status(400).json({ message: "Invalid verification status" });
    }

    const { rows } = await pool.query(
      `UPDATE hostels
       SET verification_status = $2,
           is_active = COALESCE($3, is_active),
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, verificationStatus, isActive]
    );

    const hostel = rows[0];
    if (!hostel) {
      return res.status(404).json({ message: "Hostel not found" });
    }

    await createNotification(pool, {
      recipientId: hostel.manager_id,
      hostelId: hostel.id,
      type: `hostel_${verificationStatus}`,
      title: `Hostel ${verificationStatus}`,
      message:
        verificationStatus === "verified"
          ? `${hostel.name} is verified! Your seats are now visible to students.`
          : `${hostel.name} status was updated to ${verificationStatus}.`,
      actionUrl: "/dashboard/manager",
    });

    return res.json({ hostel });
  } catch (err) {
    next(err);
  }
};

export const getAllPayments = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT p.id, p.gateway_session_id, p.gateway_payment_intent, p.amount, p.currency,
              p.status, p.raw_verified_at, p.created_at,
              u.full_name AS student_name, u.email AS student_email,
              h.name AS hostel_name, b.status AS booking_status
       FROM payments p
       JOIN users u ON u.id = p.student_id
       JOIN hostels h ON h.id = p.hostel_id
       JOIN bookings b ON b.id = p.booking_id
       ORDER BY p.created_at DESC`
    );
    return res.json({ payments: rows });
  } catch (err) {
    next(err);
  }
};
