import { pool } from "../config/db.js";

export const getLocations = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT DISTINCT TRIM(city) AS city, TRIM(area) AS area
       FROM hostels
       WHERE verification_status = 'verified' AND is_active = TRUE
       ORDER BY city ASC, area ASC`
    );
    const cities = [...new Set(rows.map((r) => r.city).filter(Boolean))];
    const areas = [...new Set(rows.map((r) => r.area).filter(Boolean))];
    return res.json({ cities, areas, pairs: rows });
  } catch (err) {
    next(err);
  }
};

export const listVerifiedHostels = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT h.id, h.name, h.description, h.image_url, h.city, h.area, h.address,
              h.gender_type, h.total_rooms, h.mess_size, h.facilities,
              COUNT(s.id) FILTER (WHERE s.status = 'available')::int AS available_seats,
              MIN(s.monthly_rent) FILTER (WHERE s.status = 'available') AS starting_rent
       FROM hostels h
       LEFT JOIN seats s ON s.hostel_id = h.id
       WHERE h.verification_status = 'verified' AND h.is_active = TRUE
       GROUP BY h.id
       ORDER BY h.created_at DESC`
    );
    return res.json({ hostels: rows });
  } catch (err) {
    next(err);
  }
};

export const getMyHostel = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM hostels WHERE manager_id = $1 LIMIT 1`,
      [req.user.id]
    );
    if (!rows[0]) {
      return res.status(404).json({ message: "No hostel found. Complete onboarding first." });
    }
    return res.json({ hostel: rows[0] });
  } catch (err) {
    next(err);
  }
};

export const updateMyHostel = async (req, res, next) => {
  try {
    const {
      name,
      description,
      imageUrl,
      city,
      area,
      address,
      contactMobile,
      contactEmail,
      genderType,
      totalRooms,
      messSize,
      facilities,
    } = req.body;

    const { rows } = await pool.query(
      `UPDATE hostels
       SET name = $2, description = $3, image_url = $4, city = $5, area = $6,
           address = $7, contact_mobile = $8, contact_email = $9, gender_type = $10,
           total_rooms = $11, mess_size = $12, facilities = $13::jsonb, updated_at = NOW()
       WHERE manager_id = $1
       RETURNING *`,
      [
        req.user.id,
        name,
        description,
        imageUrl,
        city,
        area,
        address,
        contactMobile,
        contactEmail.toLowerCase(),
        genderType,
        totalRooms,
        messSize,
        JSON.stringify(facilities || []),
      ]
    );

    if (!rows[0]) {
      return res.status(404).json({ message: "Hostel not found" });
    }
    return res.json({ hostel: rows[0] });
  } catch (err) {
    next(err);
  }
};
