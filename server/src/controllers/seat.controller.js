import { pool } from "../config/db.js";

const SORT_MAP = {
  newest: "s.created_at DESC",
  rent_asc: "s.monthly_rent ASC, s.created_at DESC",
  rent_desc: "s.monthly_rent DESC, s.created_at DESC",
};

export const searchSeats = async (req, res, next) => {
  try {
    const {
      search,
      city,
      area,
      gender,
      roomType,
      facility,
      minRent,
      maxRent,
      availableOnly,
      sort,
      page,
      limit,
    } = req.query;

    const conditions = [`h.verification_status = 'verified'`, `h.is_active = TRUE`];
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(h.name ILIKE $${idx} OR h.area ILIKE $${idx} OR h.city ILIKE $${idx} OR s.room_no ILIKE $${idx} OR s.seat_label ILIKE $${idx})`
      );
    }

    if (city) {
      params.push(city);
      conditions.push(`LOWER(h.city) = LOWER($${params.length})`);
    }

    if (area) {
      params.push(`%${area}%`);
      conditions.push(`h.area ILIKE $${params.length}`);
    }

    if (gender) {
      params.push(gender);
      conditions.push(`h.gender_type = $${params.length}`);
    }

    if (roomType) {
      params.push(roomType);
      conditions.push(`s.room_type = $${params.length}`);
    }

    if (facility) {
      params.push(JSON.stringify([facility]));
      conditions.push(`h.facilities @> $${params.length}::jsonb`);
    }

    if (minRent !== undefined) {
      params.push(minRent);
      conditions.push(`s.monthly_rent >= $${params.length}`);
    }

    if (maxRent !== undefined) {
      params.push(maxRent);
      conditions.push(`s.monthly_rent <= $${params.length}`);
    }

    if (availableOnly === "true") {
      conditions.push(`s.status = 'available'`);
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;
    const orderBy = SORT_MAP[sort] || SORT_MAP.newest;
    const offset = (page - 1) * limit;

    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM seats s
       JOIN hostels h ON h.id = s.hostel_id
       ${whereClause}`,
      params
    );

    const total = countRes.rows[0].total;
    const dataParams = [...params, limit, offset];

    const { rows } = await pool.query(
      `SELECT s.id, s.hostel_id, s.room_no, s.seat_label, s.room_type,
              s.monthly_rent, s.advance_deposit, s.image_url, s.amenities, s.status, s.created_at,
              h.name AS hostel_name, h.image_url AS hostel_image_url,
              h.city, h.area, h.address, h.gender_type, h.facilities,
              EXISTS (
                SELECT 1 FROM bookings b
                WHERE b.seat_id = s.id AND b.status = 'pending' AND b.hold_expires_at > NOW()
              ) AS has_active_hold
       FROM seats s
       JOIN hostels h ON h.id = s.hostel_id
       ${whereClause}
       ORDER BY ${orderBy}
       LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
      dataParams
    );

    return res.json({
      seats: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getNearbySeats = async (req, res, next) => {
  try {
    const profileRes = await pool.query(
      `SELECT city, area, gender FROM student_profiles WHERE user_id = $1`,
      [req.user.id]
    );
    const profile = profileRes.rows[0];
    if (!profile) {
      return res.json({ seats: [], location: null });
    }

    const { rows } = await pool.query(
      `SELECT s.id, s.hostel_id, s.room_no, s.seat_label, s.room_type,
              s.monthly_rent, s.advance_deposit, s.image_url, s.amenities, s.status,
              h.name AS hostel_name, h.image_url AS hostel_image_url,
              h.city, h.area, h.address, h.gender_type, h.facilities,
              EXISTS (
                SELECT 1 FROM bookings b
                WHERE b.seat_id = s.id AND b.status = 'pending' AND b.hold_expires_at > NOW()
              ) AS has_active_hold,
              CASE WHEN LOWER(h.area) = LOWER($2) THEN 1 ELSE 2 END AS area_rank
       FROM seats s
       JOIN hostels h ON h.id = s.hostel_id
       WHERE h.verification_status = 'verified'
         AND h.is_active = TRUE
         AND s.status = 'available'
         AND LOWER(h.city) = LOWER($1)
       ORDER BY area_rank ASC, s.monthly_rent ASC
       LIMIT 6`,
      [profile.city, profile.area]
    );

    return res.json({
      seats: rows,
      location: { city: profile.city, area: profile.area },
    });
  } catch (err) {
    next(err);
  }
};

export const getSeatById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      `SELECT s.id, s.hostel_id, s.manager_id, s.room_no, s.seat_label, s.room_type,
              s.monthly_rent, s.advance_deposit, s.image_url, s.amenities, s.status, s.created_at,
              h.name AS hostel_name, h.description AS hostel_description,
              h.image_url AS hostel_image_url, h.city, h.area, h.address,
              h.contact_mobile, h.contact_email, h.gender_type, h.total_rooms,
              h.mess_size, h.facilities, h.verification_status, h.is_active,
              (
                SELECT b.hold_expires_at
                FROM bookings b
                WHERE b.seat_id = s.id AND b.status = 'pending' AND b.hold_expires_at > NOW()
                ORDER BY b.hold_expires_at DESC
                LIMIT 1
              ) AS active_hold_until
       FROM seats s
       JOIN hostels h ON h.id = s.hostel_id
       WHERE s.id = $1`,
      [id]
    );

    const seat = rows[0];
    if (!seat) {
      return res.status(404).json({ message: "Seat not found" });
    }
    if (seat.verification_status !== "verified" || !seat.is_active) {
      return res.status(404).json({ message: "Seat is not publicly available" });
    }

    return res.json({ seat });
  } catch (err) {
    next(err);
  }
};

export const getMySeats = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT s.id, s.hostel_id, s.room_no, s.seat_label, s.room_type,
              s.monthly_rent, s.advance_deposit, s.image_url, s.amenities, s.status, s.created_at,
              EXISTS (
                SELECT 1 FROM bookings b
                WHERE b.seat_id = s.id AND b.status IN ('paid', 'approved')
              ) AS has_active_booking
       FROM seats s
       WHERE s.manager_id = $1
       ORDER BY s.created_at DESC`,
      [req.user.id]
    );
    return res.json({ seats: rows });
  } catch (err) {
    next(err);
  }
};

