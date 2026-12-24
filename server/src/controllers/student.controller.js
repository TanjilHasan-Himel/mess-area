import { pool, withTransaction } from "../config/db.js";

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

export const updateMyStudentProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      fullName,
      mobile,
      avatarUrl,
      institution,
      city,
      area,
      presentAddress,
      permanentAddress,
      fatherName,
      motherName,
      guardianMobile,
      gender,
    } = req.body;

    const result = await withTransaction(async (client) => {
      const uRes = await client.query(
        `UPDATE users
         SET full_name = $2,
             mobile = $3,
             avatar_url = COALESCE($4, avatar_url),
             updated_at = NOW()
         WHERE id = $1
         RETURNING id, full_name, email, mobile, role, auth_provider,
                   is_blocked, onboarding_completed, avatar_url`,
        [userId, fullName.trim(), mobile.trim(), avatarUrl || null]
      );

      const pRes = await client.query(
        `INSERT INTO student_profiles (
           user_id, institution, city, area, present_address, permanent_address,
           father_name, mother_name, guardian_mobile, gender, updated_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           institution = EXCLUDED.institution,
           city = EXCLUDED.city,
           area = EXCLUDED.area,
           present_address = EXCLUDED.present_address,
           permanent_address = EXCLUDED.permanent_address,
           father_name = EXCLUDED.father_name,
           mother_name = EXCLUDED.mother_name,
           guardian_mobile = EXCLUDED.guardian_mobile,
           gender = EXCLUDED.gender,
           updated_at = NOW()
         RETURNING *`,
        [
          userId,
          institution,
          city,
          area,
          presentAddress,
          permanentAddress,
          fatherName,
          motherName,
          guardianMobile,
          gender,
        ]
      );

      return { user: uRes.rows[0], profile: pRes.rows[0] };
    });

    return res.json({
      message: "Profile updated",
      profile: result.profile,
    });
  } catch (err) {
    if (err.code === "23505") {
      return res
        .status(409)
        .json({ message: "This mobile number is already registered" });
    }
    next(err);
  }
};
