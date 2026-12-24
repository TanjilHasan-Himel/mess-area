import { pool } from "../config/db.js";

export const getDashboardStats = async (req, res, next) => {
  try {
    const { id: userId, role } = req.user;

    if (role === "student") {
      const { rows } = await pool.query(
        `SELECT
           COUNT(*)::int AS total_bookings,
           COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_bookings,
           COUNT(*) FILTER (WHERE status IN ('paid', 'approved'))::int AS active_bookings,
           COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_bookings,
           COALESCE(SUM(booking_amount) FILTER (WHERE payment_status = 'paid'), 0)::numeric AS total_spent
         FROM bookings
         WHERE student_id = $1`,
        [userId]
      );

      const breakdownRes = await pool.query(
        `SELECT status, COUNT(*)::int AS count
         FROM bookings
         WHERE student_id = $1
         GROUP BY status`,
        [userId]
      );

      return res.json({ summary: rows[0], chart: breakdownRes.rows });
    }

    if (role === "manager") {
      const seatStats = await pool.query(
        `SELECT
           COUNT(*)::int AS total_seats,
           COUNT(*) FILTER (WHERE status = 'available')::int AS available_seats,
           COUNT(*) FILTER (WHERE status = 'reserved')::int AS reserved_seats,
           COUNT(*) FILTER (WHERE status = 'occupied')::int AS occupied_seats
         FROM seats
         WHERE manager_id = $1`,
        [userId]
      );

      const bookingStats = await pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE b.status = 'paid')::int AS awaiting_approval,
           COUNT(*) FILTER (WHERE b.status = 'approved')::int AS active_tenants,
           COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'verified'), 0)::numeric AS verified_revenue
         FROM bookings b
         LEFT JOIN payments p ON p.booking_id = b.id
         WHERE b.manager_id = $1`,
        [userId]
      );

      const chartRes = await pool.query(
        `SELECT status, COUNT(*)::int AS count
         FROM seats
         WHERE manager_id = $1
         GROUP BY status`,
        [userId]
      );

      return res.json({
        summary: { ...seatStats.rows[0], ...bookingStats.rows[0] },
        chart: chartRes.rows,
      });
    }

    // Admin platform stats
    const [usersRes, hostelsRes, bookingsRes, paymentsRes, chartRes] = await Promise.all([
      pool.query(
        `SELECT
           COUNT(*)::int AS total_users,
           COUNT(*) FILTER (WHERE role = 'student')::int AS total_students,
           COUNT(*) FILTER (WHERE role = 'manager')::int AS total_managers,
           COUNT(*) FILTER (WHERE is_blocked = TRUE)::int AS blocked_users
         FROM users`
      ),
      pool.query(
        `SELECT
           COUNT(*)::int AS total_hostels,
           COUNT(*) FILTER (WHERE verification_status = 'pending')::int AS pending_hostels,
           COUNT(*) FILTER (WHERE verification_status = 'verified')::int AS verified_hostels
         FROM hostels`
      ),
      pool.query(
        `SELECT
           COUNT(*)::int AS total_bookings,
           COUNT(*) FILTER (WHERE status IN ('paid', 'approved'))::int AS active_bookings
         FROM bookings`
      ),
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE status = 'verified')::int AS verified_payments,
           COALESCE(SUM(amount) FILTER (WHERE status = 'verified'), 0)::numeric AS total_volume
         FROM payments`
      ),
      pool.query(
        `SELECT status, COUNT(*)::int AS count
         FROM bookings
         GROUP BY status
         ORDER BY count DESC`
      ),
    ]);

    return res.json({
      summary: {
        ...usersRes.rows[0],
        ...hostelsRes.rows[0],
        ...bookingsRes.rows[0],
        ...paymentsRes.rows[0],
      },
      chart: chartRes.rows,
    });
  } catch (err) {
    next(err);
  }
};