export const createSeat = async (req, res, next) => {
  try {
    const { roomNo, seatLabel, roomType, monthlyRent, advanceDeposit, imageUrl, amenities } =
      req.body;

    const hostelRes = await pool.query(
      `SELECT id FROM hostels WHERE manager_id = $1 LIMIT 1`,
      [req.user.id]
    );
    const hostel = hostelRes.rows[0];
    if (!hostel) {
      return res.status(400).json({
        message: "Complete hostel onboarding before adding seats",
      });
    }

    const { rows } = await pool.query(
      `INSERT INTO seats (
         hostel_id, manager_id, room_no, seat_label, room_type,
         monthly_rent, advance_deposit, image_url, amenities
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
       RETURNING *`,
      [
        hostel.id,
        req.user.id,
        roomNo,
        seatLabel,
        roomType,
        monthlyRent,
        advanceDeposit,
        imageUrl || null,
        JSON.stringify(amenities),
      ]
    );

    return res.status(201).json({ seat: rows[0] });
  } catch (err) {
    next(err);
  }
};

export const updateSeat = async (req, res, next) => {
  try {
    const { id } = req.params;
    const managerId = req.user.id;
    const updates = req.body;

    const existingRes = await pool.query(
      `SELECT id, status FROM seats WHERE id = $1 AND manager_id = $2`,
      [id, managerId]
    );
    if (!existingRes.rows[0]) {
      return res.status(404).json({ message: "Seat not found for your hostel" });
    }

    if (updates.status === "available") {
      const activeCheck = await pool.query(
        `SELECT id FROM bookings WHERE seat_id = $1 AND status IN ('paid', 'approved') LIMIT 1`,
        [id]
      );
      if (activeCheck.rows.length > 0) {
        return res.status(409).json({
          message: "Cannot mark seat available while it has a paid or approved booking",
        });
      }
    }

    const fields = [];
    const values = [id, managerId];
    const map = {
      roomNo: "room_no",
      seatLabel: "seat_label",
      roomType: "room_type",
      monthlyRent: "monthly_rent",
      advanceDeposit: "advance_deposit",
      imageUrl: "image_url",
      status: "status",
    };

    for (const [key, col] of Object.entries(map)) {
      if (updates[key] !== undefined) {
        values.push(updates[key] === "" ? null : updates[key]);
        fields.push(`${col} = $${values.length}`);
      }
    }
    if (updates.amenities !== undefined) {
      values.push(JSON.stringify(updates.amenities));
      fields.push(`amenities = $${values.length}::jsonb`);
    }

    if (fields.length === 0) {
      return res.status(400).json({ message: "No fields provided to update" });
    }

    const { rows } = await pool.query(
      `UPDATE seats
       SET ${fields.join(", ")}, updated_at = NOW()
       WHERE id = $1 AND manager_id = $2
       RETURNING *`,
      values
    );

    return res.json({ seat: rows[0] });
  } catch (err) {
    next(err);
  }
};

export const deleteSeat = async (req, res, next) => {
  try {
    const { id } = req.params;
    const managerId = req.user.id;

    const activeRes = await pool.query(
      `SELECT id FROM bookings WHERE seat_id = $1 AND status IN ('paid', 'approved') LIMIT 1`,
      [id]
    );
    if (activeRes.rows.length > 0) {
      return res.status(409).json({
        message: "Cannot delete a seat with an active paid or approved booking",
      });
    }

    const { rows } = await pool.query(
      `DELETE FROM seats WHERE id = $1 AND manager_id = $2 RETURNING id`,
      [id, managerId]
    );
    if (!rows[0]) {
      return res.status(404).json({ message: "Seat not found for your hostel" });
    }

    return res.json({ message: "Seat deleted", id: rows[0].id });
  } catch (err) {
    next(err);
  }
};
