import { pool } from "../config/db.js";

export const getMyFavorites = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT s.id, s.hostel_id, s.room_no, s.seat_label, s.room_type,
              s.monthly_rent, s.advance_deposit, s.image_url, s.amenities, s.status,
              h.name AS hostel_name, h.image_url AS hostel_image_url,
              h.city, h.area, h.address, h.gender_type, h.facilities,
              f.created_at AS favorited_at
       FROM favorites f
       JOIN seats s ON s.id = f.seat_id
       JOIN hostels h ON h.id = s.hostel_id
       WHERE f.student_id = $1
         AND h.verification_status = 'verified'
         AND h.is_active = TRUE
       ORDER BY f.created_at DESC`,
      [req.user.id]
    );
    return res.json({
      favorites: rows,
      favoriteIds: rows.map((r) => r.id),
    });
  } catch (err) {
    next(err);
  }
};

export const toggleFavorite = async (req, res, next) => {
  try {
    const { seatId } = req.params;
    const studentId = req.user.id;

    const existing = await pool.query(
      `SELECT 1 FROM favorites WHERE student_id = $1 AND seat_id = $2`,
      [studentId, seatId]
    );

    if (existing.rows.length > 0) {
      await pool.query(
        `DELETE FROM favorites WHERE student_id = $1 AND seat_id = $2`,
        [studentId, seatId]
      );
      return res.json({ favorited: false, seatId });
    }

    const seatCheck = await pool.query(`SELECT id FROM seats WHERE id = $1`, [
      seatId,
    ]);
    if (!seatCheck.rows[0]) {
      return res.status(404).json({ message: "Seat not found" });
    }

    await pool.query(
      `INSERT INTO favorites (student_id, seat_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [studentId, seatId]
    );
    return res.status(201).json({ favorited: true, seatId });
  } catch (err) {
    next(err);
  }
};
